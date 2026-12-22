import {
  CameraMotion,
  HighlightStyle,
  Scene,
  SceneLayout,
  ThemeId,
  TransitionType,
} from '../types/story';
import { matchIllustrationForText } from './illustrations';
import { THEMES } from './themes';

interface BeatTemplate {
  chapter: string;
  chapterNum?: string;
  headline: (subject: string, title: string) => string;
  narration: (subject: string, title: string) => string;
  subpoints?: (subject: string) => string[];
  layout: SceneLayout;
  illusHint: string;
  highlightHint?: string;
  compareLeft?: { label: string; points: string[] };
  compareRight?: { label: string; points: string[] };
  chartPoints?: { label: string; value: number }[];
}

function buildMasterBeatPool(): BeatTemplate[] {
  const pool: BeatTemplate[] = [
    // ACT 1: HOOK & CURIOSITY
    {
      chapter: 'THE HOOK',
      headline: (_s, t) => `The Hidden Truth About ${t}`,
      narration: (s) => `Most people approach ${s} completely backwards, and it quietly costs them years of wasted potential.`,
      layout: 'hook-slam',
      illusHint: 'iceberg hidden truth',
    },
    {
      chapter: 'WAKE UP',
      headline: () => 'Why 90% Stay Stuck Doing Everything Right',
      narration: (s) => `On paper, you follow every common rule about ${s}—yet the real breakthrough never seems to arrive.`,
      subpoints: () => ['Hard effort without direction creates exhaustion', 'Common advice only builds average outcomes'],
      layout: 'sketch-left',
      illusHint: 'crowd 90% stand out',
    },
    {
      chapter: 'THE REAL COST',
      headline: () => 'Every Quiet Year Compounds Either For or Against You',
      narration: (s) => `Ignoring how ${s} truly works is never neutral; every month either builds your freedom or tightens the cage.`,
      subpoints: () => ['Time passes regardless of whether you act', 'Small blind spots grow silently every quarter'],
      layout: 'sketch-right',
      illusHint: 'hourglass time urgency',
    },
    {
      chapter: 'THE PROMISE',
      headline: (_s, t) => `A Complete Visual Blueprint for ${t}`,
      narration: (s) => `In this story, we will break down the hidden psychology, core laws, and daily systems to master ${s}.`,
      layout: 'center-stage',
      illusHint: 'blueprint plan roadmap',
    },
    {
      chapter: 'THE ICEBERG',
      headline: () => 'What You See Is Only 10% of the Story',
      narration: () => 'People obsess over surface tips while ignoring the ninety percent operating silently underneath their daily habits.',
      subpoints: () => ['Surface hacks fade in 72 hours', 'Deep systems reshape your identity permanently'],
      layout: 'sketch-left',
      illusHint: 'iceberg subconscious deep',
    },

    // ACT 2: THE INVISIBLE TRAP & PSYCHOLOGY
    {
      chapter: 'TRAP 01',
      chapterNum: '01',
      headline: () => 'The Willpower Illusion Always Breaks Down',
      narration: () => 'Relying on raw motivation works on Monday morning, but by Thursday evening decision fatigue wins every single time.',
      subpoints: () => ['Willpower is a finite daily battery', 'Winners design environments that need zero willpower'],
      layout: 'pillar-card',
      illusHint: 'battery low drain',
    },
    {
      chapter: 'BRAIN SCIENCE',
      headline: () => 'Your Brain Is Wired for Comfort, Not Growth',
      narration: (s) => `When you attempt ${s}, your survival brain treats discomfort like danger and whispers excuses to quit.`,
      subpoints: () => ['Comfort feels safe today and expensive tomorrow', 'Friction makes the brain retreat to old loops'],
      layout: 'sketch-right',
      illusHint: 'brain gears psychology',
    },
    {
      chapter: 'DOPAMINE LOOP',
      headline: () => 'Cheap Distractions Hijack Your Focus Baseline',
      narration: () => 'Endless scrolling floods your brain with instant novelty until meaningful deep work feels painfully slow.',
      subpoints: () => ['Every notification resets deep concentration', 'Protect your attention like your most precious asset'],
      layout: 'sketch-left',
      illusHint: 'phone distraction scroll',
    },
    {
      chapter: 'BLIND SPOTS',
      headline: () => 'Invisible Loops Keep Running on Autopilot',
      narration: () => 'Over forty percent of what you do today is not a conscious choice—it is an automated script from years ago.',
      layout: 'center-stage',
      illusHint: 'spiral loop cycle',
    },
    {
      chapter: 'THE CAGE',
      headline: () => 'Running Faster Inside the Wrong System',
      narration: (s) => `Working twice as hard inside a broken model of ${s} only leaves you tired in the exact same place.`,
      subpoints: () => ['Motion is not the same as real progress', 'Check the ladder is leaning against the right wall'],
      layout: 'sketch-right',
      illusHint: 'salary trap cage',
    },
    {
      chapter: 'COMPARE',
      headline: () => 'Busy Activity vs High-Leverage Progress',
      narration: () => 'Notice the stark gap between feeling busy all day and moving the few levers that actually transform outcomes.',
      layout: 'split-compare',
      illusHint: 'balance scale compare',
      compareLeft: {
        label: 'Busy Trap',
        points: ['Reactive to every notification', 'Chasing urgent low-value tasks', 'Exhausted with linear output'],
      },
      compareRight: {
        label: 'Leverage System',
        points: ['Protected morning creation block', 'Focused on vital 20% priorities', 'Calm compounding progress'],
      },
    },
    {
      chapter: 'OVERLOAD',
      headline: () => 'Multitasking Splits Your Power Into Fragments',
      narration: () => 'Trying to juggle five big goals at once guarantees that none of them ever cross the tipping point.',
      subpoints: () => ['Context switching burns 20+ minutes per interruption', 'Single-tasking multiplies clarity and speed'],
      layout: 'sketch-left',
      illusHint: 'juggler multitask chaos',
    },
    {
      chapter: 'EMOTION VS LOGIC',
      headline: () => 'Short-Term Feelings Defeat Long-Term Plans',
      narration: () => 'We know what to do logically, yet we act emotionally—which is why systems must beat moods.',
      layout: 'center-stage',
      illusHint: 'heart brain emotion logic',
    },
    {
      chapter: 'THE MIRROR',
      headline: () => 'Honest Self-Audit Is Where Change Begins',
      narration: (s) => `Before fixing ${s}, look clearly in the mirror and track where your hours, energy, and money actually go.`,
      subpoints: () => ['What gets measured gets improved automatically', 'Replace guilt with curious observation'],
      layout: 'sketch-right',
      illusHint: 'person mirror self awareness',
    },
    {
      chapter: 'THE VALLEY',
      headline: () => 'Why Most People Quit in Week Three',
      narration: () => 'Early effort builds underground roots before visible results appear—so impatient minds give up right before lift-off.',
      layout: 'sketch-left',
      illusHint: 'growing tree roots patience',
    },

    // ACT 3: PARADIGM SHIFTS & MENTAL MODELS
    {
      chapter: 'THE SHIFT',
      headline: () => 'Stop Chasing Outcomes—Engineer Systems',
      narration: () => 'Goals tell you the direction, but daily systems are the actual engine that carries you there.',
      layout: 'pillar-card',
      chapterNum: '02',
      illusHint: 'workflow nodes system',
    },
    {
      chapter: '80/20 LAW',
      headline: () => 'Filter Out Noise to Find the Vital 20%',
      narration: (s) => `In ${s}, roughly eighty percent of breakthroughs come from just twenty percent of focused actions.`,
      subpoints: () => ['Identify the 2 needle-moving habits first', 'Ruthlessly cut busywork that looks productive'],
      layout: 'sketch-right',
      illusHint: 'filter funnel 80/20',
    },
    {
      chapter: 'LEVERAGE',
      headline: () => 'Multiply Output With Smart Leverage',
      narration: () => 'A small force applied at the right fulcrum moves mountains that brute strength could never budge.',
      layout: 'center-stage',
      illusHint: 'lever fulcrum multiply',
    },
    {
      chapter: 'DOMINO EFFECT',
      headline: () => 'Knock Down One Keystone Domino First',
      narration: () => 'One tiny keystone habit triggers a chain reaction that upgrades your sleep, energy, focus, and confidence.',
      subpoints: () => ['Focus all energy on tipping the first domino', 'Momentum makes the next ten habits easier'],
      layout: 'sketch-left',
      illusHint: 'domino effect momentum',
    },
    {
      chapter: 'PRISM MODEL',
      headline: () => 'Reframe Obstacles Through Better Mental Models',
      narration: () => 'Change the lens you look through and the exact same problem reveals an unexpected advantage.',
      layout: 'sketch-right',
      illusHint: 'prism light mental models',
    },
    {
      chapter: 'FIRST PRINCIPLES',
      headline: () => 'Question Every Inherited Assumption',
      narration: (s) => `Strip ${s} down to fundamental truths instead of blindly copying what tired crowds repeat.`,
      subpoints: () => ['Ask "why" three layers deeper than normal', 'Build from clear facts rather than social pressure'],
      layout: 'sketch-left',
      illusHint: 'magnifying glass audit',
    },
    {
      chapter: 'INVERSION',
      headline: () => 'Invert the Problem: Avoid Stupid Mistakes First',
      narration: () => 'You do not need genius moves to win—simply eliminating the top five self-sabotaging mistakes puts you ahead of most people.',
      layout: 'center-stage',
      illusHint: 'warning alert mistake',
    },
    {
      chapter: 'CHESS THINKING',
      headline: () => 'Think Three Moves Ahead of Impulse',
      narration: () => 'Ask not just how a choice feels in ten minutes, but what it creates in ten months and ten years.',
      subpoints: () => ['First-order comfort creates second-order regret', 'First-order discipline creates second-order freedom'],
      layout: 'sketch-right',
      illusHint: 'chess king strategy',
    },
    {
      chapter: 'DIVERGENCE',
      headline: () => 'Tiny Daily Choices Create Massive 5-Year Gaps',
      narration: () => 'Today a 1% improvement looks identical to a 1% decline—five years later, they live in two completely different worlds.',
      layout: 'sketch-left',
      illusHint: 'arrows split diverge',
    },
    {
      chapter: 'GROWTH CURVE',
      headline: () => 'How Compounding Quietly Bends Upward',
      narration: () => 'Watch how flat the curve looks early on before compounding takes over and turns steady reps into exponential results.',
      layout: 'growth-chart',
      illusHint: 'compound curve growth',
      chartPoints: [
        { label: 'Month 1', value: 8 },
        { label: 'Month 3', value: 18 },
        { label: 'Month 6', value: 36 },
        { label: 'Year 1', value: 64 },
        { label: 'Year 2', value: 100 },
      ],
    },

    // ACT 4: DEEP PILLARS & PRACTICAL FRAMEWORKS
    {
      chapter: 'PILLAR 01',
      chapterNum: '01',
      headline: () => 'Shrink the Starting Step to Under 2 Minutes',
      narration: () => 'When a task feels intimidating, your brain procrastinates. Shrink day one until starting feels almost ridiculously easy.',
      subpoints: () => ['Lower the entry bar, never the long-term standard', 'Showing up daily beats occasional heroics'],
      layout: 'pillar-card',
      illusHint: 'stopwatch 2 minute rule',
    },
    {
      chapter: 'PILLAR 02',
      chapterNum: '02',
      headline: () => 'Design Your Environment for Automatic Wins',
      narration: () => 'Put good triggers in plain sight and bury distractions three steps away so good choices become the default.',
      subpoints: () => ['Keep your phone in another room during focus blocks', 'Prepare tomorrow’s desk before going to sleep'],
      layout: 'sketch-left',
      illusHint: 'deep work desk workspace',
    },
    {
      chapter: 'PILLAR 03',
      chapterNum: '03',
      headline: () => 'Protect Your First 60 Minutes Every Morning',
      narration: () => 'Before opening messages or feeds, give your freshest morning brain to your single highest-value craft.',
      subpoints: () => ['Create before you consume each morning', 'Win the first hour and the whole day follows'],
      layout: 'sketch-right',
      illusHint: 'sunrise morning routine',
    },
    {
      chapter: 'PILLAR 04',
      chapterNum: '04',
      headline: () => 'Lock In 25-Minute Distraction-Free Sprints',
      narration: () => 'Two focused sprints of uninterrupted attention outperform eight fragmented hours of half-awake multitasking.',
      layout: 'center-stage',
      illusHint: 'pomodoro timer sprint',
    },
    {
      chapter: 'PILLAR 05',
      chapterNum: '05',
      headline: () => 'Never Break the Chain Two Days in a Row',
      narration: () => 'Missing once is an accident; missing twice is the start of a new habit. Protect your recovery bounce.',
      subpoints: () => ['Allow imperfect 10-minute minimum days', 'Keep your visual calendar streak alive'],
      layout: 'pillar-card',
      illusHint: 'calendar streak daily',
    },
    {
      chapter: 'PILLAR 06',
      chapterNum: '06',
      headline: () => 'Stack Rare High-Value Skills Every Quarter',
      narration: (s) => `Pair ${s} with clear communication, systems design, and consistent execution to become genuinely irreplaceable.`,
      subpoints: () => ['Learn 30 minutes daily from timeless books', 'Apply every lesson within 24 hours'],
      layout: 'sketch-left',
      illusHint: 'stairs up progress',
    },
    {
      chapter: 'PILLAR 07',
      chapterNum: '07',
      headline: () => 'Track Weekly Scorecards, Not Daily Moods',
      narration: () => 'Emotions swing wildly day to day; a calm Sunday scorecard reveals the exact truth of your progress.',
      subpoints: () => ['Review 3 wins and 1 bottleneck every Sunday', 'Adjust the system without blaming yourself'],
      layout: 'sketch-right',
      illusHint: 'bar chart up measure',
    },
    {
      chapter: 'PILLAR 08',
      chapterNum: '08',
      headline: () => 'Build a Calm Margin of Safety First',
      narration: () => 'Desperation forces short-term decisions. Margin in your time and finances gives you patience to play the long game.',
      layout: 'center-stage',
      illusHint: 'piggy bank buffer',
    },
    {
      chapter: 'PILLAR 09',
      chapterNum: '09',
      headline: () => 'Turn Private Learning Into Public Proof',
      narration: (s) => `Document what you learn about ${s}. Sharing your work sharpens your thinking and attracts unexpected opportunities.`,
      subpoints: () => ['Teach one step behind where you stand today', 'Consistency builds trust faster than credentials'],
      layout: 'sketch-left',
      illusHint: 'paper plane publish share',
    },
    {
      chapter: 'PILLAR 10',
      chapterNum: '10',
      headline: () => 'Curate the Five Voices Shaping Your Mind',
      narration: () => 'Your standards quietly average out to the conversations, books, and peers you spend the most hours absorbing.',
      subpoints: () => ['Surround yourself with curious builders', 'Mute cynical noise that drains ambition'],
      layout: 'sketch-right',
      illusHint: 'team huddle community',
    },
    {
      chapter: 'PILLAR 11',
      chapterNum: '11',
      headline: () => 'Master Energy Before Managing Minutes',
      narration: () => 'Eight hours of deep sleep, hydration, and daily movement double the quality of every working hour you spend.',
      layout: 'pillar-card',
      illusHint: 'battery full energy',
    },
    {
      chapter: 'PILLAR 12',
      chapterNum: '12',
      headline: () => 'Embrace Quiet Boredom to Unlock Creativity',
      narration: () => 'When you stop filling every quiet minute with a screen, your mind finally connects dots into original breakthroughs.',
      subpoints: () => ['Take a 20-minute walk without headphones', 'Carry a small note for sudden insights'],
      layout: 'sketch-left',
      illusHint: 'person idea walk creative',
    },

    // ACT 5: EXECUTION, TOOLS & HABIT PROTOCOLS
    {
      chapter: 'HABIT LOOP',
      headline: () => 'Rewire Cue, Craving, Response, and Reward',
      narration: () => 'Every habit runs on a four-step neurological loop. Make good habits obvious, attractive, easy, and deeply satisfying.',
      layout: 'center-stage',
      illusHint: 'habit loop cycle',
    },
    {
      chapter: 'COMPARE',
      headline: () => 'Amateur Approach vs Professional Standard',
      narration: () => 'Amateurs wait for inspiration to strike; professionals show up on schedule and let action create inspiration.',
      layout: 'split-compare',
      illusHint: 'trophy mastery',
      compareLeft: {
        label: 'Amateur Pattern',
        points: ['Waits to feel motivated', 'Stops at first obstacle', 'Measures effort by moods'],
      },
      compareRight: {
        label: 'Pro Standard',
        points: ['Shows up on a fixed cue', 'Treats obstacles as data', 'Tracks weekly shipped reps'],
      },
    },
    {
      chapter: 'THE MATRIX',
      headline: () => 'Separate What Is Urgent From What Matters',
      narration: () => 'Urgent pings shout the loudest, while important long-term building waits quietly until you schedule it.',
      subpoints: () => ['Do important deep work first', 'Batch or automate shallow admin tasks'],
      layout: 'sketch-right',
      illusHint: 'quadrant matrix urgent important',
    },
    {
      chapter: 'DIGITAL DETOX',
      headline: () => 'Unplug on Purpose to Reclaim Deep Focus',
      narration: () => 'Schedule daily offline windows where notifications cannot interrupt your thinking or steal your calm.',
      layout: 'sketch-left',
      illusHint: 'wifi disconnect detox',
    },
    {
      chapter: 'WRITE IT DOWN',
      headline: () => 'Clarity Happens on Paper, Not in Your Head',
      narration: () => 'A foggy mind overthinks in circles; writing three clear priorities onto paper cuts anxiety in half instantly.',
      subpoints: () => ['Brain-dump worries before bed', 'Pick max 3 wins for tomorrow'],
      layout: 'sketch-right',
      illusHint: 'notebook pen write plan',
    },
    {
      chapter: 'CUT FRICTION',
      headline: () => 'Subtract Before You Add Anything New',
      narration: (s) => `Most people try to add ten new rules to ${s}, when real mastery comes from cutting the three things holding you back.`,
      layout: 'center-stage',
      illusHint: 'scissor cut simplify',
    },
    {
      chapter: 'AUTOMATE',
      headline: () => 'Put Repetitive Good Decisions on Autopilot',
      narration: () => 'Automate savings, calendar blocks, and recurring templates so your best behavior happens even on busy weeks.',
      subpoints: () => ['Make good decisions once instead of 365 times', 'Free mental bandwidth for creative judgment'],
      layout: 'sketch-left',
      illusHint: 'robot automate autopilot',
    },
    {
      chapter: 'THE FLYWHEEL',
      headline: () => 'Push Until the Flywheel Spins on Its Own',
      narration: () => 'The first ten pushes feel heavy and slow. Keep pushing—soon stored momentum carries your progress forward effortlessly.',
      layout: 'sketch-right',
      illusHint: 'flywheel spin momentum',
    },
    {
      chapter: 'DEEP WORK',
      headline: () => 'Enter Flow State With Clear Boundaries',
      narration: () => 'Close twenty tabs, put on instrumental sound or pure silence, and pour sixty minutes into one meaningful craft.',
      layout: 'center-stage',
      illusHint: 'headphones flow state',
    },
    {
      chapter: 'THE IKIGAI',
      headline: () => 'Align Curiosity, Skill, and Real-World Value',
      narration: (s) => `The sweetest spot in ${s} sits where genuine curiosity meets disciplined craft and problems people care about.`,
      layout: 'sketch-left',
      illusHint: 'venn diagram ikigai overlap',
    },

    // ACT 6: MISTAKES, RESILIENCE & LONG GAME
    {
      chapter: 'MISTAKE 01',
      headline: () => 'Perfectionism Is Just Fear Wearing a Suit',
      narration: () => 'Waiting for flawless conditions guarantees you never ship. Version one exists so version ten can become extraordinary.',
      subpoints: () => ['Done and improved beats perfect and imagined', 'Feedback only arrives after you start'],
      layout: 'sketch-right',
      illusHint: 'bomb procrastination delay',
    },
    {
      chapter: 'MISTAKE 02',
      headline: () => 'Never Compare Your Chapter 1 to Their Chapter 20',
      narration: () => 'Social feeds show everyone else’s highlight reel while you feel every messy draft behind the scenes.',
      layout: 'center-stage',
      illusHint: 'masks ego fake social',
    },
    {
      chapter: 'MISTAKE 03',
      headline: () => 'Stop Collecting Information Without Execution',
      narration: () => 'Reading ten summaries feels productive, yet one single hour of messy real-world practice teaches more than ten videos.',
      subpoints: () => ['Apply a 2-to-1 ratio of doing vs consuming', 'Turn notes directly into weekly experiments'],
      layout: 'sketch-left',
      illusHint: 'books stack read learn',
    },
    {
      chapter: 'RESILIENCE',
      headline: () => 'Weather Inevitable Storms Without Quitting',
      narration: () => 'Hard weeks are not proof you are failing—they are the exact tuition everyone pays on the road to mastery.',
      layout: 'sketch-right',
      illusHint: 'person umbrella storm crisis',
    },
    {
      chapter: 'THE BRIDGE',
      headline: () => 'Bridge Knowing and Doing With Daily Action',
      narration: (s) => `The widest canyon in ${s} is not ignorance—it is the quiet gap between knowing what works and doing it consistently.`,
      layout: 'center-stage',
      illusHint: 'bridge gap connect',
    },
    {
      chapter: 'PROGRESS DATA',
      headline: () => 'Small Compounding Wins Over 12 Months',
      narration: () => 'Look at what happens across four quarters when you refuse to abandon your system during quiet months.',
      layout: 'growth-chart',
      illusHint: 'stock chart up market',
      chartPoints: [
        { label: 'Q1', value: 14 },
        { label: 'Q2', value: 32 },
        { label: 'Q3', value: 62 },
        { label: 'Q4', value: 100 },
      ],
    },
    {
      chapter: 'UNLEARN',
      headline: () => 'Tear Up Scripts That No Longer Fit You',
      narration: () => 'Outgrowing old beliefs feels uncomfortable at first, yet shedding outdated scripts creates space for who you are becoming.',
      layout: 'sketch-left',
      illusHint: 'paper shredder unlearn myth',
    },
    {
      chapter: 'COURAGE',
      headline: () => 'Take Calculated Leaps With a Safety Net',
      narration: () => 'You never need reckless gambles—small asymmetric experiments cap your downside while keeping your upside wide open.',
      subpoints: () => ['Test ideas small before scaling big', 'Treat failed experiments as cheap tuition'],
      layout: 'sketch-right',
      illusHint: 'parachute safety leap',
    },
    {
      chapter: 'LONG VISION',
      headline: () => 'Zoom Out Ten Years to Silence Today’s Noise',
      narration: () => 'Most stressful distractions will not matter in five years; double down on skills and relationships that endure.',
      layout: 'center-stage',
      illusHint: 'person telescope vision future',
    },
    {
      chapter: 'QUIET CONFIDENCE',
      headline: () => 'Real Confidence Comes From Kept Promises',
      narration: () => 'Every tiny promise you keep to yourself casts a vote for a stronger, calmer, more capable identity.',
      subpoints: () => ['Self-trust is built in private daily reps', 'No applause needed when your standards are solid'],
      layout: 'sketch-left',
      illusHint: 'standing tall confidence',
    },

    // ACT 7: IDENTITY, TRANSFORMATION & CLOSING
    {
      chapter: 'METAMORPHOSIS',
      headline: () => 'True Change Shifts Who You Believe You Are',
      narration: (s) => `You do not merely "try" ${s}—you gradually become the kind of person for whom excellence is simply normal.`,
      layout: 'sketch-right',
      illusHint: 'butterfly change transform',
    },
    {
      chapter: 'RIPPLE EFFECT',
      headline: () => 'Your Growth Quietly Elevates Everyone Around You',
      narration: () => 'When you build clarity, calm, and discipline, your example gives permission to friends and family to rise too.',
      layout: 'center-stage',
      illusHint: 'ripple water impact spread',
    },
    {
      chapter: 'INFINITE GAME',
      headline: () => 'Play the Infinite Game of Lifelong Craft',
      narration: () => 'There is no final finish line where curiosity stops—the true reward is who you become along the climb.',
      layout: 'sketch-left',
      illusHint: 'infinity loop lifelong',
    },
    {
      chapter: 'ACTION CHECKLIST',
      headline: () => 'Your 3-Step Tonight Action Plan',
      narration: (s) => `Close this video with action: pick one 2-minute habit for ${s}, schedule it on tomorrow’s calendar, and protect your Day 1 streak.`,
      subpoints: () => ['Choose 1 clear daily trigger', 'Remove 1 major distraction tonight', 'Track your first 7 consecutive days'],
      layout: 'pillar-card',
      chapterNum: 'GO',
      illusHint: 'checklist action plan',
    },
    {
      chapter: 'TAKEAWAY',
      headline: (_s, t) => `Small Daily Systems Quietly Master ${t}.`,
      narration: (s) => `You do not need a dramatic overhaul to transform ${s}. Start with one honest, focused rep tonight—your future self is watching.`,
      subpoints: (s) => [`Start your Day 1 streak on ${s} tonight`],
      layout: 'big-quote',
      illusHint: 'mountain peak summit',
    },
  ];

  return pool;
}

const ANGLE_MODIFIERS = [
  {
    prefix: 'DEEP DIVE',
    lens: 'psychology',
    headlineFmt: (base: string) => base,
    narrationSuffix: (s: string) => `Notice how this principle directly reshapes ${s} when practiced calmly every week.`,
    illusExtra: 'brain mindset clarity',
  },
  {
    prefix: 'REAL CASE',
    lens: 'application',
    headlineFmt: (base: string) => `In Practice: ${base}`,
    narrationSuffix: (s: string) => `Apply this directly to your real daily routine around ${s} for the next thirty days.`,
    illusExtra: 'compass journey action',
  },
  {
    prefix: 'NEXT LEVEL',
    lens: 'mastery',
    headlineFmt: (base: string) => `Mastery Rule: ${base}`,
    narrationSuffix: (s: string) => `This single shift separates beginners from top 1% practitioners of ${s}.`,
    illusExtra: 'crown mastery star',
  },
  {
    prefix: 'AUDIT',
    lens: 'pitfall',
    headlineFmt: (base: string) => `Watch Out: ${base}`,
    narrationSuffix: (s: string) => `Spot this hidden friction early before it slows down your momentum in ${s}.`,
    illusExtra: 'magnifying glass audit',
  },
];

/**
 * Generates anywhere from 4 up to 200 cohesive, non-repetitive visual scenes
 * for a topic prompt, rotating freshly across all 210+ hand-drawn visuals!
 */
export function buildLongFormTopicScenes(params: {
  subject: string;
  subjectTitle: string;
  theme: ThemeId;
  pacing: 'snappy' | 'balanced' | 'calm';
  targetScenes: number;
  makeId: (prefix?: string) => string;
  pickHighlightWord: (headline: string) => string;
  estimateDuration: (text: string, pacing: 'snappy' | 'balanced' | 'calm') => number;
}): Scene[] {
  const { subject, subjectTitle, theme, pacing, makeId, pickHighlightWord, estimateDuration } = params;
  const count = Math.max(4, Math.min(200, Math.round(params.targetScenes)));
  const palette = THEMES[theme] || THEMES.whiteboard;
  const swatches = palette.accentSwatches;
  const pool = buildMasterBeatPool();

  const cameras: CameraMotion[] = ['zoom-in', 'pan-right', 'float', 'pan-left', 'zoom-out', 'none'];
  const transitions: TransitionType[] = ['wipe-right', 'fade', 'slide-left', 'zoom-in', 'wipe-right'];
  const hlStyles: HighlightStyle[] = ['marker', 'underline', 'circle', 'pill'];

  // Track recently used illustrations so consecutive 60+ scenes never repeat the same visual!
  const recentQueue: string[] = [];
  const recentSet = new Set<string>();
  const trackIllus = (id: string) => {
    recentQueue.push(id);
    recentSet.add(id);
    if (recentQueue.length > 70) {
      const oldest = recentQueue.shift();
      if (oldest && !recentQueue.includes(oldest)) {
        recentSet.delete(oldest);
      }
    }
  };

  // Select evenly distributed beats when count <= pool.length, or expand seamlessly through thematic angles up to 200 visuals
  const selectedBeats: { beat: BeatTemplate; pass: number; index: number }[] = [];

  if (count <= pool.length) {
    // Always keep Hook (first) and Takeaway (last)
    selectedBeats.push({ beat: pool[0], pass: 0, index: 0 });
    const innerPool = pool.slice(1, pool.length - 1);
    const innerNeed = count - 2;
    for (let i = 0; i < innerNeed; i++) {
      const pickIdx = Math.floor((i * innerPool.length) / Math.max(1, innerNeed));
      selectedBeats.push({ beat: innerPool[pickIdx], pass: 0, index: i + 1 });
    }
    selectedBeats.push({ beat: pool[pool.length - 1], pass: 0, index: count - 1 });
  } else {
    // Expand beyond pool.length cleanly up to 200 visuals while preserving Hook first & Takeaway last
    selectedBeats.push({ beat: pool[0], pass: 0, index: 0 });
    const innerPool = pool.slice(1, pool.length - 1);
    const innerNeed = count - 2;
    for (let i = 0; i < innerNeed; i++) {
      const pass = Math.floor(i / innerPool.length);
      const beat = innerPool[i % innerPool.length];
      selectedBeats.push({ beat, pass, index: i + 1 });
    }
    selectedBeats.push({ beat: pool[pool.length - 1], pass: 0, index: count - 1 });
  }

  return selectedBeats.map(({ beat, pass, index }) => {
    const isFirst = index === 0;
    const isLast = index === count - 1;
    const mod = ANGLE_MODIFIERS[pass % ANGLE_MODIFIERS.length];

    const baseHeadline = beat.headline(subject.toLowerCase(), subjectTitle);
    const headline = pass === 0 ? baseHeadline : mod.headlineFmt(baseHeadline);
    const baseNarration = beat.narration(subject.toLowerCase(), subjectTitle);
    const narration =
      pass === 0 ? baseNarration : `${baseNarration} ${mod.narrationSuffix(subject.toLowerCase())}`;

    const illusQuery = `${beat.illusHint} ${headline} ${pass > 0 ? mod.illusExtra : ''}`;
    const illustration = matchIllustrationForText(illusQuery, index, recentSet);
    trackIllus(illustration);

    // Vary layout gently on multi-pass deep dives so consecutive visuals stay visually exciting
    const altLayouts: SceneLayout[] = [
      'sketch-left',
      'sketch-right',
      'center-stage',
      'pillar-card',
      'hook-slam',
    ];
    const layout: SceneLayout =
      isFirst
        ? 'hook-slam'
        : isLast
        ? 'big-quote'
        : pass > 0 && beat.layout !== 'split-compare' && beat.layout !== 'growth-chart'
        ? altLayouts[(index + pass) % altLayouts.length]
        : beat.layout;

    const chapterLabel =
      isFirst
        ? 'THE HOOK'
        : isLast
        ? 'TAKEAWAY'
        : pass === 0
        ? beat.chapter
        : `${mod.prefix} ${String(index).padStart(2, '0')}`;

    const chapterNum =
      beat.chapterNum && pass === 0
        ? beat.chapterNum
        : layout === 'pillar-card'
        ? String(index).padStart(2, '0')
        : undefined;

    // For very high scene counts (75-200), tighten duration slightly for crisp retention pacing
    const rawDur = estimateDuration(narration, pacing);
    const duration =
      count >= 75 ? Number(Math.max(2.6, Math.min(4.8, rawDur * 0.78)).toFixed(1)) : rawDur;

    return {
      id: makeId('sc'),
      title: chapterLabel,
      chapterNumber: chapterNum,
      narration,
      headline,
      highlightWord: beat.highlightHint || pickHighlightWord(headline),
      highlightStyle: hlStyles[index % hlStyles.length],
      subpoints: beat.subpoints ? beat.subpoints(subject.toLowerCase()) : [],
      compareLeft: beat.compareLeft,
      compareRight: beat.compareRight,
      chartPoints: beat.chartPoints,
      illustration,
      layout,
      accentColor: swatches[index % swatches.length],
      duration,
      sketchDuration: count >= 75 ? 0.52 : pacing === 'snappy' ? 0.52 : pacing === 'calm' ? 0.68 : 0.58,
      camera: cameras[index % cameras.length],
      transition: isFirst ? 'none' : transitions[index % transitions.length],
      showPen: layout !== 'split-compare' && layout !== 'growth-chart',
    };
  });
}
