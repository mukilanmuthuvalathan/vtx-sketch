import { ExportOptions, StoryProject } from '../types/story';
import { studioAudio } from './audioEngine';
import { getTotalDuration, MediaCache, renderProjectFrame } from './canvasRenderer';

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
  setTimeout(() => URL.revokeObjectURL(url), 4000);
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
    '4k': { w: 3840, h: 2160, bps: 32_000_000 },
    '1440p': { w: 2560, h: 1440, bps: 18_000_000 },
    '1080p': { w: 1920, h: 1080, bps: 10_000_000 },
    '720p': { w: 1280, h: 720, bps: 6_000_000 },
  };
  const cfg = map[resolution] || map['1080p'];
  return isVertical
    ? { width: cfg.h, height: cfg.w, bitrate: cfg.bps }
    : { width: cfg.w, height: cfg.h, bitrate: cfg.bps };
}

/**
 * Renders the full StoryProject to 720p / 1080p / 2K / 4K video at 24–120 FPS.
 * - Uses FFmpeg backend for guaranteed universal 4K 60/90/120fps H.264/AAC MP4 (with 2× precision capture for >60fps).
 * - Uses native browser H.264 MP4 capture automatically when hosted statically (e.g. Vercel).
 */
export async function exportProjectVideo(
  project: StoryProject,
  options: ExportOptions,
  mediaCache: MediaCache,
  onProgress: (p: ExportProgress) => void,
  signal?: AbortSignal,
  ffmpegReady = true
): Promise<void> {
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

  const { width: baseW, height: baseH, bitrate } = getTargetDimensions(
    options.resolution,
    project.aspectRatio
  );

  // For true 90fps / 120fps on FFmpeg, run simulation at 0.5x so the browser genuinely draws 2x unique frames
  const usePrecisionHighFps = options.format === 'mp4' && ffmpegReady && options.fps > 60;
  const speedMultiplier = usePrecisionHighFps ? 2 : 1;
  const captureFps = usePrecisionHighFps ? Math.round(options.fps / 2) : Math.min(60, options.fps);

  const canvas = document.createElement('canvas');
  canvas.width = baseW;
  canvas.height = baseH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const totalDuration = Math.max(1, getTotalDuration(project));
  const canvasStream = canvas.captureStream(captureFps);
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  // In 1x mode, mix voiceover directly into the MediaRecorder stream.
  // In 2x high-FPS precision mode, FFmpeg muxes the original voiceover at exact 1.0x speed.
  let exportAudioNode: MediaStreamAudioDestinationNode | undefined;
  const shouldRecordLiveAudio = options.includeAudio && !usePrecisionHighFps;
  if (shouldRecordLiveAudio) {
    await studioAudio.syncTracks(project.audio);
    const { stream: audioStream, node } = studioAudio.createExportStream();
    exportAudioNode = node;
    tracks.push(...audioStream.getAudioTracks());
  }

  const combinedStream = new MediaStream(tracks);

  // Pick native MP4 container when exporting MP4 directly in browser without FFmpeg
  const mp4Candidates = [
    'video/mp4;codecs=avc1.4d002a,mp4a.40.2',
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1',
    'video/mp4',
  ];
  const webmCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];

  const wantDirectBrowserMp4 = options.format === 'mp4' && !ffmpegReady;
  const nativeMp4Mime = mp4Candidates.find((m) => MediaRecorder.isTypeSupported(m));
  const mimeType =
    (wantDirectBrowserMp4 && nativeMp4Mime) ||
    webmCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ||
    'video/webm';

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: bitrate,
  });

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopPromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
  });

  // Render initial frame before starting recorder
  renderProjectFrame(ctx, project, 0, baseW, baseH, mediaCache);
  recorder.start(250);

  if (shouldRecordLiveAudio && exportAudioNode) {
    studioAudio.startPlayback(0, project.audio, exportAudioNode);
  }

  const resLabel = options.resolution.toUpperCase();
  onProgress({
    phase: 'rendering',
    percent: 1,
    message: `Rendering ${resLabel} @ ${options.fps}fps (${totalDuration.toFixed(1)}s)...`,
  });

  const startMs = performance.now();
  const renderMaxPct = options.format === 'mp4' && ffmpegReady ? 80 : 98;

  await new Promise<void>((resolve, reject) => {
    const step = () => {
      if (signal?.aborted) {
        studioAudio.stopPlayback();
        try {
          recorder.stop();
        } catch {}
        reject(new Error('Export cancelled'));
        return;
      }

      const wallElapsedSec = (performance.now() - startMs) / 1000;
      const simSec = wallElapsedSec / speedMultiplier;
      const clampedSec = Math.min(totalDuration, simSec);

      const { sceneIndex } = renderProjectFrame(ctx, project, clampedSec, baseW, baseH, mediaCache);

      const pct = Math.min(renderMaxPct, Math.round((clampedSec / totalDuration) * renderMaxPct));
      onProgress({
        phase: 'rendering',
        percent: pct,
        message: `Rendering ${resLabel} ${options.fps}fps — scene ${Math.max(1, sceneIndex + 1)}/${project.scenes.length} (${clampedSec.toFixed(1)}s / ${totalDuration.toFixed(1)}s)`,
      });

      if (simSec >= totalDuration + 0.1) {
        studioAudio.stopPlayback();
        recorder.stop();
        resolve();
        return;
      }
      requestAnimationFrame(step);
    };

    requestAnimationFrame(step);
  });

  const recordedBlob = await stopPromise;

  // Direct WebM export OR direct browser MP4 export (when hosted without FFmpeg backend)
  if (options.format === 'webm' || !ffmpegReady) {
    const isMp4Blob = mimeType.includes('mp4');
    const ext = options.format === 'mp4' && isMp4Blob ? 'mp4' : 'webm';
    const filename = `${safeName}_${resLabel}_${options.fps}fps.${ext}`;
    triggerFileDownload(recordedBlob, filename);
    onProgress({
      phase: 'done',
      percent: 100,
      message: `${ext.toUpperCase()} (${resLabel} @ ${options.fps}fps) downloaded!`,
      filename,
    });
    return;
  }

  // Transcode to guaranteed universal 4K / 2K / 1080p 24–120fps H.264 / AAC MP4 via FFmpeg
  onProgress({
    phase: 'transcoding',
    percent: 86,
    message: `Encoding ${resLabel} @ ${options.fps}fps H.264 MP4 via FFmpeg...`,
  });

  const form = new FormData();
  form.append('video', recordedBlob, `${safeName}.webm`);
  form.append('filename', `${safeName}_${resLabel}_${options.fps}fps`);
  form.append('fps', String(options.fps));
  form.append('width', String(baseW));
  form.append('height', String(baseH));
  form.append('speedMultiplier', String(speedMultiplier));
  if (options.includeAudio && usePrecisionHighFps && project.audio.voiceoverUrl) {
    form.append('voiceoverUrl', project.audio.voiceoverUrl);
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
    message: `${resLabel} @ ${options.fps}fps MP4 rendered and downloaded!`,
    downloadUrl,
    filename,
  });
}
