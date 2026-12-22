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

/**
 * Renders the full StoryProject to video using an offscreen Canvas + mixed Web Audio stream,
 * then optionally transcodes to YouTube-ready H.264/AAC MP4 via our local FFmpeg server.
 */
export async function exportProjectVideo(
  project: StoryProject,
  options: ExportOptions,
  mediaCache: MediaCache,
  onProgress: (p: ExportProgress) => void,
  signal?: AbortSignal
): Promise<void> {
  const safeName = project.name.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_|_$/g, '') || 'vtx_sketch_video';

  if (options.format === 'srt') {
    const srt = generateSrtSubtitles(project);
    triggerFileDownload(new Blob([srt], { type: 'text/plain;charset=utf-8' }), `${safeName}.srt`);
    onProgress({ phase: 'done', percent: 100, message: 'SRT subtitles downloaded!', filename: `${safeName}.srt` });
    return;
  }

  if (options.format === 'json') {
    const json = JSON.stringify(project, null, 2);
    triggerFileDownload(new Blob([json], { type: 'application/json' }), `${safeName}.storysketch.json`);
    onProgress({ phase: 'done', percent: 100, message: 'Storyboard JSON downloaded!', filename: `${safeName}.storysketch.json` });
    return;
  }

  const isVertical = project.aspectRatio === '9:16';
  const baseW = options.resolution === '1080p' ? (isVertical ? 1080 : 1920) : isVertical ? 720 : 1280;
  const baseH = options.resolution === '1080p' ? (isVertical ? 1920 : 1080) : isVertical ? 1280 : 720;

  const canvas = document.createElement('canvas');
  canvas.width = baseW;
  canvas.height = baseH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const totalDuration = Math.max(1, getTotalDuration(project));
  const canvasStream = canvas.captureStream(options.fps);
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  let exportAudioNode: MediaStreamAudioDestinationNode | undefined;
  if (options.includeAudio) {
    await studioAudio.syncTracks(project.audio);
    const { stream: audioStream, node } = studioAudio.createExportStream();
    exportAudioNode = node;
    tracks.push(...audioStream.getAudioTracks());
  }

  const combinedStream = new MediaStream(tracks);
  const mimeCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: options.resolution === '1080p' ? 8_000_000 : 5_000_000,
  });

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopPromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
  });

  // Render first frame before starting recorder
  renderProjectFrame(ctx, project, 0, baseW, baseH, mediaCache);
  recorder.start(250);

  if (options.includeAudio && exportAudioNode) {
    studioAudio.startPlayback(0, project.audio, exportAudioNode);
  }

  onProgress({
    phase: 'rendering',
    percent: 1,
    message: `Rendering ${options.resolution} animation (${totalDuration.toFixed(1)}s)...`,
  });

  const startMs = performance.now();
  let lastSceneIdx = -1;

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

      const elapsedSec = (performance.now() - startMs) / 1000;
      const clampedSec = Math.min(totalDuration, elapsedSec);

      const { sceneIndex } = renderProjectFrame(ctx, project, clampedSec, baseW, baseH, mediaCache);
      if (sceneIndex !== lastSceneIdx && sceneIndex >= 0) {
        lastSceneIdx = sceneIndex;
        if (options.includeAudio && exportAudioNode && sceneIndex > 0) {
          studioAudio.playSceneSfx(project.audio.enableSfx, exportAudioNode);
        }
      }

      const pct = Math.min(options.format === 'mp4' ? 82 : 98, Math.round((clampedSec / totalDuration) * (options.format === 'mp4' ? 82 : 98)));
      onProgress({
        phase: 'rendering',
        percent: pct,
        message: `Rendering scene ${Math.max(1, sceneIndex + 1)} of ${project.scenes.length} (${clampedSec.toFixed(1)}s / ${totalDuration.toFixed(1)}s)`,
      });

      if (elapsedSec >= totalDuration + 0.12) {
        studioAudio.stopPlayback();
        recorder.stop();
        resolve();
        return;
      }
      requestAnimationFrame(step);
    };

    requestAnimationFrame(step);
  });

  const webmBlob = await stopPromise;

  if (options.format === 'webm') {
    const filename = `${safeName}.webm`;
    triggerFileDownload(webmBlob, filename);
    onProgress({ phase: 'done', percent: 100, message: 'WebM video ready and downloaded!', filename });
    return;
  }

  // Transcode WebM -> crisp YouTube-ready H.264 / AAC MP4 via local FFmpeg server
  onProgress({
    phase: 'transcoding',
    percent: 88,
    message: 'Transcoding to H.264 MP4 via local FFmpeg...',
  });

  const form = new FormData();
  form.append('video', webmBlob, `${safeName}.webm`);
  form.append('filename', safeName);
  form.append('fps', String(options.fps));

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

  // Automatically trigger download
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  onProgress({
    phase: 'done',
    percent: 100,
    message: 'MP4 video rendered and downloaded!',
    downloadUrl,
    filename,
  });
}
