import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Cpu,
  Key,
  Loader2,
  Mic,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { AISettings, AspectRatio, OfflineVoiceInfo, ThemeId, VoicePolish } from '../types/story';
import { STARTER_TEMPLATES, StoryTemplate } from '../engine/storyDirector';
import { THEME_LIST } from '../engine/themes';

interface PromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPrompt: string;
  currentTheme: ThemeId;
  currentAspect: AspectRatio;
  offlineVoices: OfflineVoiceInfo[];
  defaultVoice?: string;
  defaultPolish?: VoicePolish;
  aiSettings: AISettings;
  onSaveAISettings: (settings: AISettings) => void;
  onGenerate: (params: {
    prompt: string;
    theme: ThemeId;
    aspectRatio: AspectRatio;
    pacing: 'snappy' | 'balanced' | 'calm';
    sceneCount: number;
    autoVoiceover: boolean;
    voiceName: string;
    voicePolish: VoicePolish;
  }) => Promise<void>;
  onLoadTemplate: (
    template: StoryTemplate,
    aspect: AspectRatio,
    voiceOpts?: { autoVoiceover: boolean; voiceName: string; voicePolish: VoicePolish }
  ) => Promise<void>;
}

export const PromptModal: React.FC<PromptModalProps> = ({
  isOpen,
  onClose,
  currentPrompt,
  currentTheme,
  currentAspect,
  offlineVoices,
  defaultVoice,
  defaultPolish,
  aiSettings,
  onSaveAISettings,
  onGenerate,
  onLoadTemplate,
}) => {
  const [prompt, setPrompt] = useState(currentPrompt);
  const [theme, setTheme] = useState<ThemeId>(currentTheme);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(currentAspect);
  const [pacing, setPacing] = useState<'snappy' | 'balanced' | 'calm'>('balanced');
  const [sceneCount, setSceneCount] = useState(80);
  const [autoVoiceover, setAutoVoiceover] = useState(true);
  const [voiceName, setVoiceName] = useState(defaultVoice || offlineVoices[0]?.name || '');
  const [voicePolish, setVoicePolish] = useState<VoicePolish>(defaultPolish || 'warm-youtube');
  const [showAI, setShowAI] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const activeVoice = voiceName || offlineVoices[0]?.name || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      await onGenerate({
        prompt: prompt.trim(),
        theme,
        aspectRatio,
        pacing,
        sceneCount,
        autoVoiceover,
        voiceName: activeVoice,
        voicePolish,
      });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#141720] border border-white/15 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Story Prompt to Video Director</h2>
              <p className="text-xs text-zinc-400">
                Enter a topic prompt OR paste your full narration script — auto-storyboarded in Almost Everything style
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Prompt textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                Story Prompt or Full Script
              </label>
              <span className="text-[11px] text-zinc-500">
                Tip: Paste multi-sentence scripts for exact scene-by-scene splitting
              </span>
            </div>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              placeholder="e.g. Why 90% of people fail to stay consistent — and the 3 psychology tricks that rewire habits forever..."
              className="w-full rounded-xl bg-[#0d0f15] border border-white/15 focus:border-amber-400/60 p-3.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none resize-none transition"
            />
          </div>

          {/* Options grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1.5">
                Visual Aesthetic
              </label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as ThemeId)}
                className="w-full rounded-lg bg-[#0d0f15] border border-white/15 px-3 py-2 text-xs text-zinc-100 outline-none focus:border-amber-400/60"
              >
                {THEME_LIST.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 uppercase mb-1.5">
                Pacing & Format
              </label>
              <div className="flex gap-1.5">
                <select
                  value={pacing}
                  onChange={(e) => setPacing(e.target.value as 'snappy' | 'balanced' | 'calm')}
                  className="flex-1 rounded-lg bg-[#0d0f15] border border-white/15 px-2.5 py-2 text-xs text-zinc-100 outline-none"
                >
                  <option value="snappy">Snappy</option>
                  <option value="balanced">Balanced</option>
                  <option value="calm">Calm</option>
                </select>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                  className="w-20 rounded-lg bg-[#0d0f15] border border-white/15 px-2 py-2 text-xs text-zinc-100 outline-none"
                >
                  <option value="16:9">16:9</option>
                  <option value="9:16">9:16</option>
                </select>
              </div>
            </div>

            <div className="sm:col-span-3 rounded-xl bg-[#0d0f15] border border-white/10 p-3 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="text-[11px] font-semibold text-zinc-300 uppercase">
                  Number of Visual Scenes:{' '}
                  <span className="text-amber-400 font-mono text-xs">{sceneCount} visuals</span>
                  <span className="text-zinc-500 font-normal ml-2">
                    (~{Math.max(0.5, Number(((sceneCount * (sceneCount >= 75 ? 3.4 : 4.6)) / 60).toFixed(1)))} min video)
                  </span>
                </label>
                <div className="flex items-center gap-1">
                  {[
                    { n: 8, lbl: '8 Short' },
                    { n: 40, lbl: '40' },
                    { n: 80, lbl: '80' },
                    { n: 120, lbl: '120' },
                    { n: 200, lbl: '200 Max' },
                  ].map((p) => (
                    <button
                      key={p.n}
                      type="button"
                      onClick={() => setSceneCount(p.n)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition ${
                        sceneCount === p.n
                          ? 'bg-amber-400 text-zinc-950'
                          : 'bg-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {p.lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={4}
                  max={200}
                  value={sceneCount}
                  onChange={(e) => setSceneCount(Number(e.target.value))}
                  className="flex-1 accent-amber-400"
                />
                <input
                  type="number"
                  min={4}
                  max={200}
                  value={sceneCount}
                  onChange={(e) =>
                    setSceneCount(Math.max(4, Math.min(200, Number(e.target.value) || 4)))
                  }
                  className="w-16 rounded-lg bg-[#161a24] border border-white/15 px-2 py-1 text-xs font-mono text-amber-300 text-center outline-none"
                />
              </div>
            </div>
          </div>

          {/* Offline Voiceover for Prompt (No API) */}
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/5 p-3.5 space-y-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-2">
                <Mic className="w-4 h-4 text-emerald-400" />
                <div>
                  <div className="text-xs font-bold text-emerald-200">
                    Auto-Generate Offline Voiceover for This Prompt (No API)
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Narrates every generated scene locally & syncs timeline timing automatically
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={autoVoiceover}
                onChange={(e) => setAutoVoiceover(e.target.checked)}
                className="accent-emerald-400 w-4 h-4"
              />
            </label>

            {autoVoiceover && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div>
                  <label className="block text-[10px] font-semibold text-zinc-400 uppercase mb-1">
                    Local Narrator Voice
                  </label>
                  <select
                    value={activeVoice}
                    onChange={(e) => setVoiceName(e.target.value)}
                    className="w-full rounded-lg bg-[#0d0f15] border border-white/15 px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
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
                <div>
                  <label className="block text-[10px] font-semibold text-zinc-400 uppercase mb-1">
                    Voice Mastering Style
                  </label>
                  <select
                    value={voicePolish}
                    onChange={(e) => setVoicePolish(e.target.value as VoicePolish)}
                    className="w-full rounded-lg bg-[#0d0f15] border border-white/15 px-2.5 py-1.5 text-xs text-zinc-100 outline-none"
                  >
                    <option value="warm-youtube">Warm YouTube Narrator</option>
                    <option value="deep-storyteller">Deep Storyteller</option>
                    <option value="crisp-studio">Crisp Podcast</option>
                    <option value="raw">Raw Normalized</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Optional AI Director Config */}
          <div className="rounded-xl border border-white/10 bg-[#0e1118] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAI((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium text-zinc-300 hover:bg-white/5 transition"
            >
              <div className="flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  Director Engine:{' '}
                  <strong className="text-white">
                    {aiSettings.provider === 'offline' || !aiSettings.apiKey
                      ? 'Built-in Smart Story Director (Free, Instant)'
                      : `${aiSettings.provider.toUpperCase()} AI (${aiSettings.model})`}
                  </strong>
                </span>
              </div>
              {showAI ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showAI && (
              <div className="p-4 pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Provider</label>
                  <select
                    value={aiSettings.provider}
                    onChange={(e) => {
                      const prov = e.target.value as AISettings['provider'];
                      onSaveAISettings({
                        ...aiSettings,
                        provider: prov,
                        model: prov === 'gemini' ? 'gemini-2.0-flash' : prov === 'openai' ? 'gpt-4o-mini' : '',
                      });
                    }}
                    className="w-full rounded-lg bg-[#161a24] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-100"
                  >
                    <option value="offline">Built-in Offline Director</option>
                    <option value="gemini">Google Gemini API</option>
                    <option value="openai">OpenAI / Compatible API</option>
                  </select>
                </div>

                {aiSettings.provider !== 'offline' && (
                  <>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Model</label>
                      <input
                        value={aiSettings.model}
                        onChange={(e) => onSaveAISettings({ ...aiSettings, model: e.target.value })}
                        placeholder={aiSettings.provider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini'}
                        className="w-full rounded-lg bg-[#161a24] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-1 text-[11px] text-zinc-400 mb-1">
                        <Key className="w-3 h-3" /> API Key (saved locally)
                      </label>
                      <input
                        type="password"
                        value={aiSettings.apiKey}
                        onChange={(e) => onSaveAISettings({ ...aiSettings, apiKey: e.target.value })}
                        placeholder="Paste API key..."
                        className="w-full rounded-lg bg-[#161a24] border border-white/10 px-2.5 py-1.5 text-xs text-zinc-100"
                      />
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-zinc-400 hover:text-white transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-zinc-950 text-xs font-bold shadow-lg shadow-amber-500/20 transition"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              <span>
                {loading
                  ? autoVoiceover
                    ? 'Directing Scenes & Voiceover...'
                    : 'Directing Scenes...'
                  : autoVoiceover
                  ? 'Generate Video + Voiceover'
                  : 'Generate Animated Storyboard'}
              </span>
            </button>
          </div>
        </form>

        {/* Curated Almost Everything Templates */}
        <div className="px-6 pb-6 pt-3 border-t border-white/10">
          <div className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2.5">
            Or Start From Curated Almost Everything–Style Templates
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {STARTER_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={async () => {
                  setLoading(true);
                  try {
                    await onLoadTemplate(tpl, aspectRatio, {
                      autoVoiceover,
                      voiceName: activeVoice,
                      voicePolish,
                    });
                    onClose();
                  } finally {
                    setLoading(false);
                  }
                }}
                className="text-left p-3 rounded-xl bg-[#0e1118] hover:bg-[#191d29] border border-white/10 hover:border-amber-400/40 transition group"
              >
                <div className="flex items-center justify-between text-[10px] text-amber-400/90 font-semibold uppercase mb-1">
                  <span>{tpl.category}</span>
                  <span className="text-zinc-500">{tpl.durationHint}</span>
                </div>
                <div className="text-xs font-bold text-zinc-100 group-hover:text-amber-200 transition line-clamp-2">
                  {tpl.title}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
