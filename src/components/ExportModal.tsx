import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCode,
  FileText,
  Film,
  Loader2,
  Volume2,
  X,
  AlertCircle,
} from 'lucide-react';
import { ExportOptions, StoryProject } from '../types/story';
import { getTotalDuration, MediaCache } from '../engine/canvasRenderer';
import { ExportProgress, exportProjectVideo } from '../engine/exporter';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: StoryProject;
  mediaCache: MediaCache;
  ffmpegReady: boolean;
  onProjectUpdated?: (updated: StoryProject) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  project,
  mediaCache,
  ffmpegReady,
  onProjectUpdated,
}) => {
  const [format, setFormat] = useState<ExportOptions['format']>('mp4');
  const [resolution, setResolution] = useState<ExportOptions['resolution']>('4k');
  const [fps, setFps] = useState<ExportOptions['fps']>(60);
  const [includeAudio, setIncludeAudio] = useState(true);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [exporting, setExporting] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  if (!isOpen) return null;

  const totalSec = getTotalDuration(project);
  const resMap: Record<ExportOptions['resolution'], [number, number]> = {
    '4k': [3840, 2160],
    '1440p': [2560, 1440],
    '1080p': [1920, 1080],
    '720p': [1280, 720],
  };
  const [rw, rh] = resMap[resolution];
  const dims = project.aspectRatio === '9:16' ? `${rh} × ${rw}` : `${rw} × ${rh}`;

  const handleStart = async () => {
    setExporting(true);
    setProgress({ phase: 'rendering', percent: 0, message: 'Preparing canvas renderer...' });
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await exportProjectVideo(
        project,
        { format, resolution, fps, includeAudio },
        mediaCache,
        (p) => setProgress(p),
        controller.signal,
        ffmpegReady,
        onProjectUpdated
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Export failed';
      setProgress({ phase: 'error', percent: 0, message: msg });
    } finally {
      setExporting(false);
    }
  };

  const handleCancel = () => {
    if (exporting) {
      abortRef.current?.abort();
      setExporting(false);
    } else {
      setProgress(null);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#141720] border border-white/15 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Film className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Export Story Video</h2>
              <p className="text-[11px] text-zinc-400">
                {project.scenes.length} scenes • {totalSec.toFixed(1)}s • {dims} @ {fps}fps
              </p>
            </div>
          </div>
          <button
            onClick={handleCancel}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Format cards */}
          <div className="grid grid-cols-2 gap-2">
            {[
              {
                id: 'mp4' as const,
                label: 'MP4 Video (H.264)',
                sub: ffmpegReady ? '4K 60–120fps via FFmpeg' : 'Direct browser MP4 capture',
                icon: Film,
                disabled: false,
              },
              {
                id: 'webm' as const,
                label: 'WebM Video',
                sub: 'Instant browser capture',
                icon: Download,
                disabled: false,
              },
              {
                id: 'srt' as const,
                label: 'SRT Subtitles',
                sub: 'YouTube CC caption file',
                icon: FileText,
                disabled: false,
              },
              {
                id: 'json' as const,
                label: 'Storyboard JSON',
                sub: 'Backup / share project',
                icon: FileCode,
                disabled: false,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  disabled={item.disabled || exporting}
                  onClick={() => setFormat(item.id)}
                  className={`p-3 rounded-xl border text-left transition ${
                    format === item.id
                      ? 'bg-amber-400/15 border-amber-400/50'
                      : 'bg-[#0d0f15] border-white/10 hover:border-white/25'
                  } disabled:opacity-40`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-zinc-100">
                    <Icon className="w-3.5 h-3.5 text-amber-400" />
                    <span>{item.label}</span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">{item.sub}</div>
                </button>
              );
            })}
          </div>

          {/* Video quality controls */}
          {(format === 'mp4' || format === 'webm') && (
            <div className="space-y-3 bg-[#0d0f15] p-3.5 rounded-xl border border-white/10">
              {/* Quick Quality Presets */}
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className="text-[10px] font-semibold text-zinc-400 uppercase">Quick Presets</span>
                <div className="flex items-center gap-1">
                  {[
                    { label: '4K 120fps', r: '4k' as const, f: 120 as const },
                    { label: '4K 60fps', r: '4k' as const, f: 60 as const },
                    { label: '2K 60fps', r: '1440p' as const, f: 60 as const },
                    { label: '1080p 60fps', r: '1080p' as const, f: 60 as const },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={exporting}
                      onClick={() => {
                        setResolution(preset.r);
                        setFps(preset.f);
                      }}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition ${
                        resolution === preset.r && fps === preset.f
                          ? 'bg-amber-400 text-zinc-950'
                          : 'bg-[#171b25] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Resolution</label>
                  <select
                    disabled={exporting}
                    value={resolution}
                    onChange={(e) =>
                      setResolution(e.target.value as ExportOptions['resolution'])
                    }
                    className="w-full rounded-lg bg-[#171b25] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-100"
                  >
                    <option value="4k">4K Ultra HD (2160p)</option>
                    <option value="1440p">2K QHD (1440p)</option>
                    <option value="1080p">Full HD (1080p)</option>
                    <option value="720p">HD (720p Faster)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Frame Rate (FPS)</label>
                  <select
                    disabled={exporting}
                    value={fps}
                    onChange={(e) =>
                      setFps(Number(e.target.value) as ExportOptions['fps'])
                    }
                    className="w-full rounded-lg bg-[#171b25] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-100"
                  >
                    <option value={120}>120 FPS (Ultra Smooth)</option>
                    <option value={90}>90 FPS (High Motion)</option>
                    <option value={60}>60 FPS (YouTube 60fps)</option>
                    <option value={30}>30 FPS (Standard)</option>
                    <option value={24}>24 FPS (Cinematic)</option>
                  </select>
                </div>
              </div>

              {fps > 60 && ffmpegReady && format === 'mp4' && (
                <div className="text-[11px] text-amber-300/90 bg-amber-400/10 border border-amber-400/25 rounded-lg px-2.5 py-1.5">
                  True {fps}fps precision mode: captures 2× frames cleanly and encodes native {resolution.toUpperCase()} {fps}fps H.264 MP4 via FFmpeg.
                </div>
              )}

              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pt-0.5">
                <input
                  type="checkbox"
                  disabled={exporting}
                  checked={includeAudio}
                  onChange={(e) => setIncludeAudio(e.target.checked)}
                  className="accent-amber-400 rounded"
                />
                <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Include Voiceover Audio</span>
              </label>
            </div>
          )}

          {/* Progress area */}
          {progress && (
            <div className="p-3.5 rounded-xl bg-[#0d0f15] border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-zinc-200 font-medium">
                  {progress.phase === 'done' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : progress.phase === 'error' ? (
                    <AlertCircle className="w-4 h-4 text-red-400" />
                  ) : (
                    <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />
                  )}
                  <span>{progress.message}</span>
                </div>
                <span className="font-mono text-amber-400">{progress.percent}%</span>
              </div>
              <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    progress.phase === 'error'
                      ? 'bg-red-500'
                      : progress.phase === 'done'
                      ? 'bg-emerald-400'
                      : 'bg-amber-400'
                  }`}
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              {progress.downloadUrl && (
                <a
                  href={progress.downloadUrl}
                  download={progress.filename}
                  className="inline-flex items-center gap-1.5 text-xs text-amber-300 hover:underline pt-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download {progress.filename} again
                </a>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              onClick={handleCancel}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-zinc-400 hover:text-white transition"
            >
              {exporting ? 'Cancel Export' : 'Close'}
            </button>
            <button
              disabled={exporting}
              onClick={handleStart}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-zinc-950 text-xs font-bold shadow-lg shadow-amber-500/20 transition"
            >
              {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{exporting ? 'Rendering...' : `Export ${format.toUpperCase()}`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
