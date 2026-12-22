import {
  AISettings,
  AspectRatio,
  CameraMotion,
  HighlightStyle,
  IllustrationId,
  Scene,
  SceneLayout,
  StoryProject,
  ThemeId,
  TransitionType,
} from '../types/story';
import { ILLUSTRATIONS, matchIllustrationForText } from './illustrations';
import { buildLongFormTopicScenes } from './longFormGenerator';
import { THEMES } from './themes';

let idCounter = 1;
export function makeId(prefix = 'scene'): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter}`;
}

export interface StoryTemplate {
  id: string;
  title: string;
  category: string;
  durationHint: string;
  theme: ThemeId;
  prompt: string;
  scenes: Omit<Scene, 'id'>[];
}

export const STARTER_TEMPLATES: StoryTemplate[] = [
  {
    id: 'salary-trap',
    title: 'The Salary Trap: 4 Pillars to Escape',
    category: 'Finance & Mindset',
    durationHint: '~38s • 8 scenes',
    theme: 'whiteboard',
    prompt:
      'Explain why 90% of smart people get stuck in the salary trap and the 4 practical pillars to build real financial freedom.',
    scenes: [
      {
        title: 'THE HOOK',
        narration:
          'Why do millions of smart, hardworking people still feel broke at the end of every single month?',
        headline: 'Why Smart People Stay Stuck in the Salary Trap',
        highlightWord: 'Salary Trap',
        highlightStyle: 'marker',
        subpoints: [],
        illustration: 'salary-trap',
        layout: 'hook-slam',
        accentColor: '#F59E0B',
        duration: 4.8,
        sketchDuration: 0.62,
        camera: 'zoom-in',
        transition: 'none',
        showPen: true,
      },
      {
        title: 'THE ILLUSION',
        narration:
          'Every time your income rises, your lifestyle quietly expands to eat the entire raise. You run faster, yet stay in the exact same cage.',
        headline: 'More Income Does Not Equal Freedom',
        highlightWord: 'Freedom',
        highlightStyle: 'underline',
        subpoints: [
          'Raises trigger silent lifestyle inflation',
          'One paycheck means 100% fragility',
          'Time is traded linearly for money',
        ],
        illustration: 'runner-money',
        layout: 'sketch-left',
        accentColor: '#EF4444',
        duration: 5.2,
        sketchDuration: 0.56,
        camera: 'pan-right',
        transition: 'wipe-right',
        showPen: true,
      },
      {
        title: 'THE SHIFT',
        narration:
          'The difference is never luck. It comes down to trading your hours for bills versus building assets that work while you sleep.',
        headline: 'Paycheck Mindset vs Ownership Mindset',
        highlightWord: 'Ownership',
        highlightStyle: 'marker',
        subpoints: [],
        compareLeft: {
          label: 'The Salary Trap',
          points: [
            'Spend first, save whatever is left',
            'Rely on a single income stream',
            'Trade time strictly 1-for-1',
          ],
        },
        compareRight: {
          label: 'The Asset System',
          points: [
            'Automate investing on payday',
            'Build high-leverage digital skills',
            'Let compounding multiply effort',
          ],
        },
        illustration: 'balance-scale',
        layout: 'split-compare',
        accentColor: '#10B981',
        duration: 5.4,
        sketchDuration: 0.55,
        camera: 'none',
        transition: 'slide-left',
        showPen: false,
      },
      {
        title: 'PILLAR 01',
        chapterNumber: '01',
        narration:
          'Pillar one: Buy back your margin. Cap your lifestyle for twenty-four months and lock away thirty percent before you ever see it.',
        headline: 'Create a 30% Freedom Gap First',
        highlightWord: '30% Freedom',
        highlightStyle: 'marker',
        subpoints: [
          'Automate savings on the 1st of every month',
          'Keep fixed costs low even after promotions',
          'Build a 6-month calm emergency buffer',
        ],
        illustration: 'coins-stack',
        layout: 'pillar-card',
        accentColor: '#2563EB',
        duration: 5.0,
        sketchDuration: 0.58,
        camera: 'zoom-in',
        transition: 'wipe-right',
        showPen: true,
      },
      {
        title: 'PILLAR 02',
        chapterNumber: '02',
        narration:
          'Pillar two: Stack one rare skill every quarter. Markets do not pay for effort—they pay for leverage and solved problems.',
        headline: 'Stack High-Leverage Skills That Compound',
        highlightWord: 'High-Leverage',
        highlightStyle: 'underline',
        subpoints: [
          'Combine storytelling, systems, and execution',
          'Spend 45 distraction-free minutes daily learning',
          'Turn private knowledge into public proof',
        ],
        illustration: 'stairs-up',
        layout: 'sketch-right',
        accentColor: '#8B5CF6',
        duration: 5.0,
        sketchDuration: 0.58,
        camera: 'float',
        transition: 'fade',
        showPen: true,
      },
      {
        title: 'PILLAR 03',
        chapterNumber: '03',
        narration:
          'Pillar three: Let time do the heavy lifting. In the first year results look invisible, then the curve bends sharply upward.',
        headline: 'Small Assets Bend Into Exponential Freedom',
        highlightWord: 'Exponential',
        highlightStyle: 'circle',
        subpoints: [],
        chartPoints: [
          { label: 'Year 1', value: 14 },
          { label: 'Year 2', value: 26 },
          { label: 'Year 3', value: 44 },
          { label: 'Year 4', value: 70 },
          { label: 'Year 5', value: 100 },
        ],
        illustration: 'compound-curve',
        layout: 'growth-chart',
        accentColor: '#10B981',
        duration: 4.8,
        sketchDuration: 0.65,
        camera: 'zoom-in',
        transition: 'wipe-right',
        showPen: false,
      },
      {
        title: 'PILLAR 04',
        chapterNumber: '04',
        narration:
          'Pillar four: Guard your focus like currency. Cut noisy consumption and invest your evenings into building your own exit.',
        headline: 'Protect Your Attention to Break the Chain',
        highlightWord: 'Break',
        highlightStyle: 'marker',
        subpoints: [
          'Audit 1 hour of daily scrolling into creation',
          'Measure progress weekly, not emotionally',
        ],
        illustration: 'broken-chain',
        layout: 'sketch-left',
        accentColor: '#F59E0B',
        duration: 4.6,
        sketchDuration: 0.55,
        camera: 'zoom-out',
        transition: 'slide-left',
        showPen: true,
      },
      {
        title: 'TAKEAWAY',
        narration:
          'A salary is a great stepping stone, never a cage. Start building your first tiny asset tonight—your future self is watching.',
        headline: 'Your Salary Should Fund Your Freedom, Not Your Cage.',
        highlightWord: 'Freedom',
        highlightStyle: 'marker',
        subpoints: ['Start with one small system today'],
        illustration: 'mountain-peak',
        layout: 'big-quote',
        accentColor: '#F59E0B',
        duration: 4.8,
        sketchDuration: 0.58,
        camera: 'zoom-in',
        transition: 'fade',
        showPen: true,
      },
    ],
  },
  {
    id: 'compound-habits',
    title: '1% Better Every Day: The Compound Effect',
    category: 'Habits & Productivity',
    durationHint: '~30s • 6 scenes',
    theme: 'dark-minimal',
    prompt:
      'Tell the story of how getting just 1% better every day compounds into 37x growth in a year, and why most people quit in the valley of disappointment.',
    scenes: [
      {
        title: 'THE MATH',
        narration:
          'If you improve by just one percent every single day for a year, you do not end up twice as good—you end up thirty-seven times better.',
        headline: '1% Better Daily = 37x Growth in One Year',
        highlightWord: '37x Growth',
        highlightStyle: 'pill',
        subpoints: [],
        illustration: 'compound-curve',
        layout: 'hook-slam',
        accentColor: '#FBBF24',
        duration: 5.0,
        sketchDuration: 0.62,
        camera: 'zoom-in',
        transition: 'none',
        showPen: true,
      },
      {
        title: 'THE VALLEY',
        narration:
          'So why do ninety percent of people quit in week three? Because we expect linear progress, while real habits grow underground first.',
        headline: 'Why Most People Quit Right Before Breakthrough',
        highlightWord: 'Breakthrough',
        highlightStyle: 'underline',
        subpoints: [
          'Weeks 1–4 feel invisible on the surface',
          'Roots are deepening before leaves appear',
          'Patience is the hidden filter',
        ],
        illustration: 'growing-tree',
        layout: 'sketch-left',
        accentColor: '#34D399',
        duration: 5.2,
        sketchDuration: 0.58,
        camera: 'float',
        transition: 'wipe-right',
        showPen: true,
      },
      {
        title: 'THE CURVE',
        narration:
          'Watch what happens when you refuse to break the chain. Tiny daily reps stack quietly until momentum becomes unstoppable.',
        headline: 'Tiny Reps Compound Into Unstoppable Momentum',
        highlightWord: 'Momentum',
        highlightStyle: 'marker',
        subpoints: [],
        chartPoints: [
          { label: 'Day 1', value: 8 },
          { label: 'Day 60', value: 16 },
          { label: 'Day 150', value: 34 },
          { label: 'Day 270', value: 65 },
          { label: 'Day 365', value: 100 },
        ],
        illustration: 'compound-curve',
        layout: 'growth-chart',
        accentColor: '#38BDF8',
        duration: 5.0,
        sketchDuration: 0.65,
        camera: 'zoom-in',
        transition: 'fade',
        showPen: false,
      },
      {
        title: 'RULE 01',
        chapterNumber: '01',
        narration:
          'Make the habit ridiculously small. Read two pages. Write one paragraph. Walk ten minutes. Shrink the friction until saying no feels silly.',
        headline: 'Shrink the Starting Friction to 2 Minutes',
        highlightWord: '2 Minutes',
        highlightStyle: 'circle',
        subpoints: [
          'Show up first, optimize later',
          'Consistency beats intensity every single time',
        ],
        illustration: 'calendar-streak',
        layout: 'pillar-card',
        accentColor: '#FBBF24',
        duration: 5.0,
        sketchDuration: 0.56,
        camera: 'pan-left',
        transition: 'slide-left',
        showPen: true,
      },
      {
        title: 'RULE 02',
        chapterNumber: '02',
        narration:
          'Fall in love with the system, not just the scoreboard. Winners and losers share the exact same goals—only their daily routines differ.',
        headline: 'You Fall to the Level of Your Systems',
        highlightWord: 'Systems',
        highlightStyle: 'marker',
        subpoints: [
          'Design your environment so good habits are obvious',
          'Never miss two days in a row',
        ],
        illustration: 'brain-gears',
        layout: 'sketch-right',
        accentColor: '#A78BFA',
        duration: 5.0,
        sketchDuration: 0.58,
        camera: 'zoom-in',
        transition: 'wipe-right',
        showPen: true,
      },
      {
        title: 'FINAL THOUGHT',
        narration:
          'Pick one tiny habit tonight. Protect the streak for thirty days, and watch your identity quietly transform.',
        headline: 'Small Daily Wins Create Extraordinary Lives.',
        highlightWord: 'Extraordinary',
        highlightStyle: 'underline',
        subpoints: ['Start your Day 1 streak tonight'],
        illustration: 'rocket',
        layout: 'big-quote',
        accentColor: '#FBBF24',
        duration: 4.8,
        sketchDuration: 0.58,
        camera: 'zoom-out',
        transition: 'fade',
        showPen: true,
      },
    ],
  },
  {
    id: 'dopamine-reset',
    title: 'Why Your Brain Loves Distraction (Dopamine Reset)',
    category: 'Psychology & Focus',
    durationHint: '~28s • 6 scenes',
    theme: 'notebook',
    prompt:
      'Explain how endless scrolling hijacks our dopamine baseline and a simple 3-step dopamine reset to reclaim laser focus.',
    scenes: [
      {
        title: 'WAKE UP',
        narration:
          'Ever open your phone for two minutes and look up an hour later feeling oddly drained? That is not laziness—it is chemistry.',
        headline: 'How Infinite Scrolling Hijacks Your Focus',
        highlightWord: 'Hijacks',
        highlightStyle: 'marker',
        subpoints: [],
        illustration: 'phone-distraction',
        layout: 'hook-slam',
        accentColor: '#EA580C',
        duration: 4.8,
        sketchDuration: 0.6,
        camera: 'zoom-in',
        transition: 'none',
        showPen: true,
      },
      {
        title: 'THE SCIENCE',
        narration:
          'Cheap novelty floods your brain with rapid dopamine spikes. Soon, reading, building, and deep work feel painfully boring by comparison.',
        headline: 'Cheap Dopamine Makes Deep Work Feel Impossible',
        highlightWord: 'Deep Work',
        highlightStyle: 'underline',
        subpoints: [
          'Every swipe teaches your brain to crave instant hits',
          'Your baseline motivation quietly drops',
          'Focus becomes a fragile, endangered resource',
        ],
        illustration: 'brain-gears',
        layout: 'sketch-left',
        accentColor: '#DC2626',
        duration: 5.0,
        sketchDuration: 0.56,
        camera: 'pan-right',
        transition: 'wipe-right',
        showPen: true,
      },
      {
        title: 'REWIRE',
        narration:
          'Compare a distracted morning with a protected morning. The first hour sets the mental chemistry for your entire day.',
        headline: 'Reactive Scrolling vs Intentional Creation',
        highlightWord: 'Intentional',
        highlightStyle: 'marker',
        subpoints: [],
        compareLeft: {
          label: 'Cheap Dopamine',
          points: ['Check phone in bed', 'Fragmented 8-second focus', 'Busy yet unfulfilled'],
        },
        compareRight: {
          label: 'Earned Dopamine',
          points: ['60 minutes phone-free', 'One meaningful deep task', 'Calm pride & momentum'],
        },
        illustration: 'balance-scale',
        layout: 'split-compare',
        accentColor: '#0D9488',
        duration: 5.2,
        sketchDuration: 0.55,
        camera: 'none',
        transition: 'slide-left',
        showPen: false,
      },
      {
        title: 'STEP 01',
        chapterNumber: '01',
        narration:
          'First, create friction. Charge your phone outside your bedroom and switch your screen to grayscale during work blocks.',
        headline: 'Guard Your First 60 Minutes Like Gold',
        highlightWord: '60 Minutes',
        highlightStyle: 'circle',
        subpoints: [
          'Phone stays in another room while working',
          'Silence every non-human notification',
        ],
        illustration: 'shield-focus',
        layout: 'pillar-card',
        accentColor: '#0D9488',
        duration: 4.8,
        sketchDuration: 0.58,
        camera: 'zoom-in',
        transition: 'wipe-right',
        showPen: true,
      },
      {
        title: 'STEP 02',
        chapterNumber: '02',
        narration:
          'Second, embrace ten minutes of boredom. When you stop numbing quiet moments, your clearest ideas naturally rise to the surface.',
        headline: 'Boredom Is the Doorway to Creative Clarity',
        highlightWord: 'Clarity',
        highlightStyle: 'marker',
        subpoints: [
          'Walk without podcasts or feeds',
          'Let your mind connect unfinished thoughts',
        ],
        illustration: 'lightbulb',
        layout: 'sketch-right',
        accentColor: '#D97706',
        duration: 4.8,
        sketchDuration: 0.58,
        camera: 'float',
        transition: 'fade',
        showPen: true,
      },
      {
        title: 'RESET',
        narration:
          'Control your attention and you control your life. Try a twenty-four hour focus reset tomorrow and feel your mind come alive again.',
        headline: 'Your Attention Is Your Most Valuable Currency.',
        highlightWord: 'Attention',
        highlightStyle: 'marker',
        subpoints: ['Reclaim one focused hour today'],
        illustration: 'target',
        layout: 'big-quote',
        accentColor: '#EA580C',
        duration: 4.6,
        sketchDuration: 0.58,
        camera: 'zoom-out',
        transition: 'fade',
        showPen: true,
      },
    ],
  },
];

// --- Smart Offline Story Prompt -> Storyboard Generator ---

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'your', 'about', 'into', 'how',
  'why', 'what', 'when', 'where', 'they', 'their', 'them', 'have', 'will', 'just', 'like',
  'make', 'more', 'most', 'only', 'very', 'every', 'than', 'then', 'does', 'dont', 'cant',
  'video', 'story', 'prompt', 'explain', 'tell', 'create', 'almost', 'everything', 'style',
  'people', 'things', 'really', 'actually', 'because', 'would', 'could', 'should',
]);

function pickHighlightWord(headline: string): string {
  const words = headline
    .replace(/[^a-zA-Z0-9%$₹\s-]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return '';
  // Prefer numbers/percentages or impactful content words
  const numeric = words.find((w) => /\d/.test(w));
  if (numeric) return numeric;
  const candidates = words.filter((w) => w.length >= 4 && !STOP_WORDS.has(w.toLowerCase()));
  if (candidates.length > 0) {
    // Pick longest / punchiest word near the middle-end
    return candidates.sort((a, b) => b.length - a.length)[0];
  }
  return words[words.length - 1];
}

function titleCase(str: string): string {
  const minor = new Set(['a', 'an', 'the', 'of', 'in', 'to', 'for', 'and', 'or', 'on', 'by', 'is', 'vs']);
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((word, idx) => {
      const lower = word.toLowerCase();
      if (idx > 0 && minor.has(lower)) return lower;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function estimateDuration(text: string, pacing: 'snappy' | 'balanced' | 'calm'): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const wps = pacing === 'snappy' ? 3.1 : pacing === 'calm' ? 2.1 : 2.6;
  return Number(Math.max(3.4, Math.min(8.5, words / wps + 0.9)).toFixed(1));
}

function extractTopicSubject(prompt: string): string {
  const cleaned = prompt
    .replace(/^(make|create|write|generate|explain|tell me|a video about|story about|video on)\s+/i, '')
    .replace(/\s+(like|in the style of)\s+almost everything.*$/i, '')
    .replace(/[.?!]+$/, '')
    .trim();
  return cleaned.length > 4 ? cleaned : 'Mastering Your Focus & Growth';
}

function extractHeadlineFromSentence(sentence: string): string {
  const clean = sentence.replace(/^(\d+[\).\s-]+|step\s+\d+[:\s-]+|pillar\s+\d+[:\s-]+)/i, '').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= 8) return titleCase(clean.replace(/[.?!]+$/, ''));
  // Take first clause if separated by comma/colon/dash
  const clause = clean.split(/[:—–,;]/)[0].trim();
  if (clause.split(/\s+/).length >= 3 && clause.split(/\s+/).length <= 9) {
    return titleCase(clause);
  }
  return titleCase(words.slice(0, 7).join(' '));
}

export interface GenerateOptions {
  prompt: string;
  theme: ThemeId;
  aspectRatio: AspectRatio;
  pacing: 'snappy' | 'balanced' | 'calm';
  sceneCount?: number;
  aiSettings?: AISettings;
}

/**
 * Generates a full Almost-Everything style storyboard either via optional AI provider
 * (Gemini / OpenAI) or the zero-key smart offline Story Director.
 */
export async function generateStoryboardFromPrompt(
  options: GenerateOptions
): Promise<{ name: string; scenes: Scene[]; usedAI: boolean; aiError?: string }> {
  const { prompt, theme, pacing, aiSettings } = options;
  const palette = THEMES[theme] || THEMES.whiteboard;

  // Attempt optional AI Director if configured with a key
  if (aiSettings && aiSettings.provider !== 'offline' && aiSettings.apiKey.trim().length > 6) {
    try {
      const aiResult = await generateWithAI(prompt, theme, pacing, options.sceneCount || 7, aiSettings);
      return { ...aiResult, usedAI: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI request failed';
      const fallback = generateOfflineStoryboard(prompt, theme, pacing, options.sceneCount || 7);
      return { ...fallback, usedAI: false, aiError: `${msg} — fell back to Built-in Story Director.` };
    }
  }

  const offline = generateOfflineStoryboard(prompt, theme, pacing, options.sceneCount || 7);
  return { ...offline, usedAI: false };
}

function generateOfflineStoryboard(
  prompt: string,
  theme: ThemeId,
  pacing: 'snappy' | 'balanced' | 'calm',
  targetScenes: number
): { name: string; scenes: Scene[] } {
  const palette = THEMES[theme] || THEMES.whiteboard;
  const swatches = palette.accentSwatches;
  const trimmed = prompt.trim();

  // Check if the user pasted a multi-sentence script (>= 3 sentences or >= 3 lines)
  const rawSentences = trimmed
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?])\s+/))
    .map((s) => s.trim())
    .filter((s) => s.length > 6);

  // If user asked for many visuals (e.g., 75-200) on a script, also split long sentences at clause breaks
  const rawSegments =
    rawSentences.length >= 3 && targetScenes > rawSentences.length
      ? rawSentences.flatMap((s) =>
          s.length > 55
            ? s
                .split(/(?:,|;|\s+—\s+|\s+-\s+|\s+because\s+|\s+while\s+|\s+and\s+)/i)
                .map((p) => p.trim())
                .filter((p) => p.length > 10)
            : [s]
        )
      : rawSentences;

  if (rawSegments.length >= 3 && rawSegments.length >= Math.min(targetScenes, 4)) {
    // Support up to 200 visual scenes from long pasted scripts!
    const grouped: string[] = [];
    const maxScenes = Math.min(200, Math.max(4, targetScenes));
    const perScene = Math.max(1, Math.ceil(rawSegments.length / maxScenes));
    for (let i = 0; i < rawSegments.length; i += perScene) {
      grouped.push(rawSegments.slice(i, i + perScene).join(' '));
    }

    const layouts: SceneLayout[] = [
      'hook-slam',
      'sketch-left',
      'pillar-card',
      'sketch-right',
      'split-compare',
      'pillar-card',
      'growth-chart',
      'sketch-left',
      'center-stage',
      'big-quote',
    ];
    const cameras: CameraMotion[] = ['zoom-in', 'pan-right', 'float', 'pan-left', 'zoom-in', 'zoom-out'];
    const transitions: TransitionType[] = ['none', 'wipe-right', 'slide-left', 'fade', 'wipe-right'];
    const hlStyles: HighlightStyle[] = ['marker', 'underline', 'circle', 'pill'];

    const recentQueue: string[] = [];
    const recentSet = new Set<string>();
    const trackIllus = (id: string) => {
      recentQueue.push(id);
      recentSet.add(id);
      if (recentQueue.length > 70) {
        const oldest = recentQueue.shift();
        if (oldest && !recentQueue.includes(oldest)) recentSet.delete(oldest);
      }
    };

    const scenes: Scene[] = grouped.map((narration, idx) => {
      const isFirst = idx === 0;
      const isLast = idx === grouped.length - 1;
      const lower = narration.toLowerCase();
      let layout: SceneLayout = layouts[idx % layouts.length];
      if (isFirst) layout = 'hook-slam';
      else if (isLast) layout = 'big-quote';
      else if (lower.includes(' vs ') || lower.includes('versus') || lower.includes('instead of')) {
        layout = 'split-compare';
      } else if (lower.includes('compound') || lower.includes('growth') || lower.includes('%') || lower.includes('year')) {
        layout = 'growth-chart';
      }

      const headline = extractHeadlineFromSentence(narration);
      const highlightWord = pickHighlightWord(headline);
      const subParts = narration
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 6);

      const stepMatch = narration.match(/(?:step|pillar|rule|habit|tip)\s*#?(\d+)/i);
      const chapterNum = stepMatch
        ? stepMatch[1].padStart(2, '0')
        : layout === 'pillar-card'
        ? String(idx).padStart(2, '0')
        : undefined;

      const illustration = matchIllustrationForText(narration, idx, recentSet);
      trackIllus(illustration);

      return {
        id: makeId('sc'),
        title: isFirst
          ? 'THE HOOK'
          : isLast
          ? 'TAKEAWAY'
          : chapterNum
          ? `PILLAR ${chapterNum}`
          : `SCENE ${String(idx + 1).padStart(2, '0')}`,
        chapterNumber: chapterNum,
        narration,
        headline,
        highlightWord,
        highlightStyle: hlStyles[idx % hlStyles.length],
        subpoints:
          layout === 'sketch-left' || layout === 'sketch-right' || layout === 'pillar-card'
            ? subParts.slice(0, 3)
            : layout === 'big-quote'
            ? ['Reflect and apply this today']
            : [],
        compareLeft:
          layout === 'split-compare'
            ? { label: 'Old Pattern', points: ['Reactive choices', 'Short-term comfort', 'Stuck in cycles'] }
            : undefined,
        compareRight:
          layout === 'split-compare'
            ? { label: 'New System', points: ['Clear intention', 'Daily consistency', 'Compounding wins'] }
            : undefined,
        chartPoints:
          layout === 'growth-chart'
            ? [
                { label: 'Start', value: 12 },
                { label: 'Month 1', value: 24 },
                { label: 'Month 3', value: 46 },
                { label: 'Month 6', value: 74 },
                { label: 'Year 1', value: 100 },
              ]
            : undefined,
        illustration,
        layout,
        accentColor: swatches[idx % swatches.length],
        duration: estimateDuration(narration, pacing),
        sketchDuration: pacing === 'snappy' ? 0.52 : pacing === 'calm' ? 0.68 : 0.58,
        camera: cameras[idx % cameras.length],
        transition: isFirst ? 'none' : transitions[idx % transitions.length],
        showPen: layout !== 'split-compare' && layout !== 'growth-chart',
      };
    });

    // If user explicitly requested 75-200 visuals on a shorter pasted script, enrich with complementary topic visuals up to targetScenes
    if (scenes.length < targetScenes && targetScenes >= 15) {
      const subject = extractTopicSubject(trimmed);
      const extra = buildLongFormTopicScenes({
        subject,
        subjectTitle: titleCase(subject),
        theme,
        pacing,
        targetScenes: targetScenes - scenes.length + 2,
        makeId,
        pickHighlightWord,
        estimateDuration,
      }).slice(1, targetScenes - scenes.length + 1);
      scenes.splice(scenes.length - 1, 0, ...extra);
    }

    const firstHeadline = scenes[0]?.headline || 'Custom Story';
    return { name: firstHeadline.slice(0, 48), scenes };
  }

  // Short topic prompt -> expand into 4 to 200 cohesive, fresh Almost-Everything visuals!
  const subject = extractTopicSubject(trimmed);
  const subjectTitle = titleCase(subject);
  const scenes = buildLongFormTopicScenes({
    subject,
    subjectTitle,
    theme,
    pacing,
    targetScenes,
    makeId,
    pickHighlightWord,
    estimateDuration,
  });

  return {
    name: subjectTitle.slice(0, 52),
    scenes,
  };
}

// --- Optional AI Director (Gemini or OpenAI-compatible API) ---

async function generateWithAI(
  prompt: string,
  theme: ThemeId,
  pacing: 'snappy' | 'balanced' | 'calm',
  sceneCount: number,
  aiSettings: AISettings
): Promise<{ name: string; scenes: Scene[] }> {
  const palette = THEMES[theme] || THEMES.whiteboard;
  const availableIllustrations = Object.keys(ILLUSTRATIONS).filter((k) => k !== 'none');

  const systemInstruction = `You are a video director for the YouTube channel "Almost Everything" (clean hand-drawn sketch & kinetic typography self-improvement explainers).
Return ONLY valid JSON matching this schema:
{
  "name": "Short Video Title",
  "scenes": [
    {
      "title": "THE HOOK" | "PILLAR 01" | "THE SHIFT" | "TAKEAWAY",
      "chapterNumber": "01" (optional),
      "narration": "1-2 spoken sentences (15-28 words)",
      "headline": "Punchy 4-8 word headline",
      "highlightWord": "1-2 word keyword inside headline",
      "highlightStyle": "marker" | "underline" | "circle" | "pill",
      "subpoints": ["Short bullet 1", "Short bullet 2"],
      "compareLeft": {"label": "Old", "points": ["a", "b", "c"]} (only for split-compare),
      "compareRight": {"label": "New", "points": ["a", "b", "c"]} (only for split-compare),
      "chartPoints": [{"label":"Day 1","value":10},{"label":"Day 90","value":45},{"label":"Year 1","value":100}] (only for growth-chart),
      "illustration": one of [${availableIllustrations.join(', ')}],
      "layout": "hook-slam" | "sketch-left" | "sketch-right" | "center-stage" | "pillar-card" | "split-compare" | "big-quote" | "growth-chart",
      "camera": "zoom-in" | "zoom-out" | "pan-left" | "pan-right" | "float" | "none",
      "transition": "none" | "fade" | "wipe-right" | "slide-left" | "zoom-in"
    }
  ]
}
Create exactly ${sceneCount} engaging retention-paced scenes starting with hook-slam and ending with big-quote.`;

  let rawText = '';

  if (aiSettings.provider === 'gemini') {
    const model = aiSettings.model || 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(aiSettings.apiKey.trim())}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemInstruction}\n\nStory Prompt:\n${prompt}` }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.7,
        },
      }),
    });
    if (!res.ok) {
      throw new Error(`Gemini API HTTP ${res.status}`);
    }
    const data = await res.json();
    rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } else {
    const base = (aiSettings.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiSettings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: aiSettings.model || 'gpt-4o-mini',
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: `Story Prompt:\n${prompt}` },
        ],
        temperature: 0.7,
      }),
    });
    if (!res.ok) {
      throw new Error(`OpenAI API HTTP ${res.status}`);
    }
    const data = await res.json();
    rawText = data?.choices?.[0]?.message?.content || '';
  }

  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Invalid JSON returned by AI');
  const parsed = JSON.parse(jsonMatch[0]);
  if (!Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
    throw new Error('AI returned empty scenes');
  }

  const validLayouts: SceneLayout[] = [
    'hook-slam',
    'sketch-left',
    'sketch-right',
    'center-stage',
    'pillar-card',
    'split-compare',
    'big-quote',
    'growth-chart',
  ];

  const scenes: Scene[] = parsed.scenes.map((s: Record<string, unknown>, idx: number) => {
    const narration = String(s.narration || '');
    const headline = String(s.headline || 'Key Insight');
    const layout = validLayouts.includes(s.layout as SceneLayout)
      ? (s.layout as SceneLayout)
      : idx === 0
      ? 'hook-slam'
      : 'sketch-left';
    const illusCandidate = String(s.illustration || '') as IllustrationId;
    const illustration = ILLUSTRATIONS[illusCandidate]
      ? illusCandidate
      : matchIllustrationForText(`${headline} ${narration}`, idx);

    return {
      id: makeId('sc'),
      title: String(s.title || `SCENE ${idx + 1}`),
      chapterNumber: s.chapterNumber ? String(s.chapterNumber) : undefined,
      narration,
      headline,
      highlightWord: String(s.highlightWord || pickHighlightWord(headline)),
      highlightStyle: (['marker', 'underline', 'circle', 'pill'].includes(String(s.highlightStyle))
        ? s.highlightStyle
        : 'marker') as HighlightStyle,
      subpoints: Array.isArray(s.subpoints) ? s.subpoints.map(String).slice(0, 4) : [],
      compareLeft: s.compareLeft as Scene['compareLeft'],
      compareRight: s.compareRight as Scene['compareRight'],
      chartPoints: s.chartPoints as Scene['chartPoints'],
      illustration,
      layout,
      accentColor: palette.accentSwatches[idx % palette.accentSwatches.length],
      duration: estimateDuration(narration, pacing),
      sketchDuration: pacing === 'snappy' ? 0.52 : pacing === 'calm' ? 0.68 : 0.58,
      camera: (['none', 'zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'float'].includes(String(s.camera))
        ? s.camera
        : 'zoom-in') as CameraMotion,
      transition: (idx === 0
        ? 'none'
        : ['fade', 'wipe-right', 'slide-left', 'zoom-in', 'none'].includes(String(s.transition))
        ? s.transition
        : 'wipe-right') as TransitionType,
      showPen: layout !== 'split-compare' && layout !== 'growth-chart',
    };
  });

  return {
    name: String(parsed.name || 'AI Storyboard'),
    scenes,
  };
}

export function createInitialProject(): StoryProject {
  const tpl = STARTER_TEMPLATES[0];
  return {
    id: makeId('proj'),
    name: tpl.title,
    prompt: tpl.prompt,
    theme: tpl.theme,
    aspectRatio: '16:9',
    showCaptions: true,
    captionStyle: 'highlight-pop',
    handBoil: true,
    paperTexture: true,
    scenes: tpl.scenes.map((s) => ({ ...s, id: makeId('sc') })),
    audio: {
      voiceoverVolume: 1.0,
      musicVolume: 0,
      useProceduralMusic: false,
      musicMood: 'none',
      enableSfx: false,
      enableTtsPreview: false,
      ttsRate: 1.02,
    },
    updatedAt: Date.now(),
  };
}

/**
 * Applies a natural-language follow-up prompt to edit or continue the current story video.
 * Supports style/theme changes, pacing/format tweaks, scene edits, and continuing the story with new scenes.
 */
export async function applyFollowUpPrompt(
  project: StoryProject,
  selectedSceneId: string | null,
  instruction: string,
  aiSettings?: AISettings
): Promise<{ project: StoryProject; summary: string; focusSceneId?: string }> {
  const text = instruction.trim();
  const lower = text.toLowerCase();
  let next: StoryProject = {
    ...project,
    scenes: project.scenes.map((s) => ({ ...s })),
    audio: { ...project.audio },
  };
  const changes: string[] = [];

  // 1. Theme switches
  if (/\b(dark|black|night|chalk)\b/.test(lower)) {
    const pal = THEMES['dark-minimal'];
    next.theme = 'dark-minimal';
    next.scenes = next.scenes.map((s, i) => ({
      ...s,
      accentColor: pal.accentSwatches[i % pal.accentSwatches.length],
    }));
    changes.push('switched to Dark Minimalist theme');
  } else if (/\b(notebook|sketchbook|cream|paper)\b/.test(lower)) {
    const pal = THEMES.notebook;
    next.theme = 'notebook';
    next.scenes = next.scenes.map((s, i) => ({
      ...s,
      accentColor: pal.accentSwatches[i % pal.accentSwatches.length],
    }));
    changes.push('switched to Warm Sketchbook theme');
  } else if (/\b(whiteboard|white|clean)\b/.test(lower)) {
    const pal = THEMES.whiteboard;
    next.theme = 'whiteboard';
    next.scenes = next.scenes.map((s, i) => ({
      ...s,
      accentColor: pal.accentSwatches[i % pal.accentSwatches.length],
    }));
    changes.push('switched to Classic Whiteboard theme');
  } else if (/\b(kraft|parchment|editorial)\b/.test(lower)) {
    const pal = THEMES['editorial-kraft'];
    next.theme = 'editorial-kraft';
    next.scenes = next.scenes.map((s, i) => ({
      ...s,
      accentColor: pal.accentSwatches[i % pal.accentSwatches.length],
    }));
    changes.push('switched to Editorial Parchment theme');
  }

  // 2. Aspect ratio switches
  if (/\b(9:16|vertical|shorts?|reels?|tiktok)\b/.test(lower)) {
    next.aspectRatio = '9:16';
    changes.push('switched format to 9:16 Shorts/Reels');
  } else if (/\b(16:9|landscape|widescreen|youtube)\b/.test(lower)) {
    next.aspectRatio = '16:9';
    changes.push('switched format to 16:9 YouTube');
  }

  // 3. Pacing adjustments
  if (/\b(faster|snappier|snappy|quicker|short(er)?)\b/.test(lower)) {
    next.scenes = next.scenes.map((s) => ({
      ...s,
      duration: Math.max(2.6, Number((s.duration * 0.82).toFixed(1))),
      sketchDuration: 0.48,
    }));
    changes.push('made pacing snappier');
  } else if (/\b(slower|calmer|calm|longer|relax)\b/.test(lower)) {
    next.scenes = next.scenes.map((s) => ({
      ...s,
      duration: Math.min(10, Number((s.duration * 1.22).toFixed(1))),
      sketchDuration: 0.68,
    }));
    changes.push('slowed down scene pacing');
  }

  // 4. Caption & pen toggles
  if (/\b(hide|remove|no)\s+captions?\b/.test(lower)) {
    next.showCaptions = false;
    changes.push('hid captions');
  } else if (/\b(show|enable|add)\s+captions?\b/.test(lower)) {
    next.showCaptions = true;
    changes.push('enabled captions');
  }
  if (/\b(hide|remove|no)\s+pen\b/.test(lower)) {
    next.scenes = next.scenes.map((s) => ({ ...s, showPen: false }));
    changes.push('hid drawing pen');
  }

  // 5. Continue story / add new scenes if prompt asks to continue/add OR has substantive story content
  const wantsContinue =
    changes.length === 0 ||
    /\b(continue|add|append|next|more|extend|scene|chapter|pillar|part|about|ending|outro|hook|compare|chart)\b/.test(
      lower
    );

  let focusSceneId: string | undefined;

  if (wantsContinue) {
    const countMatch = lower.match(/\b(\d{1,3})\s*(more\s+)?(visuals?|scenes?|steps?|pillars?|parts?)\b/);
    const addCount = countMatch ? Math.max(1, Math.min(120, Number(countMatch[1]))) : 3;
    const palette = THEMES[next.theme] || THEMES.whiteboard;
    const startIdx = next.scenes.length;

    const generated = await generateStoryboardFromPrompt({
      prompt: `Continue this story "${next.name}". Context from last scene: "${
        next.scenes[next.scenes.length - 1]?.narration || next.prompt
      }". Follow-up direction: ${text}`,
      theme: next.theme,
      aspectRatio: next.aspectRatio,
      pacing: 'balanced',
      sceneCount: Math.max(4, addCount + 2),
      aiSettings,
    });

    // Pick the freshest continuation scenes (skip generic hook if appending)
    const freshRaw =
      generated.scenes.length > addCount
        ? generated.scenes.slice(1, 1 + addCount)
        : generated.scenes.slice(0, addCount);

    const appended: Scene[] = freshRaw.map((sc, i) => {
      const globalNum = startIdx + i + 1;
      const chapStr = String(globalNum).padStart(2, '0');
      const wantsChart = /\b(chart|graph|growth|compound)\b/.test(lower);
      const wantsCompare = /\b(compare|vs|versus|before)\b/.test(lower);
      const layout: SceneLayout = wantsChart
        ? 'growth-chart'
        : wantsCompare
        ? 'split-compare'
        : sc.layout === 'hook-slam'
        ? 'pillar-card'
        : sc.layout;

      return {
        ...sc,
        id: makeId('sc'),
        title: sc.title === 'THE HOOK' ? `PART ${chapStr}` : sc.title,
        chapterNumber: layout === 'pillar-card' ? chapStr : sc.chapterNumber,
        layout,
        accentColor: palette.accentSwatches[(startIdx + i) % palette.accentSwatches.length],
        transition: 'wipe-right',
      };
    });

    next.scenes = [...next.scenes, ...appended];
    next.prompt = `${next.prompt}\n+ ${text}`;
    focusSceneId = appended[0]?.id;
    changes.push(`added ${appended.length} continuation scene${appended.length > 1 ? 's' : ''}`);
  } else if (selectedSceneId) {
    focusSceneId = selectedSceneId;
  }

  return {
    project: next,
    summary: `Applied prompt: ${changes.join(', ')}.`,
    focusSceneId,
  };
}

