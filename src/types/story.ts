export type ThemeId = 'whiteboard' | 'notebook' | 'dark-minimal' | 'editorial-kraft';

export type AspectRatio = '16:9' | '9:16';

export type SceneLayout =
  | 'hook-slam'
  | 'sketch-left'
  | 'sketch-right'
  | 'center-stage'
  | 'pillar-card'
  | 'split-compare'
  | 'big-quote'
  | 'growth-chart';

export type CameraMotion = 'none' | 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right' | 'float';

export type TransitionType = 'fade' | 'wipe-right' | 'slide-left' | 'zoom-in' | 'none';

export type HighlightStyle = 'marker' | 'underline' | 'circle' | 'pill';

export type CaptionStyle = 'highlight-pop' | 'clean-outline' | 'karaoke-pill' | 'editorial-box';

export type IllustrationId = string;

export interface SceneMedia {
  url: string;
  type: 'image' | 'video';
  name: string;
  fit: 'framed' | 'background';
  opacity: number;
}

export interface Scene {
  id: string;
  title: string; // Short internal label / chapter badge (e.g. "HOOK", "PILLAR 01")
  chapterNumber?: string; // e.g., "01", "02"
  narration: string; // Spoken voiceover & caption source
  headline: string; // Big kinetic text on canvas
  highlightWord: string; // Word/phrase inside headline to highlight with marker/underline
  highlightStyle: HighlightStyle;
  subpoints: string[]; // Optional bullet lines or supporting caption lines
  compareLeft?: { label: string; points: string[] }; // For split-compare layout
  compareRight?: { label: string; points: string[] }; // For split-compare layout
  chartPoints?: { label: string; value: number }[]; // For growth-chart layout
  illustration: IllustrationId;
  layout: SceneLayout;
  accentColor: string;
  duration: number; // Seconds (e.g. 4.5)
  sketchDuration: number; // Fraction of scene spent drawing strokes (0.3 - 0.9)
  camera: CameraMotion;
  transition: TransitionType;
  showPen: boolean;
  media?: SceneMedia;
}

export type VoicePolish = 'warm-youtube' | 'deep-storyteller' | 'crisp-studio' | 'raw';

export interface OfflineVoiceInfo {
  name: string;
  culture: string;
  gender: string;
  description: string;
}

export interface AudioTrackConfig {
  voiceoverUrl?: string;
  voiceoverName?: string;
  voiceoverVolume: number; // 0-1
  musicUrl?: string;
  musicName?: string;
  musicVolume: number; // 0-1
  useProceduralMusic: boolean;
  musicMood: 'calm-lofi' | 'inspiring' | 'focused-pulse' | 'none';
  enableSfx: boolean;
  enableTtsPreview: boolean;
  ttsRate: number;
  offlineVoice?: string;
  offlineRate?: number;
  offlinePolish?: VoicePolish;
}

export interface StoryProject {
  id: string;
  name: string;
  prompt: string;
  theme: ThemeId;
  aspectRatio: AspectRatio;
  showCaptions: boolean;
  captionStyle?: CaptionStyle;
  handBoil: boolean; // Subtle hand-drawn line boil animation
  paperTexture: boolean;
  scenes: Scene[];
  audio: AudioTrackConfig;
  updatedAt: number;
}

export interface AISettings {
  provider: 'offline' | 'gemini' | 'openai';
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface ExportOptions {
  format: 'mp4' | 'webm' | 'srt' | 'json';
  resolution: '4k' | '1440p' | '1080p' | '720p';
  fps: 24 | 30 | 60 | 90 | 120;
  includeAudio: boolean;
}
