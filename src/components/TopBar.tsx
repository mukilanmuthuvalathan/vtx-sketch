import React, { useState } from 'react';
import {
  Download,
  FolderOpen,
  Mic,
  Monitor,
  Palette,
  PenTool,
  Redo2,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  Undo2,
  Check,
  Loader2,
} from 'lucide-react';
import { AspectRatio, StoryProject, ThemeId } from '../types/story';
import { THEME_LIST } from '../engine/themes';

export interface SavedProjectSummary {
  id: string;
  name: string;
  updatedAt: number;
  sceneCount: number;
}

interface TopBarProps {
  project: StoryProject;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onRename: (name: string) => void;
  onThemeChange: (theme: ThemeId) => void;
  onAspectChange: (ratio: AspectRatio) => void;
  onOpenPrompt: () => void;
  onQuickVoiceover: () => void;
  generatingVoice: boolean;
  onOpenExport: () => void;
  onSaveProject: () => Promise<void>;
  savedProjects: SavedProjectSummary[];
  onLoadProject: (id: string) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  ffmpegReady: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  project,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onRename,
  onThemeChange,
  onAspectChange,
  onOpenPrompt,
  onQuickVoiceover,
  generatingVoice,
  onOpenExport,
  onSaveProject,
  savedProjects,
  onLoadProject,
  onDeleteProject,
  ffmpegReady,
}) => {
  const [showThemes, setShowThemes] = useState(false);
  const [showProjects, setShowProjects] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  const handleSave = async () => {
    setSaveState('saving');
    try {
      await onSaveProject();
      setSaveState('saved');
      setTimeout(() => setSaveState('idle'), 1800);
    } catch {
      setSaveState('idle');
    }
  };

  return (
    <header className="h-14 border-b border-white/10 bg-[#11131a] px-3.5 flex items-center justify-between gap-3 shrink-0 z-30">
      {/* Left: Brand & Editable Title */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2.5 shrink-0">
          <img
            src="/logo.svg"
            alt="VTX Sketch Logo"
            className="w-9 h-9 rounded-xl shadow-lg shadow-amber-500/20 ring-1 ring-amber-400/30"
          />
          <div className="hidden sm:block leading-tight">
            <div className="text-sm font-extrabold tracking-tight text-white flex items-center gap-1">
              <span>VTX</span>
              <span className="text-amber-400">Sketch</span>
            </div>
            <div className="text-[10px] text-zinc-400 font-medium tracking-wide uppercase">
              Story Video Studio
            </div>
          </div>
        </div>

        <div className="h-5 w-px bg-white/10 hidden sm:block" />

        <input
          value={project.name}
          onChange={(e) => onRename(e.target.value)}
          className="bg-transparent hover:bg-white/5 focus:bg-white/10 border border-transparent focus:border-amber-400/50 rounded-md px-2.5 py-1 text-sm font-semibold text-zinc-100 outline-none w-44 md:w-64 truncate transition"
          placeholder="Untitled Story..."
          title="Click to rename project"
        />
      </div>

      {/* Center: Primary Creative Controls */}
      <div className="flex items-center gap-2">
        <button
          onClick={onOpenPrompt}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-300 text-xs font-semibold transition"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Story Prompt</span>
        </button>

        <button
          onClick={onQuickVoiceover}
          disabled={generatingVoice}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-300 text-xs font-semibold disabled:opacity-50 transition"
          title="Generate 100% offline voiceover for all scenes (no API key needed)"
        >
          {generatingVoice ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Mic className="w-3.5 h-3.5" />
          )}
          <span className="hidden md:inline">
            {generatingVoice
              ? 'Generating Voice...'
              : project.audio.voiceoverUrl
              ? 'Regen Voiceover'
              : 'Auto Voiceover'}
          </span>
        </button>

        {/* Aspect Ratio */}
        <div className="flex items-center bg-zinc-900 border border-white/10 rounded-lg p-0.5">
          <button
            onClick={() => onAspectChange('16:9')}
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition ${
              project.aspectRatio === '16:9'
                ? 'bg-zinc-700 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            title="YouTube Widescreen 16:9"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span className="hidden md:inline">16:9</span>
          </button>
          <button
            onClick={() => onAspectChange('9:16')}
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition ${
              project.aspectRatio === '9:16'
                ? 'bg-zinc-700 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            title="Shorts / Reels Vertical 9:16"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden md:inline">9:16</span>
          </button>
        </div>

        {/* Visual Theme Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowThemes((v) => !v);
              setShowProjects(false);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-medium text-zinc-200 transition"
          >
            <Palette className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden lg:inline">
              {THEME_LIST.find((t) => t.id === project.theme)?.name || 'Theme'}
            </span>
          </button>
          {showThemes && (
            <div className="absolute right-0 mt-2 w-72 rounded-xl bg-[#181b24] border border-white/15 shadow-2xl p-2 z-50">
              <div className="text-[11px] font-semibold text-zinc-400 px-2 py-1 uppercase tracking-wider">
                Canvas Aesthetic
              </div>
              {THEME_LIST.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    onThemeChange(t.id);
                    setShowThemes(false);
                  }}
                  className={`w-full flex items-center gap-3 p-2 rounded-lg text-left transition ${
                    project.theme === t.id
                      ? 'bg-amber-400/15 border border-amber-400/40'
                      : 'hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div
                    className="w-9 h-9 rounded-lg border border-black/20 shrink-0 flex items-center justify-center"
                    style={{ backgroundColor: t.bg }}
                  >
                    <div
                      className="w-4 h-1.5 rounded-full"
                      style={{ backgroundColor: t.defaultAccent }}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-100">{t.name}</div>
                    <div className="text-[11px] text-zinc-400 truncate">{t.subtitle}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Undo/Redo, Save/Load, Export */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition"
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition"
          title="Redo (Ctrl+Y)"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        <div className="h-5 w-px bg-white/10 mx-1" />

        <div className="relative">
          <button
            onClick={() => {
              setShowProjects((v) => !v);
              setShowThemes(false);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-medium text-zinc-300 transition"
            title="Saved Projects"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Projects</span>
          </button>
          {showProjects && (
            <div className="absolute right-0 mt-2 w-72 rounded-xl bg-[#181b24] border border-white/15 shadow-2xl p-2 z-50">
              <div className="text-[11px] font-semibold text-zinc-400 px-2 py-1 uppercase tracking-wider">
                Saved Stories ({savedProjects.length})
              </div>
              {savedProjects.length === 0 ? (
                <div className="text-xs text-zinc-500 p-3 text-center">
                  No saved projects yet. Click Save to store your story.
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto space-y-1">
                  {savedProjects.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-white/5 group"
                    >
                      <button
                        onClick={() => {
                          onLoadProject(p.id);
                          setShowProjects(false);
                        }}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="text-xs font-semibold text-zinc-200 truncate">{p.name}</div>
                        <div className="text-[10px] text-zinc-500">
                          {p.sceneCount} scenes • {new Date(p.updatedAt).toLocaleTimeString()}
                        </div>
                      </button>
                      <button
                        onClick={() => onDeleteProject(p.id)}
                        className="p-1 text-zinc-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition"
                        title="Delete saved project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <button
          onClick={handleSave}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-medium text-zinc-200 transition"
          title="Save project to disk"
        >
          {saveState === 'saved' ? (
            <Check className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span className="hidden lg:inline">{saveState === 'saved' ? 'Saved' : 'Save'}</span>
        </button>

        <button
          onClick={onOpenExport}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-bold shadow-lg shadow-amber-500/20 transition"
        >
          <Download className="w-3.5 h-3.5" strokeWidth={2.5} />
          <span>Export {ffmpegReady ? 'MP4' : 'Video'}</span>
        </button>
      </div>
    </header>
  );
};
