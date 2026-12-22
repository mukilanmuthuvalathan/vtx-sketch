import React, { useEffect, useRef } from 'react';
import {
  Grid3X3,
  MessageSquareText,
  Pause,
  Play,
  Repeat,
  SkipBack,
  Sparkles,
  Mic,
} from 'lucide-react';
import { CaptionStyle, StoryProject } from '../types/story';
import { getTotalDuration, MediaCache, renderProjectFrame } from '../engine/canvasRenderer';

interface CanvasStageProps {
  project: StoryProject;
  currentTime: number;
  isPlaying: boolean;
  loop: boolean;
  mediaCache: MediaCache;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onStepScene: (dir: -1 | 1) => void;
  onToggleLoop: () => void;
  onToggleProjectFlag: (flag: 'showCaptions' | 'handBoil' | 'paperTexture') => void;
  onCaptionStyleChange: (style: CaptionStyle) => void;
  onToggleAudioFlag: (flag: 'useProceduralMusic' | 'enableTtsPreview' | 'enableSfx') => void;
}

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const t = Math.floor((sec - Math.floor(sec)) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${t}`;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  project,
  currentTime,
  isPlaying,
  loop,
  mediaCache,
  onTogglePlay,
  onSeek,
  onStepScene,
  onToggleLoop,
  onToggleProjectFlag,
  onCaptionStyleChange,
  onToggleAudioFlag,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const totalDuration = getTotalDuration(project);
  const isVertical = project.aspectRatio === '9:16';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = isVertical ? 720 : 1280;
    const h = isVertical ? 1280 : 720;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderProjectFrame(ctx, project, currentTime, w, h, mediaCache);
  }, [project, currentTime, isVertical, mediaCache]);

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#0b0d12] checker-bg relative">
      {/* Main preview stage */}
      <div className="flex-1 flex items-center justify-center p-4 md:p-6 min-h-0 overflow-hidden">
        <div
          className={`relative rounded-xl overflow-hidden shadow-2xl shadow-black/70 ring-1 ring-white/15 transition-all ${
            isVertical ? 'h-full max-h-[540px] aspect-[9/16]' : 'w-full max-w-[920px] max-h-full aspect-video'
          }`}
        >
          <canvas
            ref={canvasRef}
            onClick={onTogglePlay}
            className="w-full h-full block cursor-pointer"
          />
          {!isPlaying && (
            <button
              onClick={onTogglePlay}
              className="absolute bottom-3 right-3 p-2.5 rounded-full bg-black/60 hover:bg-amber-400 text-white hover:text-zinc-950 backdrop-blur-md border border-white/15 transition opacity-80 hover:opacity-100"
              title="Play preview (Space)"
            >
              <Play className="w-4 h-4 fill-current" />
            </button>
          )}
        </div>
      </div>

      {/* Transport & Quick Stage Toggles */}
      <div className="h-12 border-t border-white/10 bg-[#11131a] px-4 flex items-center justify-between gap-3 shrink-0">
        {/* Left: Timecode */}
        <div className="flex items-center gap-2 font-mono text-xs min-w-[130px]">
          <span className="text-amber-400 font-semibold">{fmtTime(currentTime)}</span>
          <span className="text-zinc-600">/</span>
          <span className="text-zinc-400">{fmtTime(totalDuration)}</span>
        </div>

        {/* Center: Playback controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onSeek(0)}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition"
            title="Restart from 00:00"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            onClick={() => onStepScene(-1)}
            className="px-2 py-1 rounded-lg text-[11px] font-medium text-zinc-400 hover:text-white hover:bg-white/10 transition"
            title="Previous Scene"
          >
            Prev
          </button>
          <button
            onClick={onTogglePlay}
            className="w-9 h-9 rounded-full bg-amber-400 hover:bg-amber-300 text-zinc-950 flex items-center justify-center shadow-md shadow-amber-500/20 transition"
            title="Play / Pause (Space)"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>
          <button
            onClick={() => onStepScene(1)}
            className="px-2 py-1 rounded-lg text-[11px] font-medium text-zinc-400 hover:text-white hover:bg-white/10 transition"
            title="Next Scene"
          >
            Next
          </button>
          <button
            onClick={onToggleLoop}
            className={`p-1.5 rounded-lg transition ${
              loop
                ? 'text-amber-400 bg-amber-400/15'
                : 'text-zinc-400 hover:text-white hover:bg-white/10'
            }`}
            title="Loop Playback"
          >
            <Repeat className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Stage quick toggles */}
        <div className="hidden md:flex items-center gap-1">
          <button
            onClick={() => onToggleProjectFlag('showCaptions')}
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition ${
              project.showCaptions
                ? 'bg-white/10 text-amber-300'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Toggle Kinetic Subtitles"
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            <span>CC</span>
          </button>
          {project.showCaptions && (
            <select
              value={project.captionStyle || 'highlight-pop'}
              onChange={(e) => onCaptionStyleChange(e.target.value as CaptionStyle)}
              className="bg-zinc-900 border border-white/10 rounded-md px-1.5 py-1 text-[11px] font-medium text-amber-200 outline-none cursor-pointer"
              title="Caption Visual Style"
            >
              <option value="highlight-pop">Pop Badge</option>
              <option value="clean-outline">Bold Outline</option>
              <option value="karaoke-pill">Karaoke Bar</option>
              <option value="editorial-box">Sketch Ribbon</option>
            </select>
          )}
          <button
            onClick={() => onToggleProjectFlag('handBoil')}
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition ${
              project.handBoil
                ? 'bg-white/10 text-amber-300'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Toggle Hand-Drawn Line Boil"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Boil</span>
          </button>
          <button
            onClick={() => onToggleProjectFlag('paperTexture')}
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition ${
              project.paperTexture
                ? 'bg-white/10 text-amber-300'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Toggle Paper/Grid Texture"
          >
            <Grid3X3 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onToggleAudioFlag('enableTtsPreview')}
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition ${
              project.audio.enableTtsPreview
                ? 'bg-white/10 text-emerald-300'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
            title="Toggle Live Voice Narration Preview (TTS)"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>TTS</span>
          </button>
        </div>
      </div>
    </div>
  );
};
