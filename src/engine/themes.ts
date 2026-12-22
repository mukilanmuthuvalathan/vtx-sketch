import { ThemeId } from '../types/story';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  subtitle: string;
  bg: string;
  bgSecondary: string;
  ink: string;
  inkMuted: string;
  stroke: string;
  gridColor: string;
  gridType: 'none' | 'dots' | 'lines' | 'subtle-grid';
  defaultAccent: string;
  accentSwatches: string[];
  captionBg: string;
  captionText: string;
  captionActiveBg: string;
  captionActiveText: string;
  cardBg: string;
  cardBorder: string;
  isDark: boolean;
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  whiteboard: {
    id: 'whiteboard',
    name: 'Classic Whiteboard',
    subtitle: 'Crisp studio white, bold ink & bright marker highlights',
    bg: '#FAF9F6',
    bgSecondary: '#F0EDE6',
    ink: '#15171A',
    inkMuted: '#525866',
    stroke: '#181A1F',
    gridColor: 'rgba(24, 26, 31, 0.045)',
    gridType: 'dots',
    defaultAccent: '#F59E0B',
    accentSwatches: ['#F59E0B', '#EF4444', '#2563EB', '#10B981', '#8B5CF6', '#EC4899'],
    captionBg: 'rgba(21, 23, 26, 0.88)',
    captionText: '#F8FAFC',
    captionActiveBg: '#FBBF24',
    captionActiveText: '#111827',
    cardBg: '#FFFFFF',
    cardBorder: '#181A1F',
    isDark: false,
  },
  notebook: {
    id: 'notebook',
    name: 'Warm Sketchbook',
    subtitle: 'Cream paper grain, sepia ink & organic highlighter strokes',
    bg: '#F7F1E3',
    bgSecondary: '#EDE4CF',
    ink: '#241E19',
    inkMuted: '#695B4E',
    stroke: '#2B221B',
    gridColor: 'rgba(105, 91, 78, 0.11)',
    gridType: 'lines',
    defaultAccent: '#EA580C',
    accentSwatches: ['#EA580C', '#0D9488', '#D97706', '#DC2626', '#4F46E5', '#65A30D'],
    captionBg: 'rgba(36, 30, 25, 0.90)',
    captionText: '#FAF5EB',
    captionActiveBg: '#FB923C',
    captionActiveText: '#1C140E',
    cardBg: '#FCF8EE',
    cardBorder: '#2B221B',
    isDark: false,
  },
  'dark-minimal': {
    id: 'dark-minimal',
    name: 'Dark Minimalist',
    subtitle: 'Modern Almost Everything dark canvas with chalk-white ink & amber glow',
    bg: '#0E1016',
    bgSecondary: '#161A24',
    ink: '#F4F5F8',
    inkMuted: '#98A2B3',
    stroke: '#F1F5F9',
    gridColor: 'rgba(241, 245, 249, 0.055)',
    gridType: 'subtle-grid',
    defaultAccent: '#FBBF24',
    accentSwatches: ['#FBBF24', '#38BDF8', '#FB7185', '#34D399', '#A78BFA', '#FB923C'],
    captionBg: 'rgba(8, 10, 15, 0.84)',
    captionText: '#E2E8F0',
    captionActiveBg: '#FBBF24',
    captionActiveText: '#0B0D12',
    cardBg: '#171B26',
    cardBorder: 'rgba(241, 245, 249, 0.25)',
    isDark: true,
  },
  'editorial-kraft': {
    id: 'editorial-kraft',
    name: 'Editorial Parchment',
    subtitle: 'Warm story-essay aesthetic with terracotta & forest accents',
    bg: '#EFE6D5',
    bgSecondary: '#E3D5BE',
    ink: '#1E1B18',
    inkMuted: '#5C5248',
    stroke: '#1E1B18',
    gridColor: 'rgba(30, 27, 24, 0.06)',
    gridType: 'dots',
    defaultAccent: '#C2410C',
    accentSwatches: ['#C2410C', '#15803D', '#B45309', '#1D4ED8', '#9D174D', '#0F766E'],
    captionBg: 'rgba(30, 27, 24, 0.90)',
    captionText: '#FAF6EE',
    captionActiveBg: '#F59E0B',
    captionActiveText: '#1A1612',
    cardBg: '#F8F2E7',
    cardBorder: '#1E1B18',
    isDark: false,
  },
};

export const THEME_LIST = Object.values(THEMES);
