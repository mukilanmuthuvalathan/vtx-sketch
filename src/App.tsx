import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Send, Sparkles } from 'lucide-react';
import {
  AISettings,
  AspectRatio,
  AudioTrackConfig,
  OfflineVoiceInfo,
  Scene,
  StoryProject,
  ThemeId,
  VoicePolish,
} from './types/story';
import { getTotalDuration, MediaCache } from './engine/canvasRenderer';
import {
  applyFollowUpPrompt,
  createInitialProject,
  generateStoryboardFromPrompt,
  makeId,
  StoryTemplate,
} from './engine/storyDirector';
import { THEMES } from './engine/themes';
import { studioAudio } from './engine/audioEngine';
import { SavedProjectSummary, TopBar } from './components/TopBar';
import { CanvasStage } from './components/CanvasStage';
import { InspectorPanel } from './components/InspectorPanel';
import { Timeline } from './components/Timeline';
import { PromptModal } from './components/PromptModal';
import { ExportModal } from './components/ExportModal';

const AI_SETTINGS_KEY = 'storysketch_ai_settings_v1';
const LOCAL_PROJECTS_KEY = 'vtx_sketch_projects_v1';

function readLocalProjects(): Record<string, StoryProject> {
  try {
    const raw = localStorage.getItem(LOCAL_PROJECTS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
}

function writeLocalProjects(map: Record<string, StoryProject>) {
  try {
    localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(map));
  } catch {}
}

function loadAISettings(): AISettings {
  try {
    const raw = localStorage.getItem(AI_SETTINGS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { provider: 'offline', apiKey: '', model: 'gemini-2.0-flash' };
}

export default function App() {
  const [project, setProject] = useState<StoryProject>(() => createInitialProject());
  const [past, setPast] = useState<StoryProject[]>([]);
  const [future, setFuture] = useState<StoryProject[]>([]);

  const [currentTime, setCurrentTime] = useState(2.4);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(
    () => project.scenes[0]?.id ?? null
  );
  const [continueInput, setContinueInput] = useState('');
  const [continuing, setContinuing] = useState(false);

  const [showPromptModal, setShowPromptModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [aiSettings, setAiSettings] = useState<AISettings>(() => loadAISettings());
  const [toast, setToast] = useState<string | null>(null);

  const [ffmpegReady, setFfmpegReady] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedProjectSummary[]>([]);
  const [voicePeaks, setVoicePeaks] = useState<number[]>([]);
  const [offlineVoices, setOfflineVoices] = useState<OfflineVoiceInfo[]>([]);
  const [generatingVoice, setGeneratingVoice] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<'story' | 'visuals' | 'audio'>('story');

  const mediaCacheRef = useRef<MediaCache>({
    images: new Map(),
    videos: new Map(),
  });
  const playStartMsRef = useRef(0);
  const playStartOffsetRef = useRef(0);
  const lastActiveSceneIdxRef = useRef(-1);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  // Commit project mutation with undo history
  const commitProject = useCallback((updater: (prev: StoryProject) => StoryProject) => {
    setProject((prev) => {
      const next = { ...updater(prev), updatedAt: Date.now() };
      setPast((p) => [...p.slice(-24), prev]);
      setFuture([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setFuture((f) => [project, ...f]);
      setProject(previous);
      return p.slice(0, -1);
    });
  }, [project]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p, project]);
      setProject(next);
      return f.slice(1);
    });
  }, [project]);

  // Check backend health (FFmpeg status & saved projects, with localStorage fallback for Vercel)
  const refreshSavedProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.projects)) {
          setSavedProjects(data.projects);
          return;
        }
      }
    } catch {}
    const localMap = readLocalProjects();
    const summaries: SavedProjectSummary[] = Object.values(localMap)
      .map((p) => ({
        id: p.id,
        name: p.name,
        updatedAt: p.updatedAt || Date.now(),
        sceneCount: p.scenes?.length || 0,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
    setSavedProjects(summaries);
  }, []);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setFfmpegReady(Boolean(d.ffmpeg)))
      .catch(() => setFfmpegReady(false));
    fetch('/api/tts/voices')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.voices)) setOfflineVoices(d.voices);
      })
      .catch(() => {});
    refreshSavedProjects();
  }, [refreshSavedProjects]);

  // Preload custom scene images & video clips into MediaCache
  useEffect(() => {
    const cache = mediaCacheRef.current;
    for (const s of project.scenes) {
      if (!s.media) continue;
      if (s.media.type === 'image' && !cache.images.has(s.media.url)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = s.media.url;
        cache.images.set(s.media.url, img);
      } else if (s.media.type === 'video' && !cache.videos.has(s.media.url)) {
        const vid = document.createElement('video');
        vid.crossOrigin = 'anonymous';
        vid.src = s.media.url;
        vid.muted = true;
        vid.loop = true;
        vid.playsInline = true;
        vid.preload = 'auto';
        cache.videos.set(s.media.url, vid);
      }
    }
  }, [project.scenes]);

  // Sync uploaded audio tracks into Web Audio engine
  useEffect(() => {
    studioAudio.syncTracks(project.audio).then((res) => {
      if (res.voicePeaks) setVoicePeaks(res.voicePeaks);
      if (!project.audio.voiceoverUrl) setVoicePeaks([]);
    });
  }, [project.audio]);

  // Determine scene offsets & active scene
  const sceneOffsets = useMemo(() => {
    let acc = 0;
    return project.scenes.map((s) => {
      const start = acc;
      acc += Math.max(0.5, s.duration);
      return { id: s.id, start, end: acc };
    });
  }, [project.scenes]);

  const totalDuration = useMemo(() => getTotalDuration(project), [project]);

  const selectedSceneIndex = useMemo(() => {
    const idx = project.scenes.findIndex((s) => s.id === selectedSceneId);
    return idx >= 0 ? idx : 0;
  }, [project.scenes, selectedSceneId]);

  const selectedScene = project.scenes[selectedSceneIndex] || null;

  // Main 60fps playback loop
  useEffect(() => {
    if (!isPlaying) {
      studioAudio.stopPlayback();
      mediaCacheRef.current.videos.forEach((v) => v.pause());
      return;
    }

    playStartMsRef.current = performance.now();
    playStartOffsetRef.current = currentTime >= totalDuration - 0.05 ? 0 : currentTime;
    lastActiveSceneIdxRef.current = -1;

    studioAudio.startPlayback(playStartOffsetRef.current, project.audio);
    mediaCacheRef.current.videos.forEach((v) => v.play().catch(() => {}));

    let rafId = 0;
    const tick = () => {
      const elapsed = (performance.now() - playStartMsRef.current) / 1000;
      let nextTime = playStartOffsetRef.current + elapsed;

      if (nextTime >= totalDuration) {
        if (loop) {
          playStartMsRef.current = performance.now();
          playStartOffsetRef.current = 0;
          lastActiveSceneIdxRef.current = -1;
          nextTime = 0;
          studioAudio.startPlayback(0, project.audio);
        } else {
          setCurrentTime(totalDuration);
          setIsPlaying(false);
          return;
        }
      }

      setCurrentTime(nextTime);

      // Detect scene transitions during playback for SFX, TTS & timeline selection
      const activeIdx = sceneOffsets.findIndex((o) => nextTime >= o.start && nextTime < o.end);
      if (activeIdx >= 0 && activeIdx !== lastActiveSceneIdxRef.current) {
        const prevIdx = lastActiveSceneIdxRef.current;
        lastActiveSceneIdxRef.current = activeIdx;
        const activeScene = project.scenes[activeIdx];
        setSelectedSceneId(activeScene.id);
        if (prevIdx !== -1) {
          studioAudio.playSceneSfx(project.audio.enableSfx);
        }
        studioAudio.speakSceneNarration(activeScene, project.audio);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, loop, totalDuration, project.audio, project.scenes, sceneOffsets]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !inInput) {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !inInput) {
        e.preventDefault();
        handleRedo();
      } else if (e.code === 'Space' && !inInput && !showPromptModal && !showExportModal) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, showPromptModal, showExportModal]);

  const handleSeek = useCallback(
    (timeSec: number) => {
      const clamped = Math.max(0, Math.min(totalDuration, timeSec));
      setCurrentTime(clamped);
      if (isPlaying) {
        playStartMsRef.current = performance.now();
        playStartOffsetRef.current = clamped;
        studioAudio.startPlayback(clamped, project.audio);
      }
      const hit = sceneOffsets.find((o) => clamped >= o.start && clamped <= o.end);
      if (hit) setSelectedSceneId(hit.id);
    },
    [totalDuration, isPlaying, project.audio, sceneOffsets]
  );

  const handleStepScene = useCallback(
    (dir: -1 | 1) => {
      const nextIdx = Math.max(0, Math.min(project.scenes.length - 1, selectedSceneIndex + dir));
      const target = sceneOffsets[nextIdx];
      const sc = project.scenes[nextIdx];
      if (target && sc) {
        setSelectedSceneId(target.id);
        handleSeek(target.start + Math.min(sc.duration * 0.62, 2.2));
      }
    },
    [project.scenes, selectedSceneIndex, sceneOffsets, handleSeek]
  );

  const handleUpdateScene = useCallback(
    (patch: Partial<Scene>) => {
      if (!selectedScene) return;
      commitProject((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) => (s.id === selectedScene.id ? { ...s, ...patch } : s)),
      }));
    },
    [selectedScene, commitProject]
  );

  const handleAddScene = useCallback(() => {
    const palette = THEMES[project.theme] || THEMES.whiteboard;
    const num = String(project.scenes.length + 1).padStart(2, '0');
    const newScene: Scene = {
      id: makeId('sc'),
      title: `SCENE ${num}`,
      narration: 'Explain your next key insight clearly so viewers remember it effortlessly.',
      headline: 'Your Next Powerful Idea',
      highlightWord: 'Powerful',
      highlightStyle: 'marker',
      subpoints: ['Keep visuals clean and clutter-free', 'Sync every visual beat to narration'],
      illustration: 'lightbulb',
      layout: project.scenes.length % 2 === 0 ? 'sketch-left' : 'sketch-right',
      accentColor: palette.accentSwatches[project.scenes.length % palette.accentSwatches.length],
      duration: 4.5,
      sketchDuration: 0.58,
      camera: 'zoom-in',
      transition: 'wipe-right',
      showPen: true,
    };
    const nextStart = getTotalDuration(project);
    commitProject((prev) => ({ ...prev, scenes: [...prev.scenes, newScene] }));
    setSelectedSceneId(newScene.id);
    setCurrentTime(nextStart + 0.5);
  }, [project, commitProject]);

  const handleDuplicateScene = useCallback(
    (id: string) => {
      const idx = project.scenes.findIndex((s) => s.id === id);
      if (idx < 0) return;
      const copy: Scene = {
        ...project.scenes[idx],
        id: makeId('sc'),
        title: `${project.scenes[idx].title} COPY`,
      };
      commitProject((prev) => {
        const next = [...prev.scenes];
        next.splice(idx + 1, 0, copy);
        return { ...prev, scenes: next };
      });
      setSelectedSceneId(copy.id);
    },
    [project.scenes, commitProject]
  );

  const handleSplitScene = useCallback(
    (id: string) => {
      const idx = project.scenes.findIndex((s) => s.id === id);
      if (idx < 0) return;
      const orig = project.scenes[idx];
      const halfDur = Math.max(1.8, Number((orig.duration / 2).toFixed(1)));
      const words = orig.narration.split(/\s+/);
      const mid = Math.ceil(words.length / 2);
      const first: Scene = {
        ...orig,
        duration: halfDur,
        narration: words.slice(0, mid).join(' '),
      };
      const second: Scene = {
        ...orig,
        id: makeId('sc'),
        title: `${orig.title} (PART 2)`,
        duration: halfDur,
        narration: words.slice(mid).join(' ') || orig.narration,
        layout: orig.layout === 'sketch-left' ? 'sketch-right' : 'center-stage',
        transition: 'fade',
      };
      commitProject((prev) => {
        const next = [...prev.scenes];
        next.splice(idx, 1, first, second);
        return { ...prev, scenes: next };
      });
      setSelectedSceneId(second.id);
    },
    [project.scenes, commitProject]
  );

  const handleDeleteScene = useCallback(
    (id: string) => {
      if (project.scenes.length <= 1) return;
      commitProject((prev) => ({
        ...prev,
        scenes: prev.scenes.filter((s) => s.id !== id),
      }));
      if (selectedSceneId === id) {
        setSelectedSceneId(project.scenes[0]?.id ?? null);
      }
    },
    [project.scenes, selectedSceneId, commitProject]
  );

  const handleReorderScene = useCallback(
    (fromIdx: number, toIdx: number) => {
      commitProject((prev) => {
        const list = [...prev.scenes];
        const [moved] = list.splice(fromIdx, 1);
        list.splice(toIdx, 0, moved);
        return { ...prev, scenes: list };
      });
    },
    [commitProject]
  );

  const handleResizeScene = useCallback((id: string, newDuration: number) => {
    setProject((prev) => ({
      ...prev,
      scenes: prev.scenes.map((s) => (s.id === id ? { ...s, duration: newDuration } : s)),
    }));
  }, []);

  const synthesizeOfflineVoiceover = useCallback(
    async (
      targetScenes: Scene[],
      opts?: {
        voiceName?: string;
        rate?: number;
        polish?: VoicePolish;
        syncDurations?: boolean;
      }
    ): Promise<{
      scenes: Scene[];
      audioPatch: Partial<AudioTrackConfig>;
      totalDuration: number;
    } | null> => {
      const res = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenes: targetScenes.map((s) => ({
            id: s.id,
            narration: s.narration,
            duration: s.duration,
          })),
          voiceName: opts?.voiceName ?? project.audio.offlineVoice ?? offlineVoices[0]?.name ?? '',
          rate: opts?.rate ?? project.audio.offlineRate ?? 0,
          polish: opts?.polish ?? project.audio.offlinePolish ?? 'warm-youtube',
          syncDurations: opts?.syncDurations ?? true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Voiceover generation failed');
      }

      const timingMap = new Map<string, number>();
      if (Array.isArray(data.sceneTimings)) {
        for (const t of data.sceneTimings) {
          timingMap.set(t.id, Number(t.duration));
        }
      }

      const syncedScenes =
        (opts?.syncDurations ?? true) && timingMap.size > 0
          ? targetScenes.map((s) => ({
              ...s,
              duration: timingMap.get(s.id) ?? s.duration,
            }))
          : targetScenes;

      return {
        scenes: syncedScenes,
        totalDuration: data.totalDuration,
        audioPatch: {
          voiceoverUrl: data.url,
          voiceoverName: data.name,
          enableTtsPreview: false,
          offlineVoice: data.voice || opts?.voiceName || project.audio.offlineVoice,
          offlinePolish: opts?.polish ?? project.audio.offlinePolish ?? 'warm-youtube',
        },
      };
    },
    [project.audio, offlineVoices]
  );

  const handleGenerateFromPrompt = async (params: {
    prompt: string;
    theme: ThemeId;
    aspectRatio: AspectRatio;
    pacing: 'snappy' | 'balanced' | 'calm';
    sceneCount: number;
    autoVoiceover: boolean;
    voiceName: string;
    voicePolish: VoicePolish;
  }) => {
    setIsPlaying(false);
    const result = await generateStoryboardFromPrompt({
      ...params,
      aiSettings,
    });

    let finalScenes = result.scenes;
    let audioPatch: Partial<AudioTrackConfig> = {};
    let voiceMsg = '';

    if (params.autoVoiceover) {
      setGeneratingVoice(true);
      try {
        const vo = await synthesizeOfflineVoiceover(result.scenes, {
          voiceName: params.voiceName,
          polish: params.voicePolish,
          syncDurations: true,
        });
        if (vo) {
          finalScenes = vo.scenes;
          audioPatch = vo.audioPatch;
          voiceMsg = ` + ${vo.totalDuration}s offline voiceover`;
        }
      } catch {
        audioPatch = { enableTtsPreview: true };
        voiceMsg = ' + built-in browser voiceover';
      } finally {
        setGeneratingVoice(false);
      }
    }

    commitProject((prev) => ({
      ...prev,
      name: result.name,
      prompt: params.prompt,
      theme: params.theme,
      aspectRatio: params.aspectRatio,
      scenes: finalScenes,
      audio: { ...prev.audio, ...audioPatch },
    }));
    setSelectedSceneId(finalScenes[0]?.id ?? null);
    setCurrentTime(Math.min((finalScenes[0]?.duration ?? 4) * 0.62, 2.4));
    if (result.aiError) {
      showToast(`${result.aiError}${voiceMsg}`);
    } else {
      showToast(
        `${result.usedAI ? 'AI' : 'Story'} Director created ${finalScenes.length} scenes${voiceMsg}!`
      );
    }
  };

  const handleLoadTemplate = async (
    tpl: StoryTemplate,
    aspectRatio: AspectRatio,
    voiceOpts?: { autoVoiceover: boolean; voiceName: string; voicePolish: VoicePolish }
  ) => {
    setIsPlaying(false);
    let scenes = tpl.scenes.map((s) => ({ ...s, id: makeId('sc') }));
    let audioPatch: Partial<AudioTrackConfig> = {};
    let voiceMsg = '';

    if (voiceOpts?.autoVoiceover) {
      setGeneratingVoice(true);
      try {
        const vo = await synthesizeOfflineVoiceover(scenes, {
          voiceName: voiceOpts.voiceName,
          polish: voiceOpts.voicePolish,
          syncDurations: true,
        });
        if (vo) {
          scenes = vo.scenes;
          audioPatch = vo.audioPatch;
          voiceMsg = ` with ${vo.totalDuration}s offline voiceover`;
        }
      } catch {} finally {
        setGeneratingVoice(false);
      }
    }

    commitProject((prev) => ({
      ...prev,
      name: tpl.title,
      prompt: tpl.prompt,
      theme: tpl.theme,
      aspectRatio,
      scenes,
      audio: { ...prev.audio, ...audioPatch },
    }));
    setSelectedSceneId(scenes[0]?.id ?? null);
    setCurrentTime(Math.min((scenes[0]?.duration ?? 4) * 0.62, 2.4));
    showToast(`Loaded "${tpl.title}"${voiceMsg}`);
  };

  const handleContinuePrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!continueInput.trim() || continuing) return;
    setIsPlaying(false);
    setContinuing(true);
    try {
      const res = await applyFollowUpPrompt(
        project,
        selectedSceneId,
        continueInput.trim(),
        aiSettings
      );

      let updatedProject = res.project;
      const scenesAdded = updatedProject.scenes.length > project.scenes.length;
      let extraMsg = '';

      // Automatically generate/refresh offline voiceover when scenes are added via prompt
      if (scenesAdded) {
        setGeneratingVoice(true);
        try {
          const vo = await synthesizeOfflineVoiceover(updatedProject.scenes, {
            syncDurations: true,
          });
          if (vo) {
            updatedProject = {
              ...updatedProject,
              scenes: vo.scenes,
              audio: { ...updatedProject.audio, ...vo.audioPatch },
            };
            extraMsg = ` Voiceover synced (${vo.totalDuration}s).`;
          }
        } catch {} finally {
          setGeneratingVoice(false);
        }
      }

      commitProject(() => updatedProject);
      setContinueInput('');
      if (res.focusSceneId) {
        setSelectedSceneId(res.focusSceneId);
        let acc = 0;
        for (const sc of updatedProject.scenes) {
          if (sc.id === res.focusSceneId) {
            setCurrentTime(acc + Math.min(sc.duration * 0.62, 2.2));
            break;
          }
          acc += Math.max(0.5, sc.duration);
        }
      }
      showToast(`${res.summary}${extraMsg}`);
    } finally {
      setContinuing(false);
    }
  };

  const handleSaveProject = async () => {
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(project),
      });
      if (res.ok) {
        await refreshSavedProjects();
        showToast('Project saved to workspace disk');
        return;
      }
    } catch {}
    const map = readLocalProjects();
    map[project.id] = { ...project, updatedAt: Date.now() };
    writeLocalProjects(map);
    await refreshSavedProjects();
    showToast('Project saved in browser storage');
  };

  const handleLoadProject = async (id: string) => {
    let loaded: StoryProject | null = null;
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(id)}`);
      if (res.ok) loaded = await res.json();
    } catch {}
    if (!loaded) {
      const map = readLocalProjects();
      loaded = map[id] || null;
    }
    if (!loaded) return;
    setIsPlaying(false);
    commitProject(() => loaded!);
    setSelectedSceneId(loaded.scenes[0]?.id ?? null);
    setCurrentTime(Math.min((loaded.scenes[0]?.duration ?? 4) * 0.62, 2.4));
    showToast(`Loaded "${loaded.name}"`);
  };

  const handleDeleteProject = async (id: string) => {
    try {
      await fetch(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {}
    const map = readLocalProjects();
    delete map[id];
    writeLocalProjects(map);
    await refreshSavedProjects();
  };

  const handleUploadFile = async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: form });
    if (!res.ok) {
      // Fallback to local object URL if backend isn't running
      return { url: URL.createObjectURL(file), name: file.name, mimetype: file.type };
    }
    return await res.json();
  };

  const handleGenerateOfflineVoiceover = useCallback(
    async (opts?: {
      voiceName?: string;
      rate?: number;
      polish?: VoicePolish;
      syncDurations?: boolean;
    }) => {
      if (generatingVoice) return;
      setIsPlaying(false);
      setGeneratingVoice(true);
      try {
        const vo = await synthesizeOfflineVoiceover(project.scenes, opts);
        if (!vo) return;

        commitProject((prev) => ({
          ...prev,
          scenes: vo.scenes,
          audio: {
            ...prev.audio,
            ...vo.audioPatch,
          },
        }));

        setInspectorTab('audio');
        showToast(
          `Offline voiceover ready (${vo.totalDuration}s) & synced to ${project.scenes.length} scenes!`
        );
      } catch {
        // On static hosting (e.g. Vercel), seamlessly fall back to built-in browser speechSynthesis TTS (zero API)
        commitProject((prev) => ({
          ...prev,
          audio: {
            ...prev.audio,
            enableTtsPreview: true,
          },
        }));
        setInspectorTab('audio');
        showToast('Enabled built-in browser voiceover (Press Play to listen — zero API needed!)');
      } finally {
        setGeneratingVoice(false);
      }
    },
    [generatingVoice, project.scenes, synthesizeOfflineVoiceover, commitProject, showToast]
  );

  const handleSaveAISettings = (settings: AISettings) => {
    setAiSettings(settings);
    try {
      localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(settings));
    } catch {}
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#0c0d11] text-zinc-100">
      <TopBar
        project={project}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onRename={(name) => setProject((p) => ({ ...p, name }))}
        onThemeChange={(theme) => {
          const pal = THEMES[theme];
          commitProject((prev) => ({
            ...prev,
            theme,
            scenes: prev.scenes.map((s, idx) => ({
              ...s,
              accentColor: pal.accentSwatches[idx % pal.accentSwatches.length],
            })),
          }));
        }}
        onAspectChange={(aspectRatio) => commitProject((p) => ({ ...p, aspectRatio }))}
        onOpenPrompt={() => setShowPromptModal(true)}
        onQuickVoiceover={() => handleGenerateOfflineVoiceover()}
        generatingVoice={generatingVoice}
        onOpenExport={() => {
          setIsPlaying(false);
          setShowExportModal(true);
        }}
        onSaveProject={handleSaveProject}
        savedProjects={savedProjects}
        onLoadProject={handleLoadProject}
        onDeleteProject={handleDeleteProject}
        ffmpegReady={ffmpegReady}
      />

      {/* Main Studio Workspace: Preview Stage + Inspector */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <CanvasStage
          project={project}
          currentTime={currentTime}
          isPlaying={isPlaying}
          loop={loop}
          mediaCache={mediaCacheRef.current}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onSeek={handleSeek}
          onStepScene={handleStepScene}
          onToggleLoop={() => setLoop((l) => !l)}
          onToggleProjectFlag={(flag) =>
            commitProject((prev) => ({ ...prev, [flag]: !prev[flag] }))
          }
          onCaptionStyleChange={(captionStyle) =>
            commitProject((prev) => ({ ...prev, captionStyle }))
          }
          onToggleAudioFlag={(flag) =>
            commitProject((prev) => ({
              ...prev,
              audio: { ...prev.audio, [flag]: !prev.audio[flag] },
            }))
          }
        />

        <InspectorPanel
          project={project}
          scene={selectedScene}
          sceneIndex={selectedSceneIndex}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          offlineVoices={offlineVoices}
          generatingVoice={generatingVoice}
          onGenerateOfflineVoiceover={handleGenerateOfflineVoiceover}
          onUpdateScene={handleUpdateScene}
          onUpdateAudio={(patch: Partial<AudioTrackConfig>) =>
            commitProject((prev) => ({ ...prev, audio: { ...prev.audio, ...patch } }))
          }
          onUploadFile={handleUploadFile}
        />
      </div>

      {/* Continue / Edit Story with Prompt Bar */}
      <form
        onSubmit={handleContinuePrompt}
        className="h-11 border-t border-white/10 bg-[#121520] px-3.5 flex items-center gap-2.5 shrink-0"
      >
        <div className="flex items-center gap-1.5 text-amber-400 text-[11px] font-bold uppercase tracking-wider shrink-0">
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Continue / Edit Prompt</span>
        </div>
        <input
          value={continueInput}
          onChange={(e) => setContinueInput(e.target.value)}
          placeholder='Try: "continue with 2 scenes about index funds", "switch to dark minimalist 9:16 shorts", "make pacing faster"...'
          className="flex-1 bg-[#0b0d13] border border-white/10 focus:border-amber-400/50 rounded-lg px-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none transition"
        />
        <button
          type="submit"
          disabled={continuing || !continueInput.trim()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-zinc-950 text-xs font-bold transition shrink-0"
        >
          {continuing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          <span>Apply</span>
        </button>
      </form>

      {/* Bottom Multi-track Timeline */}
      <Timeline
        project={project}
        currentTime={currentTime}
        selectedSceneId={selectedScene?.id ?? null}
        voicePeaks={voicePeaks}
        onSeek={handleSeek}
        onSelectScene={(id, seekStart) => {
          setSelectedSceneId(id);
          if (typeof seekStart === 'number') handleSeek(seekStart);
        }}
        onAddScene={handleAddScene}
        onDuplicateScene={handleDuplicateScene}
        onSplitScene={handleSplitScene}
        onDeleteScene={handleDeleteScene}
        onReorderScene={handleReorderScene}
        onResizeScene={handleResizeScene}
      />

      {/* Modals */}
      <PromptModal
        isOpen={showPromptModal}
        onClose={() => setShowPromptModal(false)}
        currentPrompt={project.prompt}
        currentTheme={project.theme}
        currentAspect={project.aspectRatio}
        offlineVoices={offlineVoices}
        defaultVoice={project.audio.offlineVoice}
        defaultPolish={project.audio.offlinePolish}
        aiSettings={aiSettings}
        onSaveAISettings={handleSaveAISettings}
        onGenerate={handleGenerateFromPrompt}
        onLoadTemplate={handleLoadTemplate}
      />

      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        project={project}
        mediaCache={mediaCacheRef.current}
        ffmpegReady={ffmpegReady}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-60 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-zinc-900/95 border border-amber-400/40 text-xs font-medium text-amber-200 shadow-2xl backdrop-blur-md">
          {toast}
        </div>
      )}
    </div>
  );
}
