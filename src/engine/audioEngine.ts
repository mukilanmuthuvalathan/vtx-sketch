import { AudioTrackConfig, Scene } from '../types/story';

/**
 * Web Audio engine that synthesizes calm Almost-Everything style ambient music,
 * plays subtle sketch/pop SFX on scene transitions, decodes uploaded voiceover/music
 * files, extracts timeline waveforms, and mixes everything into a MediaStream for export.
 */
export class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private voiceSource: AudioBufferSourceNode | null = null;
  private musicSource: AudioBufferSourceNode | null = null;
  private voiceBuffer: AudioBuffer | null = null;
  private musicBuffer: AudioBuffer | null = null;
  private loadedVoiceUrl = '';
  private loadedMusicUrl = '';
  private chordStep = 0;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  async ensureResumed(): Promise<AudioContext> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx;
  }

  hasVoiceBuffer(): boolean {
    return this.voiceBuffer !== null;
  }

  async loadAudioBuffer(url: string): Promise<{ buffer: AudioBuffer; peaks: number[] }> {
    const ctx = this.ensureContext();
    const res = await fetch(url);
    const arrayBuf = await res.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuf);
    return { buffer: decoded, peaks: extractPeaks(decoded, 120) };
  }

  async syncTracks(config: AudioTrackConfig): Promise<{ voicePeaks?: number[]; musicPeaks?: number[] }> {
    const out: { voicePeaks?: number[]; musicPeaks?: number[] } = {};
    if (config.voiceoverUrl && config.voiceoverUrl !== this.loadedVoiceUrl) {
      try {
        const res = await this.loadAudioBuffer(config.voiceoverUrl);
        this.voiceBuffer = res.buffer;
        this.loadedVoiceUrl = config.voiceoverUrl;
        out.voicePeaks = res.peaks;
      } catch {
        this.voiceBuffer = null;
      }
    } else if (!config.voiceoverUrl) {
      this.voiceBuffer = null;
      this.loadedVoiceUrl = '';
    }

    if (config.musicUrl && config.musicUrl !== this.loadedMusicUrl) {
      try {
        const res = await this.loadAudioBuffer(config.musicUrl);
        this.musicBuffer = res.buffer;
        this.loadedMusicUrl = config.musicUrl;
        out.musicPeaks = res.peaks;
      } catch {
        this.musicBuffer = null;
      }
    } else if (!config.musicUrl) {
      this.musicBuffer = null;
      this.loadedMusicUrl = '';
    }
    return out;
  }

  startPlayback(
    offsetSec: number,
    config: AudioTrackConfig,
    destinationOverride?: AudioNode
  ) {
    this.stopPlayback();
    const ctx = this.ensureContext();
    const dest = destinationOverride || this.masterGain!;

    // 1. Voiceover track only (background music & SFX disabled)
    if (this.voiceBuffer && offsetSec < this.voiceBuffer.duration) {
      const src = ctx.createBufferSource();
      src.buffer = this.voiceBuffer;
      const gain = ctx.createGain();
      gain.gain.value = config.voiceoverVolume;
      src.connect(gain);
      gain.connect(dest);
      src.start(0, Math.max(0, offsetSec));
      this.voiceSource = src;
    }
  }

  stopPlayback() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    try {
      this.voiceSource?.stop();
    } catch {}
    try {
      this.musicSource?.stop();
    } catch {}
    this.voiceSource = null;
    this.musicSource = null;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  /**
   * Subtle crisp marker pop + gentle paper swoosh when a new scene enters.
   */
  playSceneSfx(_enabled: boolean, _destinationOverride?: AudioNode) {
    // Scene transition SFX disabled — voiceover only
  }

  speakSceneNarration(scene: Scene, config: AudioTrackConfig) {
    if (!config.enableTtsPreview || this.voiceBuffer) return;
    if (!('speechSynthesis' in window) || !scene.narration.trim()) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(scene.narration);
    utter.rate = config.ttsRate || 1.02;
    utter.pitch = 1.0;
    utter.volume = Math.min(1, config.voiceoverVolume);
    window.speechSynthesis.speak(utter);
  }

  /**
   * Creates a MediaStreamDestination with an inaudible keep-alive carrier so Chromium
   * MediaRecorder always emits continuous audio timestamps across the entire exported video.
   */
  createExportStream(): {
    stream: MediaStream;
    node: MediaStreamAudioDestinationNode;
    cleanup: () => void;
  } {
    const ctx = this.ensureContext();
    const dest = ctx.createMediaStreamDestination();

    // Keep-alive near-silent carrier prevents MediaRecorder audio stalls during pauses
    const keepOsc = ctx.createOscillator();
    const keepGain = ctx.createGain();
    keepOsc.frequency.value = 180;
    keepGain.gain.value = 0.00001;
    keepOsc.connect(keepGain);
    keepGain.connect(dest);
    keepOsc.start();

    const cleanup = () => {
      try {
        keepOsc.stop();
        keepOsc.disconnect();
        keepGain.disconnect();
      } catch {}
    };

    return { stream: dest.stream, node: dest, cleanup };
  }

  private triggerAmbientChord(
    ctx: AudioContext,
    dest: AudioNode,
    mood: AudioTrackConfig['musicMood'],
    volume: number
  ) {
    const progressions: Record<string, number[][]> = {
      'calm-lofi': [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 392.0], // G6
      ],
      inspiring: [
        [293.66, 369.99, 440.0, 554.37], // Dmaj7
        [246.94, 293.66, 369.99, 440.0], // Bm7
        [196.0, 246.94, 293.66, 369.99], // Gmaj7
        [220.0, 277.18, 329.63, 440.0], // A
      ],
      'focused-pulse': [
        [220.0, 261.63, 329.63, 440.0], // Am
        [174.61, 220.0, 261.63, 349.23], // F
        [261.63, 329.63, 392.0, 523.25], // C
        [196.0, 246.94, 293.66, 392.0], // G
      ],
    };

    const chords = progressions[mood] || progressions['calm-lofi'];
    const notes = chords[this.chordStep % chords.length];
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = mood === 'focused-pulse' ? 1100 : 880;
    filter.connect(dest);

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const noteVol = volume / (notes.length * 1.15);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(noteVol, now + 0.16 + i * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 2.18);

      osc.connect(gain);
      gain.connect(filter);
      osc.start(now + i * 0.02);
      osc.stop(now + 2.24);
    });
  }
}

function extractPeaks(buffer: AudioBuffer, bars: number): number[] {
  const data = buffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(data.length / bars));
  const peaks: number[] = [];
  for (let i = 0; i < bars; i++) {
    let max = 0;
    const start = i * blockSize;
    const end = Math.min(data.length, start + blockSize);
    for (let j = start; j < end; j += Math.max(1, Math.floor(blockSize / 80))) {
      const v = Math.abs(data[j]);
      if (v > max) max = v;
    }
    peaks.push(Math.max(0.08, Math.min(1, max)));
  }
  return peaks;
}

export const studioAudio = new StudioAudioEngine();
