import { Scene, VoicePolish } from '../types/story';

/**
 * Encodes a mono/stereo Float32Array PCM buffer into a clean standard 16-bit WAV Blob
 * so every browser's Web Audio & MediaRecorder can play and embed it reliably into MP4 exports.
 */
function encodeWavBlob(samples: Float32Array, sampleRate: number): Blob {
  const numChannels = 1;
  const bitsPerSample = 16;
  const bytesPerSample = bitsPerSample / 8;
  const dataSize = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export interface SynthesizedVoiceoverResult {
  url: string;
  blob?: Blob;
  name: string;
  voice: string;
  totalDuration: number;
  sceneTimings: { id: string; spokenDuration: number; duration: number }[];
}

/**
 * Generates a real, fully synced voiceover audio track (works on BOTH local/Cloud Run FFmpeg
 * via `/api/tts/generate` AND on Vercel serverless via `/api/tts` + Web Audio WAV stitching!).
 * Zero API key required anywhere!
 */
export async function generateFullVoiceoverTrack(
  scenes: Scene[],
  opts?: {
    voiceName?: string;
    rate?: number;
    polish?: VoicePolish;
    syncDurations?: boolean;
    onProgress?: (msg: string) => void;
  }
): Promise<SynthesizedVoiceoverResult> {
  const syncDurations = opts?.syncDurations ?? true;

  // 1. Try local/Cloud Run FFmpeg + System.Speech / espeak-ng backend first
  try {
    const res = await fetch('/api/tts/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scenes: scenes.map((s) => ({
          id: s.id,
          narration: s.narration,
          duration: s.duration,
        })),
        voiceName: opts?.voiceName || '',
        rate: opts?.rate ?? 0,
        polish: opts?.polish || 'warm-youtube',
        syncDurations,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.url && Array.isArray(data.sceneTimings)) {
        return {
          url: data.url,
          name: data.name || 'Offline Voiceover.mp3',
          voice: data.voice || opts?.voiceName || 'System Voice',
          totalDuration: Number(data.totalDuration) || 0,
          sceneTimings: data.sceneTimings,
        };
      }
    }
  } catch {
    // Fall through to Vercel serverless `/api/tts` + Web Audio WAV stitching
  }

  // 2. Vercel Serverless `/api/tts` -> decode each scene's real MP3 & stitch into 1 synced WAV!
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  const sampleRate = 44100;

  try {
    const sceneBuffers: (AudioBuffer | null)[] = new Array(scenes.length).fill(null);

    // Fetch & decode scenes in parallel batches of 4 for speed without overloading browser
    const batchSize = 4;
    for (let i = 0; i < scenes.length; i += batchSize) {
      const batch = scenes.slice(i, i + batchSize);
      opts?.onProgress?.(
        `Synthesizing voiceover (${Math.min(scenes.length, i + batch.length)}/${scenes.length} scenes)...`
      );
      await Promise.all(
        batch.map(async (sc, bIdx) => {
          const text = sc.narration.trim();
          if (!text) return;
          const r = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, lang: 'en' }),
          });
          if (!r.ok) {
            throw new Error(`Voice synthesis failed on scene ${i + bIdx + 1} (HTTP ${r.status})`);
          }
          const arrBuf = await r.arrayBuffer();
          const decoded = await ctx.decodeAudioData(arrBuf.slice(0));
          sceneBuffers[i + bIdx] = decoded;
        })
      );
    }

    // Compute exact timings & resample/stitch all scenes cleanly into a single mono 44.1kHz PCM array
    const sceneTimings: { id: string; spokenDuration: number; duration: number }[] = [];
    const sceneLayouts: { buffer: AudioBuffer | null; startSample: number; lengthSamples: number }[] = [];
    let totalSamples = 0;
    const leadInSamples = Math.round(0.12 * sampleRate);

    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      const buf = sceneBuffers[i];
      const spokenDur = buf ? buf.duration : 0;
      const finalDur = syncDurations
        ? Number(Math.max(2.4, spokenDur > 0 ? spokenDur + 0.48 : sc.duration).toFixed(2))
        : Number(Math.max(1.5, sc.duration).toFixed(2));

      sceneTimings.push({
        id: sc.id,
        spokenDuration: Number(spokenDur.toFixed(2)),
        duration: finalDur,
      });

      const lengthSamples = Math.max(1, Math.round(finalDur * sampleRate));
      sceneLayouts.push({ buffer: buf, startSample: totalSamples, lengthSamples });
      totalSamples += lengthSamples;
    }

    // Render onto an OfflineAudioContext for clean sample-rate conversion + gentle loudness normalization
    const offline = new OfflineAudioContext(1, Math.max(sampleRate, totalSamples), sampleRate);
    const comp = offline.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    comp.attack.value = 0.015;
    comp.release.value = 0.12;
    const gain = offline.createGain();
    gain.gain.value = 1.18;
    comp.connect(gain);
    gain.connect(offline.destination);

    for (const item of sceneLayouts) {
      if (!item.buffer) continue;
      const src = offline.createBufferSource();
      src.buffer = item.buffer;
      src.connect(comp);
      const startSec = (item.startSample + leadInSamples) / sampleRate;
      const maxDur = Math.max(0.1, (item.lengthSamples - leadInSamples) / sampleRate);
      src.start(startSec, 0, Math.min(item.buffer.duration, maxDur));
    }

    const rendered = await offline.startRendering();
    const channelData = rendered.getChannelData(0);

    // Peak normalize softly to -1 dB so voice is loud, clear, and never clips
    let peak = 0;
    for (let i = 0; i < channelData.length; i++) {
      const v = Math.abs(channelData[i]);
      if (v > peak) peak = v;
    }
    if (peak > 0.01) {
      const norm = Math.min(2.2, 0.89 / peak);
      for (let i = 0; i < channelData.length; i++) {
        channelData[i] = Math.max(-0.98, Math.min(0.98, channelData[i] * norm));
      }
    }

    const wavBlob = encodeWavBlob(channelData, sampleRate);
    const blobUrl = URL.createObjectURL(wavBlob);
    const totalDuration = Number(
      sceneTimings.reduce((acc, t) => acc + t.duration, 0).toFixed(2)
    );

    return {
      url: blobUrl,
      blob: wavBlob,
      name: `VTX Cloud Voice (${scenes.length} scenes).wav`,
      voice: 'VTX Narrator (EN)',
      totalDuration,
      sceneTimings,
    };
  } finally {
    try {
      await ctx.close();
    } catch {}
  }
}
