import React, { useRef, useState } from 'react';
import {
  AudioLines,
  Clock,
  Image as ImageIcon,
  LayoutTemplate,
  Loader2,
  Mic,
  Music,
  PenTool,
  Plus,
  Search,
  Square,
  Trash2,
  Type,
  Upload,
  Volume2,
  Wand2,
} from 'lucide-react';
import {
  AudioTrackConfig,
  CameraMotion,
  HighlightStyle,
  IllustrationId,
  OfflineVoiceInfo,
  Scene,
  SceneLayout,
  StoryProject,
  TransitionType,
  VoicePolish,
} from '../types/story';
import { ILLUSTRATION_LIST, matchIllustrationForText } from '../engine/illustrations';
import { THEMES } from '../engine/themes';
import { SketchThumb } from './SketchThumb';

interface InspectorPanelProps {
  project: StoryProject;
  scene: Scene | null;
  sceneIndex: number;
  activeTab: 'story' | 'visuals' | 'audio';
  onTabChange: (tab: 'story' | 'visuals' | 'audio') => void;
  offlineVoices: OfflineVoiceInfo[];
  generatingVoice: boolean;
  onGenerateOfflineVoiceover: (opts: {
    voiceName: string;
    rate: number;
    polish: VoicePolish;
    syncDurations: boolean;
  }) => Promise<void>;
  onUpdateScene: (patch: Partial<Scene>) => void;
  onUpdateAudio: (patch: Partial<AudioTrackConfig>) => void;
  onUploadFile: (file: File) => Promise<{ url: string; name: string; mimetype: string }>;
}

const LAYOUT_OPTIONS: { id: SceneLayout; label: string; hint: string }[] = [
  { id: 'hook-slam', label: 'Hook Slam', hint: 'Bold headline + visual' },
  { id: 'sketch-left', label: 'Sketch Left', hint: 'Classic whiteboard' },
  { id: 'sketch-right', label: 'Sketch Right', hint: 'Alternating flow' },
  { id: 'pillar-card', label: 'Pillar Card', hint: 'Numbered chapter' },
  { id: 'split-compare', label: 'Split VS', hint: 'Trap vs System' },
  { id: 'growth-chart', label: 'Growth Chart', hint: 'Animated curve' },
  { id: 'big-quote', label: 'Big Quote', hint: 'Impact takeaway' },
  { id: 'center-stage', label: 'Center Stage', hint: 'Hero sketch' },
];

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  project,
  scene,
  sceneIndex,
  activeTab: tab,
  onTabChange: setTab,
  offlineVoices,
  generatingVoice,
  onGenerateOfflineVoiceover,
  onUpdateScene,
  onUpdateAudio,
  onUploadFile,
}) => {
  const [searchIllus, setSearchIllus] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [uploading, setUploading] = useState<string | null>(null);
  const [syncDurations, setSyncDurations] = useState(true);
  const [recordingMic, setRecordingMic] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordTimerRef = useRef<number | null>(null);

  const selectedVoice = project.audio.offlineVoice || offlineVoices[0]?.name || '';
  const voiceRate = project.audio.offlineRate ?? 0;
  const voicePolish: VoicePolish = project.audio.offlinePolish || 'warm-youtube';

  const startMicRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: BlobPart[] = [];
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (recordTimerRef.current) clearInterval(recordTimerRef.current);
        setRecordingMic(false);
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        const file = new File([blob], `mic_voiceover_${Date.now()}.webm`, {
          type: blob.type,
        });
        setUploading('voiceover');
        try {
          const uploaded = await onUploadFile(file);
          onUpdateAudio({
            voiceoverUrl: uploaded.url,
            voiceoverName: uploaded.name,
            enableTtsPreview: false,
          });
        } finally {
          setUploading(null);
        }
      };
      recorderRef.current = mr;
      mr.start();
      setRecordSec(0);
      setRecordingMic(true);
      recordTimerRef.current = window.setInterval(() => setRecordSec((s) => s + 1), 1000);
    } catch {
      alert('Microphone permission was denied or no microphone was found.');
    }
  };

  const stopMicRecording = () => {
    try {
      recorderRef.current?.stop();
    } catch {}
  };

  const palette = THEMES[project.theme] || THEMES.whiteboard;

  const filteredIllustrations = ILLUSTRATION_LIST.filter((item) => {
    if (catFilter !== 'all' && item.category !== catFilter) return false;
    if (!searchIllus.trim()) return true;
    const q = searchIllus.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.includes(q))
    );
  });

  const handleSceneMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !scene) return;
    setUploading('media');
    try {
      const uploaded = await onUploadFile(file);
      const isVideo = file.type.startsWith('video/');
      onUpdateScene({
        media: {
          url: uploaded.url,
          name: uploaded.name,
          type: isVideo ? 'video' : 'image',
          fit: 'framed',
          opacity: 1,
        },
      });
    } finally {
      setUploading(null);
      e.target.value = '';
    }
  };

  const handleAudioUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'voiceover' | 'music'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(target);
    try {
      const uploaded = await onUploadFile(file);
      if (target === 'voiceover') {
        onUpdateAudio({ voiceoverUrl: uploaded.url, voiceoverName: uploaded.name });
      } else {
        onUpdateAudio({
          musicUrl: uploaded.url,
          musicName: uploaded.name,
          useProceduralMusic: false,
        });
      }
    } finally {
      setUploading(null);
      e.target.value = '';
    }
  };

  const autoFitDuration = () => {
    if (!scene) return;
    const words = scene.narration.trim().split(/\s+/).filter(Boolean).length;
    const sec = Number(Math.max(3.2, Math.min(12, words / 2.6 + 0.9)).toFixed(1));
    onUpdateScene({ duration: sec });
  };

  const autoPickSketch = () => {
    if (!scene) return;
    const matched = matchIllustrationForText(`${scene.headline} ${scene.narration}`, sceneIndex);
    onUpdateScene({ illustration: matched });
  };

  return (
    <aside className="w-80 lg:w-[356px] border-l border-white/10 bg-[#12141c] flex flex-col shrink-0 min-h-0">
      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-white/10 bg-[#0e1017] p-1 gap-1 shrink-0">
        {[
          { id: 'story' as const, label: 'Story & Text', icon: Type },
          { id: 'visuals' as const, label: 'Sketch & FX', icon: PenTool },
          { id: 'audio' as const, label: 'Voiceover', icon: AudioLines },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-zinc-800 text-amber-300 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {!scene && tab !== 'audio' ? (
          <div className="text-xs text-zinc-500 text-center py-12">
            Select a scene on the timeline to edit its story and animation.
          </div>
        ) : tab === 'story' && scene ? (
          <>
            {/* Scene header badge */}
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-[10px] font-semibold text-zinc-400 uppercase mb-1">
                  Chapter / Badge Label
                </label>
                <input
                  value={scene.title}
                  onChange={(e) => onUpdateScene({ title: e.target.value })}
                  className="w-full rounded-lg bg-[#0b0d13] border border-white/10 focus:border-amber-400/50 px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                  placeholder="THE HOOK, PILLAR 01..."
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-zinc-400 uppercase mb-1">
                  Step #
                </label>
                <input
                  value={scene.chapterNumber || ''}
                  onChange={(e) => onUpdateScene({ chapterNumber: e.target.value || undefined })}
                  className="w-full rounded-lg bg-[#0b0d13] border border-white/10 focus:border-amber-400/50 px-2.5 py-1.5 text-xs text-zinc-100 outline-none font-mono"
                  placeholder="01"
                />
              </div>
            </div>

            {/* Narration & Captions */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-semibold text-zinc-400 uppercase">
                  Voiceover Narration & Captions
                </label>
                <div className="flex items-center gap-2">
                  <button
                    disabled={generatingVoice}
                    onClick={() =>
                      onGenerateOfflineVoiceover({
                        voiceName: selectedVoice,
                        rate: voiceRate,
                        polish: voicePolish,
                        syncDurations: true,
                      })
                    }
                    className="flex items-center gap-1 text-[10px] text-emerald-400 hover:text-emerald-300 disabled:opacity-40 font-medium"
                    title="Re-synthesize offline voiceover for all scenes"
                  >
                    <Mic className="w-3 h-3" /> {generatingVoice ? 'Voicing...' : 'Voice story'}
                  </button>
                  <button
                    onClick={autoFitDuration}
                    className="flex items-center gap-1 text-[10px] text-amber-400 hover:text-amber-300 font-medium"
                    title="Estimate ideal scene duration from word count"
                  >
                    <Clock className="w-3 h-3" /> Auto-fit
                  </button>
                </div>
              </div>
              <textarea
                rows={3}
                value={scene.narration}
                onChange={(e) => onUpdateScene({ narration: e.target.value })}
                className="w-full rounded-lg bg-[#0b0d13] border border-white/10 focus:border-amber-400/50 p-2.5 text-xs text-zinc-100 outline-none resize-none leading-relaxed"
                placeholder="Spoken narration synced to kinetic captions..."
              />
            </div>

            {/* Kinetic Headline */}
            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase mb-1">
                On-Screen Kinetic Headline
              </label>
              <textarea
                rows={2}
                value={scene.headline}
                onChange={(e) => onUpdateScene({ headline: e.target.value })}
                className="w-full rounded-lg bg-[#0b0d13] border border-white/10 focus:border-amber-400/50 p-2.5 text-xs font-semibold text-white outline-none resize-none"
                placeholder="Punchy 4-8 word headline..."
              />
            </div>

            {/* Highlight keyword + style */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-zinc-400 uppercase mb-1">
                  Highlight Keyword
                </label>
                <input
                  value={scene.highlightWord}
                  onChange={(e) => onUpdateScene({ highlightWord: e.target.value })}
                  className="w-full rounded-lg bg-[#0b0d13] border border-white/10 focus:border-amber-400/50 px-2.5 py-1.5 text-xs text-amber-300 outline-none"
                  placeholder="Word to highlight..."
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-zinc-400 uppercase mb-1">
                  Emphasis Style
                </label>
                <select
                  value={scene.highlightStyle}
                  onChange={(e) =>
                    onUpdateScene({ highlightStyle: e.target.value as HighlightStyle })
                  }
                  className="w-full rounded-lg bg-[#0b0d13] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                >
                  <option value="marker">Highlighter Swipe</option>
                  <option value="underline">Hand Underline</option>
                  <option value="circle">Hand Circle</option>
                  <option value="pill">Solid Pill</option>
                </select>
              </div>
            </div>

            {/* Layout-specific structured editors */}
            {scene.layout === 'split-compare' ? (
              <div className="space-y-3 pt-1 border-t border-white/10">
                <div className="text-[10px] font-semibold text-amber-400 uppercase">
                  Split Comparison Columns
                </div>
                <div className="space-y-1.5">
                  <input
                    value={scene.compareLeft?.label || 'The Trap'}
                    onChange={(e) =>
                      onUpdateScene({
                        compareLeft: {
                          label: e.target.value,
                          points: scene.compareLeft?.points || ['Point 1', 'Point 2'],
                        },
                      })
                    }
                    className="w-full rounded-lg bg-[#0b0d13] border border-red-400/30 px-2.5 py-1.5 text-xs text-red-300 font-semibold outline-none"
                    placeholder="Left column title"
                  />
                  <textarea
                    rows={3}
                    value={(scene.compareLeft?.points || []).join('\n')}
                    onChange={(e) =>
                      onUpdateScene({
                        compareLeft: {
                          label: scene.compareLeft?.label || 'The Trap',
                          points: e.target.value.split('\n'),
                        },
                      })
                    }
                    className="w-full rounded-lg bg-[#0b0d13] border border-white/10 p-2 text-xs text-zinc-200 outline-none"
                    placeholder="One bullet per line..."
                  />
                </div>
                <div className="space-y-1.5">
                  <input
                    value={scene.compareRight?.label || 'The System'}
                    onChange={(e) =>
                      onUpdateScene({
                        compareRight: {
                          label: e.target.value,
                          points: scene.compareRight?.points || ['Point 1', 'Point 2'],
                        },
                      })
                    }
                    className="w-full rounded-lg bg-[#0b0d13] border border-emerald-400/30 px-2.5 py-1.5 text-xs text-emerald-300 font-semibold outline-none"
                    placeholder="Right column title"
                  />
                  <textarea
                    rows={3}
                    value={(scene.compareRight?.points || []).join('\n')}
                    onChange={(e) =>
                      onUpdateScene({
                        compareRight: {
                          label: scene.compareRight?.label || 'The System',
                          points: e.target.value.split('\n'),
                        },
                      })
                    }
                    className="w-full rounded-lg bg-[#0b0d13] border border-white/10 p-2 text-xs text-zinc-200 outline-none"
                    placeholder="One bullet per line..."
                  />
                </div>
              </div>
            ) : scene.layout === 'growth-chart' ? (
              <div className="space-y-2 pt-1 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-amber-400 uppercase">
                    Growth Chart Data Points
                  </span>
                  <button
                    onClick={() =>
                      onUpdateScene({
                        chartPoints: [
                          ...(scene.chartPoints || [
                            { label: 'Day 1', value: 10 },
                            { label: 'Day 90', value: 45 },
                            { label: 'Year 1', value: 100 },
                          ]),
                          { label: 'Next', value: 100 },
                        ],
                      })
                    }
                    className="text-[10px] text-amber-400 hover:underline flex items-center gap-0.5"
                  >
                    <Plus className="w-3 h-3" /> Add Point
                  </button>
                </div>
                {(
                  scene.chartPoints || [
                    { label: 'Day 1', value: 12 },
                    { label: 'Day 30', value: 24 },
                    { label: 'Day 90', value: 48 },
                    { label: 'Year 1', value: 100 },
                  ]
                ).map((pt, idx, arr) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      value={pt.label}
                      onChange={(e) => {
                        const next = [...arr];
                        next[idx] = { ...pt, label: e.target.value };
                        onUpdateScene({ chartPoints: next });
                      }}
                      className="flex-1 rounded-md bg-[#0b0d13] border border-white/10 px-2 py-1 text-xs text-zinc-200"
                    />
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={pt.value}
                      onChange={(e) => {
                        const next = [...arr];
                        next[idx] = { ...pt, value: Math.max(1, Math.min(100, Number(e.target.value))) };
                        onUpdateScene({ chartPoints: next });
                      }}
                      className="w-16 rounded-md bg-[#0b0d13] border border-white/10 px-2 py-1 text-xs text-amber-300 font-mono"
                    />
                    {arr.length > 2 && (
                      <button
                        onClick={() =>
                          onUpdateScene({ chartPoints: arr.filter((_, i) => i !== idx) })
                        }
                        className="p-1 text-zinc-500 hover:text-red-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-semibold text-zinc-400 uppercase">
                    Supporting Bullet Points / Quote Note
                  </label>
                  <button
                    onClick={() =>
                      onUpdateScene({ subpoints: [...scene.subpoints, 'New key takeaway'] })
                    }
                    className="flex items-center gap-0.5 text-[10px] text-amber-400 hover:text-amber-300 font-medium"
                  >
                    <Plus className="w-3 h-3" /> Add bullet
                  </button>
                </div>
                <div className="space-y-1.5">
                  {scene.subpoints.map((pt, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        value={pt}
                        onChange={(e) => {
                          const next = [...scene.subpoints];
                          next[idx] = e.target.value;
                          onUpdateScene({ subpoints: next });
                        }}
                        className="flex-1 rounded-lg bg-[#0b0d13] border border-white/10 focus:border-amber-400/50 px-2.5 py-1.5 text-xs text-zinc-200 outline-none"
                      />
                      <button
                        onClick={() =>
                          onUpdateScene({
                            subpoints: scene.subpoints.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1 text-zinc-500 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {scene.subpoints.length === 0 && (
                    <div className="text-[11px] text-zinc-500 italic">
                      No bullets (clean minimalist focus)
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        ) : tab === 'visuals' && scene ? (
          <>
            {/* Layout selector */}
            <div>
              <label className="flex items-center gap-1.5 text-[10px] font-semibold text-zinc-400 uppercase mb-1.5">
                <LayoutTemplate className="w-3 h-3 text-amber-400" /> Scene Layout
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {LAYOUT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => onUpdateScene({ layout: opt.id })}
                    className={`p-2 rounded-lg border text-left transition ${
                      scene.layout === opt.id
                        ? 'bg-amber-400/15 border-amber-400/50 text-amber-200'
                        : 'bg-[#0b0d13] border-white/10 text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[10px] text-zinc-500">{opt.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Hand-drawn Illustration Gallery */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[10px] font-semibold text-zinc-400 uppercase">
                  Hand-Drawn Sketch ({ILLUSTRATION_LIST.length - 1})
                </label>
                <button
                  onClick={autoPickSketch}
                  className="flex items-center gap-1 text-[10px] text-amber-400 hover:text-amber-300 font-medium"
                >
                  <Wand2 className="w-3 h-3" /> Auto-match
                </button>
              </div>
              <div className="relative mb-2">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2" />
                <input
                  value={searchIllus}
                  onChange={(e) => setSearchIllus(e.target.value)}
                  placeholder="Search 210+ sketches (money, brain, trap, focus...)"
                  className="w-full rounded-lg bg-[#0b0d13] border border-white/10 pl-8 pr-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-amber-400/50"
                />
              </div>
              <div className="flex items-center gap-1 overflow-x-auto pb-1.5 mb-1.5">
                {['all', 'character', 'money', 'mindset', 'growth', 'focus', 'health', 'story', 'tech'].map(
                  (cat) => (
                    <button
                      key={cat}
                      onClick={() => setCatFilter(cat)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize shrink-0 transition ${
                        catFilter === cat
                          ? 'bg-amber-400 text-zinc-950'
                          : 'bg-[#0b0d13] border border-white/10 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>
              <div className="grid grid-cols-4 gap-1.5 max-h-56 overflow-y-auto pr-1">
                {filteredIllustrations.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => onUpdateScene({ illustration: item.id as IllustrationId })}
                    className={`flex flex-col items-center p-1 rounded-lg border transition ${
                      scene.illustration === item.id
                        ? 'bg-amber-400/15 border-amber-400'
                        : 'bg-[#0b0d13] border-white/10 hover:border-white/25'
                    }`}
                    title={item.name}
                  >
                    <SketchThumb
                      illustration={item.id}
                      theme={project.theme}
                      accentColor={scene.accentColor}
                      size={48}
                    />
                    <span className="text-[9px] text-zinc-400 truncate w-full text-center mt-1">
                      {item.name.split(' ')[0]}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Accent color swatches */}
            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase mb-1.5">
                Highlight & Marker Accent
              </label>
              <div className="flex items-center gap-2">
                {palette.accentSwatches.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => onUpdateScene({ accentColor: hex })}
                    className={`w-6 h-6 rounded-full transition transform ${
                      scene.accentColor.toLowerCase() === hex.toLowerCase()
                        ? 'ring-2 ring-white scale-110'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="color"
                  value={scene.accentColor}
                  onChange={(e) => onUpdateScene({ accentColor: e.target.value })}
                  className="w-6 h-6 rounded-md bg-transparent cursor-pointer border-0"
                  title="Custom accent color"
                />
              </div>
            </div>

            {/* Motion, Transition & Timing */}
            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
              <div>
                <label className="block text-[10px] font-semibold text-zinc-400 uppercase mb-1">
                  Camera Motion
                </label>
                <select
                  value={scene.camera}
                  onChange={(e) => onUpdateScene({ camera: e.target.value as CameraMotion })}
                  className="w-full rounded-lg bg-[#0b0d13] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
                >
                  <option value="zoom-in">Slow Zoom In</option>
                  <option value="zoom-out">Slow Zoom Out</option>
                  <option value="pan-right">Pan Right</option>
                  <option value="pan-left">Pan Left</option>
                  <option value="float">Gentle Float</option>
                  <option value="none">Static</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-zinc-400 uppercase mb-1">
                  Entry Transition
                </label>
                <select
                  value={scene.transition}
                  onChange={(e) => onUpdateScene({ transition: e.target.value as TransitionType })}
                  className="w-full rounded-lg bg-[#0b0d13] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-200"
                >
                  <option value="wipe-right">Whiteboard Wipe</option>
                  <option value="slide-left">Slide Left</option>
                  <option value="fade">Crossfade</option>
                  <option value="zoom-in">Zoom Through</option>
                  <option value="none">Hard Cut</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Scene Duration</span>
                  <span className="font-mono text-amber-400">{scene.duration.toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min={1.5}
                  max={14}
                  step={0.1}
                  value={scene.duration}
                  onChange={(e) => onUpdateScene({ duration: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Sketch Draw Window</span>
                  <span className="font-mono text-amber-400">
                    {Math.round(scene.sketchDuration * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={0.95}
                  step={0.05}
                  value={scene.sketchDuration}
                  onChange={(e) => onUpdateScene({ sketchDuration: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>

              <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer py-1">
                <span>Animated Drawing Marker Pen</span>
                <input
                  type="checkbox"
                  checked={scene.showPen}
                  onChange={(e) => onUpdateScene({ showPen: e.target.checked })}
                  className="accent-amber-400"
                />
              </label>
            </div>

            {/* Custom Image / Video Clip Overlay */}
            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[10px] font-semibold text-zinc-400 uppercase">
                  <ImageIcon className="w-3 h-3 text-amber-400" /> Custom Photo / Video Clip
                </span>
                {scene.media && (
                  <button
                    onClick={() => onUpdateScene({ media: undefined })}
                    className="text-[10px] text-red-400 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
              {scene.media ? (
                <div className="p-2.5 rounded-lg bg-[#0b0d13] border border-white/10 space-y-2">
                  <div className="text-xs text-zinc-200 truncate font-medium">{scene.media.name}</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() =>
                        onUpdateScene({ media: { ...scene.media!, fit: 'framed' } })
                      }
                      className={`py-1 rounded text-[11px] font-medium ${
                        scene.media.fit === 'framed'
                          ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                          : 'bg-zinc-900 text-zinc-400'
                      }`}
                    >
                      In Sketch Frame
                    </button>
                    <button
                      onClick={() =>
                        onUpdateScene({ media: { ...scene.media!, fit: 'background' } })
                      }
                      className={`py-1 rounded text-[11px] font-medium ${
                        scene.media.fit === 'background'
                          ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                          : 'bg-zinc-900 text-zinc-400'
                      }`}
                    >
                      Full Backdrop
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-dashed border-white/20 hover:border-amber-400/50 bg-[#0b0d13] text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer transition">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading === 'media' ? 'Uploading...' : 'Upload Image or Video Clip'}</span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleSceneMediaUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </>
        ) : (
          /* Audio & Voiceover Tab */
          <div className="space-y-4">
            {/* Built-in Offline Voiceover Generator (No API Required!) */}
            <div className="p-3.5 rounded-xl bg-gradient-to-b from-emerald-500/10 to-[#0b0d13] border border-emerald-400/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <Volume2 className="w-3.5 h-3.5" /> Offline Voiceover (No API)
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-400/15 text-emerald-300">
                  100% LOCAL
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Generates a real studio-polished narrator track for all {project.scenes.length} scenes using built-in Windows voices + FFmpeg EQ—included in Play & MP4 export.
              </p>

              <div className="space-y-2">
                <div>
                  <label className="block text-[10px] font-semibold text-zinc-400 uppercase mb-1">
                    Local Narrator Voice
                  </label>
                  <select
                    value={selectedVoice}
                    onChange={(e) => onUpdateAudio({ offlineVoice: e.target.value })}
                    className="w-full rounded-lg bg-[#161a24] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                  >
                    {offlineVoices.length > 0 ? (
                      offlineVoices.map((v) => (
                        <option key={v.name} value={v.name}>
                          {v.name.replace(/\s*Desktop$/i, '')} ({v.gender}, {v.culture})
                        </option>
                      ))
                    ) : (
                      <option value="">Default System Voice</option>
                    )}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-zinc-400 uppercase mb-1">
                      Studio Polish
                    </label>
                    <select
                      value={voicePolish}
                      onChange={(e) =>
                        onUpdateAudio({ offlinePolish: e.target.value as VoicePolish })
                      }
                      className="w-full rounded-lg bg-[#161a24] border border-white/10 px-2 py-1.5 text-xs text-zinc-100 outline-none"
                    >
                      <option value="warm-youtube">Warm YouTube</option>
                      <option value="deep-storyteller">Deep Storyteller</option>
                      <option value="crisp-studio">Crisp Podcast</option>
                      <option value="raw">Raw Normalized</option>
                    </select>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-semibold text-zinc-400 uppercase mb-1">
                      <span>Speed</span>
                      <span className="font-mono text-emerald-300">
                        {voiceRate > 0 ? `+${voiceRate}` : voiceRate}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-3}
                      max={3}
                      step={1}
                      value={voiceRate}
                      onChange={(e) => onUpdateAudio({ offlineRate: Number(e.target.value) })}
                      className="w-full accent-emerald-400 mt-1"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-[11px] text-zinc-300 cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    checked={syncDurations}
                    onChange={(e) => setSyncDurations(e.target.checked)}
                    className="accent-emerald-400"
                  />
                  <span>Auto-sync scene durations to spoken narration</span>
                </label>

                <button
                  disabled={generatingVoice}
                  onClick={() =>
                    onGenerateOfflineVoiceover({
                      voiceName: selectedVoice,
                      rate: voiceRate,
                      polish: voicePolish,
                      syncDurations,
                    })
                  }
                  className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-zinc-950 text-xs font-bold shadow-md shadow-emerald-500/20 transition"
                >
                  {generatingVoice ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {generatingVoice
                      ? 'Synthesizing All Scenes...'
                      : 'Generate Offline Voiceover'}
                  </span>
                </button>
              </div>
            </div>

            {/* Active Voiceover Track + Mic Record + Upload */}
            <div className="p-3 rounded-xl bg-[#0b0d13] border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <Mic className="w-3.5 h-3.5 text-amber-400" /> Voiceover Track / Mic
                </span>
                {project.audio.voiceoverUrl && (
                  <button
                    onClick={() =>
                      onUpdateAudio({ voiceoverUrl: undefined, voiceoverName: undefined })
                    }
                    className="text-[10px] text-red-400 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>

              {project.audio.voiceoverName && (
                <div className="text-xs text-emerald-300 bg-emerald-400/10 border border-emerald-400/30 rounded-lg px-2.5 py-1.5 truncate">
                  Active: {project.audio.voiceoverName}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                {recordingMic ? (
                  <button
                    onClick={stopMicRecording}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-400/50 text-red-300 text-xs font-bold animate-pulse transition"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>Stop ({recordSec}s)</span>
                  </button>
                ) : (
                  <button
                    onClick={startMicRecording}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#161a24] hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-semibold transition"
                  >
                    <Mic className="w-3.5 h-3.5 text-red-400" />
                    <span>Record Mic</span>
                  </button>
                )}

                <label className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border border-dashed border-white/20 hover:border-amber-400/50 text-xs text-zinc-300 hover:text-white cursor-pointer transition">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading === 'voiceover' ? 'Uploading...' : 'Upload Audio'}</span>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => handleAudioUpload(e, 'voiceover')}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                  <span>Voice Volume</span>
                  <span className="font-mono text-amber-400">
                    {Math.round(project.audio.voiceoverVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={project.audio.voiceoverVolume}
                  onChange={(e) => onUpdateAudio({ voiceoverVolume: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>

              <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer pt-1 border-t border-white/10">
                <span>Live Browser TTS Preview (fallback)</span>
                <input
                  type="checkbox"
                  checked={project.audio.enableTtsPreview}
                  onChange={(e) => onUpdateAudio({ enableTtsPreview: e.target.checked })}
                  className="accent-amber-400"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
