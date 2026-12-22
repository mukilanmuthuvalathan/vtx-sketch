import React, { useRef, useState } from 'react';
import {
  Copy,
  Film,
  MessageSquareText,
  Mic,
  Plus,
  Scissors,
  Trash2,
  GripVertical,
} from 'lucide-react';
import { Scene, StoryProject } from '../types/story';
import { getTotalDuration } from '../engine/canvasRenderer';

interface TimelineProps {
  project: StoryProject;
  currentTime: number;
  selectedSceneId: string | null;
  voicePeaks: number[];
  onSeek: (timeSec: number) => void;
  onSelectScene: (id: string, seekStart?: number) => void;
  onAddScene: () => void;
  onDuplicateScene: (id: string) => void;
  onSplitScene: (id: string) => void;
  onDeleteScene: (id: string) => void;
  onReorderScene: (fromIdx: number, toIdx: number) => void;
  onResizeScene: (id: string, newDuration: number) => void;
}

const PX_PER_SEC = 42;

export const Timeline: React.FC<TimelineProps> = ({
  project,
  currentTime,
  selectedSceneId,
  voicePeaks,
  onSeek,
  onSelectScene,
  onAddScene,
  onDuplicateScene,
  onSplitScene,
  onDeleteScene,
  onReorderScene,
  onResizeScene,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [pxPerSec, setPxPerSec] = useState<number>(() => (project.scenes.length > 40 ? 20 : 38));
  const totalDuration = Math.max(10, getTotalDuration(project));
  const effectivePx = pxPerSec;
  const timelineWidth = Math.max(760, Math.ceil((totalDuration + 4) * effectivePx));

  // Precompute scene start offsets
  const offsets: number[] = [];
  let acc = 0;
  for (const s of project.scenes) {
    offsets.push(acc);
    acc += Math.max(0.5, s.duration);
  }

  const handleRulerPointerDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const updateFromClientX = (clientX: number) => {
      const x = Math.max(0, clientX - rect.left);
      onSeek(Math.min(getTotalDuration(project), x / effectivePx));
    };
    updateFromClientX(e.clientX);

    const onMove = (ev: MouseEvent) => updateFromClientX(ev.clientX);
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleResizeStart = (e: React.MouseEvent, scene: Scene) => {
    e.stopPropagation();
    const startX = e.clientX;
    const startDur = scene.duration;

    const onMove = (ev: MouseEvent) => {
      const deltaSec = (ev.clientX - startX) / effectivePx;
      const next = Math.max(1.5, Math.min(18, Number((startDur + deltaSec).toFixed(1))));
      onResizeScene(scene.id, next);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const tickStep = effectivePx < 18 ? 10 : effectivePx < 28 ? 5 : 2;
  const rulerTicks: number[] = [];
  for (let s = 0; s <= Math.ceil(totalDuration + 3); s += tickStep) {
    rulerTicks.push(s);
  }

  return (
    <section className="h-56 border-t border-white/10 bg-[#0e1017] flex flex-col shrink-0 select-none">
      {/* Timeline toolbar */}
      <div className="h-9 border-b border-white/10 px-3 flex items-center justify-between bg-[#131620] shrink-0">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
          <span>Story Timeline</span>
          <span className="text-[11px] font-mono text-zinc-500">
            {project.scenes.length} scenes • {getTotalDuration(project).toFixed(1)}s
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="hidden md:flex items-center gap-1.5 text-[10px] text-zinc-400">
            <span>Zoom</span>
            <input
              type="range"
              min={12}
              max={52}
              value={pxPerSec}
              onChange={(e) => setPxPerSec(Number(e.target.value))}
              className="w-20 accent-amber-400"
              title="Timeline zoom"
            />
          </div>
          <button
            onClick={onAddScene}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-300 text-[11px] font-semibold transition"
          >
            <Plus className="w-3.5 h-3.5" /> Add Scene
          </button>
        </div>
      </div>

      {/* Track Headers + Scrollable Multi-track Canvas */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left track labels */}
        <div className="w-28 border-r border-white/10 bg-[#11131b] shrink-0 flex flex-col">
          <div className="h-7 border-b border-white/10 px-2.5 flex items-center text-[10px] font-mono text-zinc-500">
            TIME
          </div>
          <div className="h-[78px] border-b border-white/5 px-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-zinc-300">
            <Film className="w-3.5 h-3.5 text-amber-400" />
            <span>Visuals</span>
          </div>
          <div className="h-9 border-b border-white/5 px-2.5 flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
            <MessageSquareText className="w-3.5 h-3.5 text-sky-400" />
            <span>Captions</span>
          </div>
          <div className="flex-1 px-2.5 flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
            <Mic className="w-3.5 h-3.5 text-emerald-400" />
            <span>Voiceover</span>
          </div>
        </div>

        {/* Scrollable Tracks */}
        <div ref={scrollRef} className="flex-1 overflow-x-auto overflow-y-hidden relative">
          <div style={{ width: timelineWidth }} className="h-full relative flex flex-col">
            {/* Scrubbable Time Ruler */}
            <div
              onMouseDown={handleRulerPointerDown}
              className="h-7 border-b border-white/10 relative cursor-ew-resize bg-[#12151f]"
            >
              {rulerTicks.map((sec) => (
                <div
                  key={sec}
                  style={{ left: sec * effectivePx }}
                  className="absolute top-0 bottom-0 flex flex-col justify-between pointer-events-none"
                >
                  <span className="text-[10px] font-mono text-zinc-500 pl-1 pt-0.5">{sec}s</span>
                  <div className="w-px h-2 bg-zinc-700" />
                </div>
              ))}
            </div>

            {/* Track 1: Visual Story Scenes */}
            <div className="h-[78px] border-b border-white/5 relative flex items-center px-0 py-1.5">
              {project.scenes.map((scene, idx) => {
                const widthPx = Math.max(44, scene.duration * effectivePx - 3);
                const leftPx = offsets[idx] * effectivePx;
                const isSelected = scene.id === selectedSceneId;

                return (
                  <div
                    key={scene.id}
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIdx !== null && dragIdx !== idx) {
                        onReorderScene(dragIdx, idx);
                      }
                      setDragIdx(null);
                    }}
                    onClick={() =>
                      onSelectScene(scene.id, offsets[idx] + Math.min(scene.duration * 0.65, 2.4))
                    }
                    style={{
                      left: leftPx + 2,
                      width: widthPx,
                      borderColor: isSelected ? '#FBBF24' : 'rgba(255,255,255,0.12)',
                    }}
                    className={`absolute top-1.5 bottom-1.5 rounded-lg border transition-colors cursor-pointer group overflow-hidden flex flex-col justify-between p-1.5 ${
                      isSelected ? 'bg-[#222634] ring-1 ring-amber-400/50' : 'bg-[#171a24] hover:bg-[#1c202d]'
                    }`}
                  >
                    {/* Top accent strip */}
                    <div
                      className="absolute top-0 left-0 right-0 h-1"
                      style={{ backgroundColor: scene.accentColor }}
                    />

                    <div className="flex items-center justify-between gap-1 pt-0.5">
                      <div className="flex items-center gap-1 min-w-0">
                        <GripVertical className="w-3 h-3 text-zinc-600 shrink-0 cursor-grab" />
                        <span className="text-[9px] font-mono font-bold uppercase text-amber-300/90 truncate">
                          {scene.title || `Scene ${idx + 1}`}
                        </span>
                      </div>
                      <span className="text-[9px] font-mono text-zinc-400 shrink-0">
                        {scene.duration.toFixed(1)}s
                      </span>
                    </div>

                    <div className="text-[11px] font-semibold text-zinc-100 truncate pr-1">
                      {scene.headline}
                    </div>

                    <div className="flex items-center justify-between text-[9px] text-zinc-500">
                      <span className="truncate">{scene.layout}</span>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition bg-[#171a24]/95 rounded px-0.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateScene(scene.id);
                          }}
                          className="p-0.5 hover:text-amber-300"
                          title="Duplicate scene"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSplitScene(scene.id);
                          }}
                          className="p-0.5 hover:text-sky-300"
                          title="Split scene in half"
                        >
                          <Scissors className="w-3 h-3" />
                        </button>
                        {project.scenes.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteScene(scene.id);
                            }}
                            className="p-0.5 hover:text-red-400"
                            title="Delete scene"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Right edge resize handle */}
                    <div
                      onMouseDown={(e) => handleResizeStart(e, scene)}
                      className="absolute top-0 right-0 bottom-0 w-2 cursor-ew-resize hover:bg-amber-400/50 transition"
                      title="Drag to change scene duration"
                    />
                  </div>
                );
              })}
            </div>

            {/* Track 2: Kinetic Captions */}
            <div className="h-9 border-b border-white/5 relative">
              {project.scenes.map((scene, idx) => {
                const widthPx = Math.max(32, scene.duration * effectivePx - 3);
                const leftPx = offsets[idx] * effectivePx;
                return (
                  <div
                    key={scene.id}
                    onClick={() =>
                      onSelectScene(scene.id, offsets[idx] + Math.min(scene.duration * 0.65, 2.4))
                    }
                    style={{ left: leftPx + 2, width: widthPx }}
                    className={`absolute top-1 bottom-1 rounded-md px-2 flex items-center text-[10px] truncate cursor-pointer border ${
                      project.showCaptions
                        ? 'bg-sky-500/15 border-sky-400/30 text-sky-200'
                        : 'bg-zinc-800/40 border-white/5 text-zinc-600 line-through'
                    }`}
                    title={scene.narration}
                  >
                    {scene.narration || '(No narration)'}
                  </div>
                );
              })}
            </div>

            {/* Track 3: Voiceover Waveform */}
            <div className="flex-1 relative py-1.5">
              <div
                style={{ width: Math.max(120, getTotalDuration(project) * effectivePx) }}
                className={`h-full rounded-md border px-2 flex items-center gap-1 overflow-hidden relative ${
                  project.audio.voiceoverName
                    ? 'bg-emerald-500/10 border-emerald-400/25'
                    : 'bg-zinc-900/60 border-white/10'
                }`}
              >
                <span
                  className={`text-[10px] font-medium z-10 bg-[#0e1017]/80 px-1.5 py-0.5 rounded shrink-0 ${
                    project.audio.voiceoverName ? 'text-emerald-300' : 'text-zinc-500'
                  }`}
                >
                  {project.audio.voiceoverName
                    ? `Voice: ${project.audio.voiceoverName}`
                    : 'No voiceover yet — click Auto Voiceover'}
                </span>
                {/* Waveform bars */}
                {voicePeaks.length > 0 && (
                  <div className="flex items-center gap-[2px] h-full flex-1 opacity-65 overflow-hidden">
                    {voicePeaks.map((peak, i) => (
                      <div
                        key={i}
                        className="w-1 rounded-full bg-emerald-400 shrink-0"
                        style={{ height: `${Math.round(peak * 80)}%` }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Global Playhead Needle */}
            <div
              style={{ left: currentTime * effectivePx }}
              className="absolute top-0 bottom-0 w-0.5 bg-amber-400 pointer-events-none z-20"
            >
              <div className="w-3 h-3 -ml-[5px] -mt-0.5 bg-amber-400 rotate-45 rounded-[2px] shadow" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
