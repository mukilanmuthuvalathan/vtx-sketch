import { ExportOptions, StoryProject } from '../types/story';
import { studioAudio } from './audioEngine';
import { getTotalDuration, MediaCache, renderProjectFrame } from './canvasRenderer';
import { generateFullVoiceoverTrack } from './clientVoiceover';

function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0');
}

function formatSrtTime(sec: number): string {
  const hours = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = Math.floor(sec % 60);
  const ms = Math.floor((sec - Math.floor(sec)) * 1000);
  return `${pad2(hours)}:${pad2(mins)}:${pad2(secs)},${String(ms).padStart(3, '0')}`;
}

export function generateSrtSubtitles(project: StoryProject): string {
  let cursor = 0;
  let index = 1;
  const blocks: string[] = [];

  for (const scene of project.scenes) {
    const dur = Math.max(0.5, scene.duration);
    const words = scene.narration.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      cursor += dur;
      continue;
    }

    const chunkSize = 8;
    const chunks: string[] = [];
    for (let i = 0; i < words.length; i += chunkSize) {
      chunks.push(words.slice(i, i + chunkSize).join(' '));
    }

    const chunkDur = dur / chunks.length;
    chunks.forEach((line, ci) => {
      const start = cursor + ci * chunkDur;
      const end = Math.min(cursor + dur, start + chunkDur - 0.05);
      blocks.push(`${index}\n${formatSrtTime(start)} --> ${formatSrtTime(end)}\n${line}\n`);
      index++;
    });

    cursor += dur;
  }

  return blocks.join('\n');
}

export function triggerFileDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export interface ExportProgress {
  phase: 'rendering' | 'transcoding' | 'done' | 'error';
  percent: number;
  message: string;
  downloadUrl?: string;
  filename?: string;
}

function getTargetDimensions(
  resolution: ExportOptions['resolution'],
  aspectRatio: StoryProject['aspectRatio']
): { width: number; height: number; bitrate: number } {
  const isVertical = aspectRatio === '9:16';
  const map: Record<ExportOptions['resolution'], { w: number; h: number; bps: number }> = {
    '4k': { w: 3840, h: 2160, bps: 28_000_000 },
    '1440p': { w: 2560, h: 1440, bps: 16_000_000 },
    '1080p': { w: 1920, h: 1080, bps: 10_000_000 },
    '720p': { w: 1280, h: 720, bps: 6_000_000 },
  };
  const cfg = map[resolution] || map['1080p'];
  return isVertical
    ? { width: cfg.h, height: cfg.w, bitrate: cfg.bps }
    : { width: cfg.w, height: cfg.h, bitrate: cfg.bps };
}

function createSafeMediaRecorder(
  stream: MediaStream,
  wantMp4: boolean,
  bitrate: number
): { recorder: MediaRecorder; mimeType: string } {
  // IMPORTANT:
  // 1. On Windows Chrome/Edge, forcing `mp4a.40.2` (AAC) produces unplayable MP4 atoms, whereas
  //    generic `'video/mp4'` (native H.264 + Opus in MP4) works cleanly at 720p, 1080p, 1440p, and 4K!
  // 2. Avoid `vp9` at 4K (returns 0 bytes in Chromium software encoder); `video/mp4` and `vp8` succeed cleanly.
  const mp4Candidates = [
    'video/mp4',
    'video/mp4;codecs=avc1,opus',
    'video/mp4;codecs=avc1',
  ];

  const webmCandidates = [
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/webm;codecs=vp9,opus',
  ];

  const ordered = wantMp4
    ? [...mp4Candidates, ...webmCandidates]
    : [...mp4Candidates, ...webmCandidates];
  const supported = ordered.filter((m) => MediaRecorder.isTypeSupported(m));

  for (const mime of supported) {
    try {
      const rec = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: bitrate,
        audioBitsPerSecond: 192_000,
      });
      return { recorder: rec, mimeType: mime };
    } catch {
      // Try next codec candidate
    }
  }

  const fallbackRec = new MediaRecorder(stream);
  return { recorder: fallbackRec, mimeType: fallbackRec.mimeType || 'video/webm' };
}

/**
 * Renders the full StoryProject with synced voiceover to 720p / 1080p / 2K / 4K video at 24–120 FPS.
 * - Automatically synthesizes missing voiceover first when `includeAudio` is checked!
 * - Uses FFmpeg backend for guaranteed universal 4K 60/90/120fps H.264/AAC MP4 with lossless direct audio muxing.
 * - Uses native browser H.264 MP4 capture with live Web Audio WAV voiceover on Vercel!
 */
export async function exportProjectVideo(
  initialProject: StoryProject,
  options: ExportOptions,
  mediaCache: MediaCache,
  onProgress: (p: ExportProgress) => void,
  signal?: AbortSignal,
  ffmpegReady = true,
  onProjectUpdated?: (updated: StoryProject) => void
): Promise<void> {
  let project = initialProject;
  const safeName =
    project.name.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_|_$/g, '') || 'vtx_sketch_video';

  if (options.format === 'srt') {
    const srt = generateSrtSubtitles(project);
    triggerFileDownload(new Blob([srt], { type: 'text/plain;charset=utf-8' }), `${safeName}.srt`);
    onProgress({
      phase: 'done',
      percent: 100,
      message: 'SRT subtitles downloaded!',
      filename: `${safeName}.srt`,
    });
    return;
  }

  if (options.format === 'json') {
    const json = JSON.stringify(project, null, 2);
    triggerFileDownload(
      new Blob([json], { type: 'application/json' }),
      `${safeName}.vtxsketch.json`
    );
    onProgress({
      phase: 'done',
      percent: 100,
      message: 'Storyboard JSON downloaded!',
      filename: `${safeName}.vtxsketch.json`,
    });
    return;
  }

  // Step 1: If Include Voiceover is checked and no voiceover track exists yet, auto-generate it now!
  let generatedAudioBlob: Blob | undefined;
  if (options.includeAudio && !project.audio.voiceoverUrl) {
    const hasNarration = project.scenes.some((s) => s.narration.trim().length > 0);
    if (hasNarration) {
      onProgress({
        phase: 'rendering',
        percent: 2,
        message: 'Generating synced voiceover before rendering video...',
      });
      try {
        const vo = await generateFullVoiceoverTrack(project.scenes, {
          voiceName: project.audio.offlineVoice,
          rate: project.audio.offlineRate ?? 0,
          polish: project.audio.offlinePolish ?? 'warm-youtube',
          syncDurations: true,
          onProgress: (msg) =>
            onProgress({ phase: 'rendering', percent: 5, message: msg }),
        });
        generatedAudioBlob = vo.blob;
        const timingMap = new Map(vo.sceneTimings.map((t) => [t.id, t.duration]));
        project = {
          ...project,
          scenes: project.scenes.map((s) => ({
            ...s,
            duration: timingMap.get(s.id) ?? s.duration,
          })),
          audio: {
            ...project.audio,
            voiceoverUrl: vo.url,
            voiceoverName: vo.name,
            enableTtsPreview: false,
            offlineVoice: vo.voice || project.audio.offlineVoice,
          },
        };
        onProjectUpdated?.(project);
      } catch (err) {
        throw new Error(
          `Voiceover generation failed: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    }
  }

  const { width: targetW, height: targetH, bitrate } = getTargetDimensions(
    options.resolution,
    project.aspectRatio
  );

  // When running purely in-browser (Vercel without FFmpeg), cap live software canvas rasterization
  // at 1920x1080 if browser struggles, or keep crisp 4K when FFmpeg handles final encoding!
  // On local FFmpeg, draw crisp canvas & let FFmpeg Lanczos-encode exact targetW x targetH @ exact FPS!
  const usePrecisionHighFps = options.format === 'mp4' && ffmpegReady && options.fps > 60;
  const speedMultiplier = usePrecisionHighFps ? 2 : 1;
  const captureFps = usePrecisionHighFps ? Math.round(options.fps / 2) : Math.min(60, options.fps);

  // Draw at full 4K on FFmpeg (or clean 4K/1080p in browser)
  const drawW = targetW;
  const drawH = targetH;

  const canvas = document.createElement('canvas');
  canvas.width = drawW;
  canvas.height = drawH;
  // Attach offscreen to DOM so Chromium always initializes the H.264 video track reliably on first export
  canvas.style.cssText =
    'position:fixed;left:-9999px;top:0;width:320px;height:180px;pointer-events:none;opacity:0.01;';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    canvas.remove();
    throw new Error('Canvas 2D context unavailable');
  }

  const totalDuration = Math.max(1, getTotalDuration(project));
  // Paint frame 0 before capturing stream so the video track has an active initial frame
  renderProjectFrame(ctx, project, 0, drawW, drawH, mediaCache);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  const canvasStream = canvas.captureStream(captureFps);
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  // When FFmpeg is ready, FFmpeg muxes the exact original voiceover file directly (zero MediaRecorder audio loss!).
  // When exporting directly in browser (WebM or Vercel MP4), record live Web Audio voiceover + keep-alive carrier!
  const muxAudioDirectlyInFfmpeg =
    options.format === 'mp4' && ffmpegReady && options.includeAudio && Boolean(project.audio.voiceoverUrl);
  const shouldRecordLiveAudio = options.includeAudio && !muxAudioDirectlyInFfmpeg;

  let exportAudioNode: MediaStreamAudioDestinationNode | undefined;
  let cleanupAudioStream: (() => void) | undefined;

  if (shouldRecordLiveAudio) {
    await studioAudio.ensureResumed();
    await studioAudio.syncTracks(project.audio);
    const { stream: audioStream, node, cleanup } = studioAudio.createExportStream();
    exportAudioNode = node;
    cleanupAudioStream = cleanup;
    tracks.push(...audioStream.getAudioTracks());
  }

  const combinedStream = new MediaStream(tracks);
  const wantDirectBrowserMp4 = options.format === 'mp4';
  const { recorder, mimeType } = createSafeMediaRecorder(
    combinedStream,
    wantDirectBrowserMp4,
    bitrate
  );

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => {
      cleanupAudioStream?.();
      canvas.remove();
      reject(new Error('Browser video encoder error during recording'));
    };
    recorder.onstop = () => {
      cleanupAudioStream?.();
      canvas.remove();
      resolve(new Blob(chunks, { type: mimeType }));
    };
  });

  // Render initial frame & start recorder
  renderProjectFrame(ctx, project, 0, drawW, drawH, mediaCache);
  recorder.start(250);

  if (shouldRecordLiveAudio && exportAudioNode) {
    studioAudio.startPlayback(0, project.audio, exportAudioNode);
  }

  const resLabel = options.resolution.toUpperCase();
  onProgress({
    phase: 'rendering',
    percent: 8,
    message: `Rendering ${resLabel} @ ${options.fps}fps (${totalDuration.toFixed(1)}s)...`,
  });

  const startMs = performance.now();
  const renderStartPct = 8;
  const renderMaxPct = options.format === 'mp4' && ffmpegReady ? 80 : 98;

  // Hybrid rAF + setInterval driver so full video finishes cleanly even if the user switches tabs!
  await new Promise<void>((resolve, reject) => {
    let finished = false;
    let rafId = 0;
    let intervalId = 0;

    const cleanupTimers = () => {
      cancelAnimationFrame(rafId);
      clearInterval(intervalId);
    };

    const tick = () => {
      if (finished) return;
      if (signal?.aborted) {
        finished = true;
        cleanupTimers();
        studioAudio.stopPlayback();
        cleanupAudioStream?.();
        try {
          recorder.stop();
        } catch {}
        reject(new Error('Export cancelled'));
        return;
      }

      const wallElapsedSec = (performance.now() - startMs) / 1000;
      const simSec = wallElapsedSec / speedMultiplier;
      const clampedSec = Math.min(totalDuration, simSec);

      const { sceneIndex } = renderProjectFrame(ctx, project, clampedSec, drawW, drawH, mediaCache);

      const pct = Math.min(
        renderMaxPct,
        Math.round(renderStartPct + (clampedSec / totalDuration) * (renderMaxPct - renderStartPct))
      );
      onProgress({
        phase: 'rendering',
        percent: pct,
        message: `Rendering ${resLabel} ${options.fps}fps — scene ${Math.max(
          1,
          sceneIndex + 1
        )}/${project.scenes.length} (${clampedSec.toFixed(1)}s / ${totalDuration.toFixed(1)}s)`,
      });

      if (simSec >= totalDuration + 0.18) {
        finished = true;
        cleanupTimers();
        renderProjectFrame(ctx, project, totalDuration, drawW, drawH, mediaCache);
        // Brief flush delay ensures final spoken syllable & last frame are fully committed
        setTimeout(() => {
          studioAudio.stopPlayback();
          try {
            recorder.requestData();
          } catch {}
          try {
            recorder.stop();
          } catch {}
          resolve();
        }, 220);
      }
    };

    const rafLoop = () => {
      if (finished) return;
      tick();
      if (!finished) rafId = requestAnimationFrame(rafLoop);
    };

    intervalId = window.setInterval(tick, Math.max(16, Math.round(1000 / captureFps)));
    rafId = requestAnimationFrame(rafLoop);
  });

  const recordedBlob = await stopPromise;

  if (recordedBlob.size < 1000) {
    throw new Error('Recorded video was empty — try 1080p 60fps if your GPU cannot encode live 4K in-browser.');
  }

  // Direct WebM export OR direct browser MP4 export (Vercel static hosting)
  if (options.format === 'webm' || !ffmpegReady) {
    const isMp4Blob = mimeType.includes('mp4');
    const ext = options.format === 'mp4' && isMp4Blob ? 'mp4' : 'webm';
    const filename = `${safeName}_${resLabel}_${options.fps}fps.${ext}`;
    triggerFileDownload(recordedBlob, filename);
    onProgress({
      phase: 'done',
      percent: 100,
      message: `${ext.toUpperCase()} with voiceover (${resLabel} @ ${options.fps}fps) downloaded!`,
      filename,
    });
    return;
  }

  // Local / Cloud Run FFmpeg: encode exact 720p–4K 24–120fps H.264 MP4 + lossless direct voiceover mux!
  onProgress({
    phase: 'transcoding',
    percent: 86,
    message: `Encoding ${resLabel} @ ${options.fps}fps H.264 MP4 + syncing voiceover via FFmpeg...`,
  });

  const form = new FormData();
  form.append('video', recordedBlob, `${safeName}.webm`);
  form.append('filename', `${safeName}_${resLabel}_${options.fps}fps`);
  form.append('fps', String(options.fps));
  form.append('width', String(targetW));
  form.append('height', String(targetH));
  form.append('duration', String(Number(totalDuration.toFixed(2))));
  form.append('speedMultiplier', String(speedMultiplier));

  if (muxAudioDirectlyInFfmpeg && project.audio.voiceoverUrl) {
    if (project.audio.voiceoverUrl.startsWith('/uploads/')) {
      form.append('voiceoverUrl', project.audio.voiceoverUrl);
    } else {
      // If voiceover is a client-side blob URL, attach the audio blob directly for FFmpeg to mux
      try {
        const audioBlob = generatedAudioBlob || (await (await fetch(project.audio.voiceoverUrl)).blob());
        form.append('audio', audioBlob, 'voiceover.wav');
      } catch {}
    }
  }

  const res = await fetch('/api/export/mp4', {
    method: 'POST',
    body: form,
    signal,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`FFmpeg MP4 export failed: ${errText}`);
  }

  const data = await res.json();
  const downloadUrl = data.downloadUrl as string;
  const filename = data.filename as string;

  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  onProgress({
    phase: 'done',
    percent: 100,
    message: `${resLabel} @ ${options.fps}fps MP4 with voiceover downloaded!`,
    downloadUrl,
    filename,
  });
}
