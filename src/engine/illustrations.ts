import { IllustrationId } from '../types/story';
import {
  IllustrationCategory,
  IllustrationDef,
  Point,
  SketchStroke,
  StrokeRole,
  arc,
  circle,
  gear,
  line,
  polyline,
  quad,
  rect,
  star,
} from './sketchPrimitives';
import { ILLUSTRATIONS_PACK_A } from './illustrationsPackA';
import { ILLUSTRATIONS_PACK_B } from './illustrationsPackB';
import { ILLUSTRATIONS_PACK_C } from './illustrationsPackC';

export type { IllustrationCategory, IllustrationDef, Point, SketchStroke, StrokeRole };

const CORE_ILLUSTRATIONS: Record<string, IllustrationDef> = {
  none: {
    id: 'none',
    name: 'No Illustration',
    category: 'story',
    keywords: ['text', 'minimal', 'none'],
    strokes: [],
  },

  thinker: {
    id: 'thinker',
    name: 'Deep Thinker',
    category: 'character',
    keywords: ['think', 'why', 'question', 'mind', 'wonder', 'realize', 'ask', 'psychology'],
    strokes: [
      // Head
      { points: circle(76, 86, 24), width: 3.4 },
      // Eyes & thoughtful mouth
      { points: circle(84, 82, 2.2), width: 2.5 },
      { points: quad(76, 95, 84, 93, 91, 96), width: 2.5 },
      // Body / Torso
      { points: quad(74, 110, 68, 138, 66, 174), width: 3.6 },
      { points: quad(76, 112, 95, 130, 95, 174), width: 3.4 },
      // Hand on chin
      { points: polyline([[70, 134], [94, 134], [91, 108]]), width: 3.2 },
      // Thought bubbles
      { points: circle(116, 72, 5), role: 'accent', width: 2.8, fill: true },
      { points: circle(128, 58, 8), role: 'accent', width: 2.8, fill: true },
      // Big thought cloud
      {
        points: [
          ...arc(136, 36, 16, 13, 150, 310, 12),
          ...arc(154, 30, 18, 15, 200, 360, 12),
          ...arc(168, 42, 15, 14, -60, 110, 12),
          ...arc(146, 48, 18, 12, 10, 175, 12),
        ],
        role: 'accent-fill',
        fill: true,
        width: 3,
      },
      // Question mark inside thought cloud
      { points: arc(152, 34, 6, 6, 180, 420, 14), role: 'ink', width: 3 },
      { points: line(152, 40, 152, 44, 4), role: 'ink', width: 3 },
      { points: circle(152, 49, 1.8), role: 'ink', width: 2.5 },
    ],
  },

  'salary-trap': {
    id: 'salary-trap',
    name: 'Salary Trap',
    category: 'money',
    keywords: ['trap', 'salary', 'job', 'rat race', 'stuck', 'cage', 'paycheck', 'cycle', 'escape'],
    strokes: [
      // Cage bars
      { points: rect(34, 42, 96, 122, 8), width: 3.6 },
      { points: line(58, 42, 58, 164), width: 2.6, role: 'muted' },
      { points: line(82, 42, 82, 164), width: 2.6, role: 'muted' },
      { points: line(106, 42, 106, 164), width: 2.6, role: 'muted' },
      // Character inside looking out
      { points: circle(82, 88, 16), width: 3.4 },
      { points: line(82, 104, 82, 142), width: 3.4 },
      { points: polyline([[82, 118], [108, 112]]), width: 3.2 },
      { points: polyline([[82, 118], [58, 112]]), width: 3.2 },
      { points: polyline([[82, 142], [70, 162]]), width: 3.2 },
      { points: polyline([[82, 142], [94, 162]]), width: 3.2 },
      // Dangling string & dollar bill outside
      { points: quad(168, 28, 164, 64, 164, 92), role: 'muted', width: 2.4 },
      { points: rect(144, 92, 40, 24, 4), role: 'accent-fill', fill: true, width: 3 },
      { points: circle(164, 104, 7), role: 'ink', width: 2.4 },
      // Curved arrow showing cycle
      { points: arc(82, 26, 36, 12, 180, 355, 16), role: 'accent', width: 2.8 },
      { points: polyline([[112, 20], [119, 27], [110, 30]]), role: 'accent', width: 2.8 },
    ],
  },

  'runner-money': {
    id: 'runner-money',
    name: 'Chasing Goals',
    category: 'character',
    keywords: ['chase', 'run', 'hustle', 'fast', 'speed', 'action', 'move', 'momentum', 'start'],
    strokes: [
      // Ground line
      { points: line(22, 166, 178, 166), role: 'muted', width: 2.5 },
      // Speed lines
      { points: line(24, 90, 48, 90), role: 'accent', width: 2.8 },
      { points: line(18, 108, 42, 108), role: 'accent', width: 2.8 },
      { points: line(28, 126, 46, 126), role: 'accent', width: 2.8 },
      // Running character
      { points: circle(98, 66, 16), width: 3.5 },
      { points: line(94, 82, 82, 124), width: 3.6 },
      // Front arm reaching
      { points: polyline([[91, 94], [118, 98], [134, 88]]), width: 3.3 },
      // Back arm
      { points: polyline([[90, 96], [66, 108], [56, 98]]), width: 3.3 },
      // Front leg
      { points: polyline([[82, 124], [108, 134], [116, 162]]), width: 3.5 },
      // Back leg
      { points: polyline([[82, 124], [60, 142], [44, 152]]), width: 3.5 },
      // Glowing target star ahead
      { points: star(160, 74, 18, 8, 5), role: 'accent-fill', fill: true, width: 3 },
    ],
  },

  lightbulb: {
    id: 'lightbulb',
    name: 'Bright Idea',
    category: 'mindset',
    keywords: ['idea', 'insight', 'secret', 'learn', 'aha', 'solution', 'truth', 'clarity', 'creative'],
    strokes: [
      // Glow wash
      { points: circle(100, 86, 40), role: 'accent-fill', fill: true, width: 2.5 },
      // Bulb glass
      {
        points: [
          ...arc(100, 84, 36, 36, 130, 410, 32),
          ...quad(123, 111, 114, 122, 114, 136),
          ...line(114, 136, 86, 136),
          ...quad(86, 136, 86, 122, 77, 111),
        ],
        width: 3.8,
      },
      // Filament
      { points: polyline([[92, 134], [92, 102], [100, 92], [108, 102], [108, 134]]), width: 2.8 },
      // Screw base
      { points: line(86, 146, 114, 146), width: 3.4 },
      { points: line(88, 156, 112, 156), width: 3.4 },
      { points: arc(100, 158, 10, 10, 0, 180, 12), width: 3.2 },
      // Radiating rays
      { points: line(100, 22, 100, 36), role: 'accent', width: 3.4 },
      { points: line(44, 44, 56, 54), role: 'accent', width: 3.4 },
      { points: line(156, 44, 144, 54), role: 'accent', width: 3.4 },
      { points: line(32, 86, 48, 86), role: 'accent', width: 3.4 },
      { points: line(168, 86, 152, 86), role: 'accent', width: 3.4 },
    ],
  },

  hourglass: {
    id: 'hourglass',
    name: 'Time & Urgency',
    category: 'focus',
    keywords: ['time', 'hour', 'wait', 'years', 'daily', 'routine', 'deadline', 'life', 'waste'],
    strokes: [
      // Top & bottom frames
      { points: rect(54, 30, 92, 12, 4), width: 3.6 },
      { points: rect(54, 158, 92, 12, 4), width: 3.6 },
      // Glass sides
      { points: quad(64, 42, 64, 86, 94, 100), width: 3.4 },
      { points: quad(136, 42, 136, 86, 106, 100), width: 3.4 },
      { points: quad(94, 100, 64, 114, 64, 158), width: 3.4 },
      { points: quad(106, 100, 136, 114, 136, 158), width: 3.4 },
      // Top sand
      { points: polyline([[76, 70], [124, 70], [100, 95], [76, 70]]), role: 'accent-fill', fill: true, width: 2.5 },
      // Falling grains
      { points: line(100, 102, 100, 136), role: 'accent', width: 2.8, dash: [4, 5] },
      // Bottom sand pile
      { points: polyline([[70, 156], [100, 130], [130, 156], [70, 156]]), role: 'accent-fill', fill: true, width: 2.6 },
    ],
  },

  'brain-gears': {
    id: 'brain-gears',
    name: 'Mindset Gears',
    category: 'mindset',
    keywords: ['brain', 'mindset', 'system', 'habit', 'dopamine', 'psychology', 'neural', 'smart', 'process'],
    strokes: [
      // Head silhouette
      {
        points: [
          ...arc(102, 92, 54, 58, 120, 395, 34),
          ...quad(152, 118, 160, 130, 146, 138),
          ...quad(146, 138, 142, 154, 130, 156),
          ...line(130, 156, 126, 174),
          ...line(78, 174, 78, 148),
        ],
        width: 3.6,
      },
      // Big gear
      { points: gear(94, 86, 20, 8), role: 'accent-fill', fill: true, width: 2.8 },
      { points: circle(94, 86, 8), width: 2.6 },
      // Small gear
      { points: gear(128, 112, 12, 6), role: 'accent', width: 2.8 },
      { points: circle(128, 112, 5), width: 2.4 },
    ],
  },

  'stairs-up': {
    id: 'stairs-up',
    name: 'Step-by-Step Progress',
    category: 'growth',
    keywords: ['step', 'pillar', 'level', 'progress', 'climb', 'improve', 'build', 'stage', 'better'],
    strokes: [
      // Steps
      {
        points: polyline([
          [32, 166],
          [32, 140],
          [68, 140],
          [68, 114],
          [104, 114],
          [104, 88],
          [140, 88],
          [140, 62],
          [176, 62],
        ]),
        width: 3.8,
      },
      // Character on step 3 climbing to 4
      { points: circle(116, 48, 11), width: 3.2 },
      { points: line(116, 59, 114, 86), width: 3.2 },
      { points: polyline([[114, 86], [106, 112]]), width: 3.2 },
      { points: polyline([[114, 86], [134, 86], [142, 62]]), width: 3.2 },
      { points: polyline([[116, 68], [134, 62]]), width: 3 },
      // Big ascending accent arrow
      { points: quad(38, 112, 86, 64, 158, 30), role: 'accent', width: 3.6 },
      { points: polyline([[142, 26], [160, 29], [152, 46]]), role: 'accent', width: 3.6 },
    ],
  },

  'compound-curve': {
    id: 'compound-curve',
    name: 'Compound Effect',
    category: 'growth',
    keywords: ['compound', 'growth', 'exponential', '1%', 'invest', 'wealth', 'math', 'scale', 'chart', 'result'],
    strokes: [
      // Axes
      { points: polyline([[34, 34], [34, 164], [174, 164]]), width: 3.6 },
      // Flat linear expectation (dashed)
      { points: line(38, 156, 164, 118), role: 'muted', width: 2.5, dash: [6, 6] },
      // Exponential curve
      { points: quad(38, 158, 134, 152, 166, 38, 28), role: 'accent', width: 4.5 },
      // Arrow head
      { points: polyline([[152, 48], [166, 36], [174, 52]]), role: 'accent', width: 4 },
      // Milestone dots
      { points: circle(96, 144, 5), role: 'accent-fill', fill: true, width: 2.6 },
      { points: circle(138, 108, 6), role: 'accent-fill', fill: true, width: 2.6 },
      { points: circle(166, 38, 7), role: 'accent-fill', fill: true, width: 2.6 },
    ],
  },

  'balance-scale': {
    id: 'balance-scale',
    name: 'Balance & Tradeoffs',
    category: 'mindset',
    keywords: ['balance', 'compare', 'vs', 'versus', 'choice', 'value', 'fair', 'tradeoff', 'weigh'],
    strokes: [
      // Base & post
      { points: polyline([[66, 168], [134, 168]]), width: 3.8 },
      { points: polyline([[84, 168], [100, 146], [116, 168]]), width: 3.4 },
      { points: line(100, 146, 100, 48), width: 3.6 },
      // Beam tilted slightly
      { points: line(44, 68, 156, 52), width: 3.8 },
      { points: circle(100, 60, 6), role: 'accent-fill', fill: true, width: 3 },
      // Left pan
      { points: polyline([[44, 68], [28, 114], [60, 114], [44, 68]]), width: 2.6 },
      { points: arc(44, 114, 22, 12, 0, 180, 14), role: 'accent-fill', fill: true, width: 3.2 },
      // Right pan
      { points: polyline([[156, 52], [140, 98], [172, 98], [156, 52]]), width: 2.6 },
      { points: arc(156, 98, 22, 12, 0, 180, 14), width: 3.2 },
    ],
  },

  target: {
    id: 'target',
    name: 'Laser Focus Target',
    category: 'focus',
    keywords: ['goal', 'target', 'aim', 'focus', 'purpose', 'hit', 'precision', 'clarity', 'priority'],
    strokes: [
      { points: circle(96, 104, 58), width: 3.6 },
      { points: circle(96, 104, 38), role: 'accent-fill', fill: true, width: 3 },
      { points: circle(96, 104, 18), width: 3.2 },
      { points: circle(96, 104, 6), role: 'accent', fill: true, width: 3 },
      // Arrow stuck in bullseye
      { points: line(168, 36, 102, 98), width: 3.8 },
      { points: polyline([[156, 34], [168, 36], [168, 48]]), role: 'accent', width: 3.2 },
      { points: polyline([[144, 44], [156, 46], [156, 58]]), role: 'accent', width: 3.2 },
    ],
  },

  compass: {
    id: 'compass',
    name: 'Direction & Compass',
    category: 'mindset',
    keywords: ['direction', 'path', 'guide', 'lost', 'navigate', 'journey', 'north', 'meaning', 'vision'],
    strokes: [
      { points: circle(100, 104, 60), width: 3.8 },
      { points: circle(100, 104, 50), role: 'muted', width: 2 },
      // Top ring
      { points: circle(100, 34, 10), width: 3.2 },
      // Cardinal ticks
      { points: line(100, 50, 100, 62), width: 3 },
      { points: line(100, 146, 100, 158), width: 3 },
      { points: line(46, 104, 58, 104), width: 3 },
      { points: line(142, 104, 154, 104), width: 3 },
      // Compass needle
      { points: polyline([[100, 64], [112, 104], [88, 104], [100, 64]]), role: 'accent-fill', fill: true, width: 3 },
      { points: polyline([[100, 144], [112, 104], [88, 104], [100, 144]]), width: 3 },
      { points: circle(100, 104, 5), width: 2.8 },
    ],
  },

  'open-book': {
    id: 'open-book',
    name: 'Knowledge & Story',
    category: 'story',
    keywords: ['book', 'read', 'story', 'lesson', 'chapter', 'learn', 'study', 'wisdom', 'knowledge'],
    strokes: [
      // Left page
      { points: quad(100, 66, 68, 52, 30, 64), width: 3.6 },
      { points: line(30, 64, 30, 148), width: 3.6 },
      { points: quad(30, 148, 68, 136, 100, 150), width: 3.6 },
      // Right page
      { points: quad(100, 66, 132, 52, 170, 64), width: 3.6 },
      { points: line(170, 64, 170, 148), width: 3.6 },
      { points: quad(170, 148, 132, 136, 100, 150), width: 3.6 },
      // Spine
      { points: line(100, 66, 100, 150), width: 3.2 },
      // Text lines left
      { points: quad(44, 84, 66, 78, 86, 84), role: 'muted', width: 2.4 },
      { points: quad(44, 102, 66, 96, 86, 102), role: 'muted', width: 2.4 },
      { points: quad(44, 120, 66, 114, 86, 120), role: 'muted', width: 2.4 },
      // Text lines right
      { points: quad(114, 84, 134, 78, 156, 84), role: 'accent', width: 2.8 },
      { points: quad(114, 102, 134, 96, 156, 102), role: 'muted', width: 2.4 },
      { points: quad(114, 120, 134, 114, 156, 120), role: 'muted', width: 2.4 },
      // Sparkle above
      { points: star(100, 38, 12, 4, 4), role: 'accent-fill', fill: true, width: 2.6 },
    ],
  },

  'broken-chain': {
    id: 'broken-chain',
    name: 'Break Free',
    category: 'mindset',
    keywords: ['free', 'freedom', 'break', 'escape', 'limit', 'fear', 'overcome', 'quit', 'stop'],
    strokes: [
      // Left chain links
      { points: rect(24, 92, 40, 24, 12), width: 3.8 },
      { points: rect(52, 86, 38, 24, 12), width: 3.8 },
      // Right chain links tilted away
      { points: rect(114, 96, 38, 24, 12), width: 3.8 },
      { points: rect(138, 86, 40, 24, 12), width: 3.8 },
      // Snap impact rays in center
      { points: line(100, 56, 100, 76), role: 'accent', width: 3.6 },
      { points: line(82, 66, 92, 80), role: 'accent', width: 3.4 },
      { points: line(118, 66, 108, 80), role: 'accent', width: 3.4 },
      { points: line(100, 128, 100, 148), role: 'accent', width: 3.6 },
      { points: line(82, 136, 92, 122), role: 'accent', width: 3.4 },
      { points: line(118, 136, 108, 122), role: 'accent', width: 3.4 },
    ],
  },

  trophy: {
    id: 'trophy',
    name: 'Win & Mastery',
    category: 'growth',
    keywords: ['win', 'success', 'top', 'best', 'master', 'achieve', 'reward', 'champion', 'result'],
    strokes: [
      // Cup body
      {
        points: [
          ...line(64, 46, 136, 46),
          ...quad(136, 46, 134, 112, 100, 116),
          ...quad(100, 116, 66, 112, 64, 46),
        ],
        role: 'accent-fill',
        fill: true,
        width: 3.6,
      },
      // Handles
      { points: quad(64, 56, 36, 56, 42, 84), width: 3.4 },
      { points: quad(42, 84, 48, 98, 70, 94), width: 3.4 },
      { points: quad(136, 56, 164, 56, 158, 84), width: 3.4 },
      { points: quad(158, 84, 152, 98, 130, 94), width: 3.4 },
      // Stem & pedestal
      { points: line(100, 116, 100, 146), width: 4 },
      { points: rect(70, 146, 60, 18, 4), width: 3.6 },
      // Star emblem
      { points: star(100, 78, 14, 6, 5), width: 2.6 },
    ],
  },

  'phone-distraction': {
    id: 'phone-distraction',
    name: 'Digital Distraction',
    category: 'focus',
    keywords: ['phone', 'scroll', 'social', 'distract', 'notification', 'screen', 'dopamine', 'addict', 'reel'],
    strokes: [
      // Phone body
      { points: rect(66, 36, 68, 128, 12), width: 3.8 },
      { points: line(88, 48, 112, 48), role: 'muted', width: 2.8 },
      { points: circle(100, 152, 4), role: 'muted', width: 2.4 },
      // Screen content lines
      { points: rect(76, 62, 48, 74, 4), role: 'muted', width: 2.2 },
      // Notification badges popping off
      { points: circle(140, 44, 14), role: 'accent-fill', fill: true, width: 3 },
      { points: line(140, 38, 140, 45), width: 2.8 },
      { points: circle(140, 50, 1.5), width: 2.4 },
      // Buzz waves
      { points: arc(54, 72, 12, 22, 130, 230, 10), role: 'accent', width: 3 },
      { points: arc(44, 72, 14, 28, 130, 230, 10), role: 'accent', width: 2.6 },
      { points: arc(146, 116, 12, 22, -50, 50, 10), role: 'accent', width: 3 },
      // Hypnotic scroll spiral on screen
      { points: arc(100, 98, 14, 14, 0, 320, 18), role: 'accent', width: 2.8 },
      { points: arc(100, 98, 7, 7, 0, 280, 14), role: 'accent', width: 2.6 },
    ],
  },

  rocket: {
    id: 'rocket',
    name: 'Launch & Breakthrough',
    category: 'growth',
    keywords: ['launch', 'start', 'breakthrough', 'boost', 'skyrocket', 'fast', 'future', 'ambition', 'power'],
    strokes: [
      // Rocket body
      {
        points: [
          ...quad(100, 26, 130, 58, 126, 122),
          ...line(126, 122, 74, 122),
          ...quad(74, 122, 70, 58, 100, 26),
        ],
        width: 3.8,
      },
      // Window
      { points: circle(100, 74, 13), role: 'accent-fill', fill: true, width: 3.2 },
      // Left & right fins
      { points: polyline([[74, 98], [52, 128], [74, 122]]), role: 'accent-fill', fill: true, width: 3.2 },
      { points: polyline([[126, 98], [148, 128], [126, 122]]), role: 'accent-fill', fill: true, width: 3.2 },
      // Exhaust flame
      { points: polyline([[84, 128], [92, 162], [100, 146], [108, 168], [116, 128]]), role: 'accent', width: 3.6 },
    ],
  },

  'growing-tree': {
    id: 'growing-tree',
    name: 'Organic Growth',
    category: 'growth',
    keywords: ['tree', 'plant', 'seed', 'root', 'patience', 'nature', 'grow', 'life', 'health', 'long term'],
    strokes: [
      // Ground
      { points: line(36, 162, 164, 162), role: 'muted', width: 2.6 },
      // Trunk
      { points: quad(92, 162, 95, 130, 92, 100), width: 4 },
      { points: quad(108, 162, 105, 130, 108, 100), width: 4 },
      // Branches
      { points: line(95, 114, 78, 96), width: 3.2 },
      { points: line(105, 110, 124, 94), width: 3.2 },
      // Lush canopy
      {
        points: [
          ...arc(72, 82, 26, 24, 100, 310, 14),
          ...arc(100, 58, 30, 26, 190, 355, 14),
          ...arc(130, 82, 26, 24, -60, 110, 14),
          ...arc(100, 94, 34, 18, 10, 170, 12),
        ],
        role: 'accent-fill',
        fill: true,
        width: 3.4,
      },
      // Roots underneath
      { points: quad(92, 162, 82, 172, 68, 176), role: 'muted', width: 2.4 },
      { points: quad(108, 162, 118, 172, 134, 176), role: 'muted', width: 2.4 },
    ],
  },

  puzzle: {
    id: 'puzzle',
    name: 'Missing Piece',
    category: 'mindset',
    keywords: ['puzzle', 'piece', 'solve', 'connect', 'fit', 'framework', 'strategy', 'method', 'key'],
    strokes: [
      // Left puzzle piece
      {
        points: [
          ...line(36, 62, 92, 62),
          ...line(92, 62, 92, 86),
          ...arc(102, 98, 12, 12, -120, 120, 14),
          ...line(92, 110, 92, 138),
          ...line(92, 138, 36, 138),
          ...line(36, 138, 36, 62),
        ],
        width: 3.6,
      },
      // Right piece clicking in
      {
        points: [
          ...line(114, 62, 168, 62),
          ...line(168, 62, 168, 138),
          ...line(168, 138, 114, 138),
          ...line(114, 138, 114, 110),
          ...arc(124, 98, 12, 12, 120, -120, 14),
          ...line(114, 86, 114, 62),
        ],
        role: 'accent-fill',
        fill: true,
        width: 3.6,
      },
    ],
  },

  'coins-stack': {
    id: 'coins-stack',
    name: 'Wealth & Assets',
    category: 'money',
    keywords: ['money', 'wealth', 'save', 'income', 'finance', 'rich', 'asset', 'dollar', 'rupee', 'budget'],
    strokes: [
      // Stack 1 (short)
      { points: arc(56, 124, 22, 9, 0, 360, 20), width: 3.2 },
      { points: line(34, 124, 34, 156), width: 3.2 },
      { points: line(78, 124, 78, 156), width: 3.2 },
      { points: arc(56, 156, 22, 9, 0, 180, 14), width: 3.2 },
      // Stack 2 (medium)
      { points: arc(104, 96, 22, 9, 0, 360, 20), width: 3.2 },
      { points: line(82, 96, 82, 156), width: 3.2 },
      { points: line(126, 96, 126, 156), width: 3.2 },
      { points: arc(104, 126, 22, 9, 0, 180, 12), role: 'muted', width: 2.2 },
      { points: arc(104, 156, 22, 9, 0, 180, 14), width: 3.2 },
      // Stack 3 (tall accent)
      { points: arc(152, 64, 22, 9, 0, 360, 20), role: 'accent-fill', fill: true, width: 3.4 },
      { points: line(130, 64, 130, 156), width: 3.4 },
      { points: line(174, 64, 174, 156), width: 3.4 },
      { points: arc(152, 94, 22, 9, 0, 180, 12), role: 'accent', width: 2.4 },
      { points: arc(152, 124, 22, 9, 0, 180, 12), role: 'accent', width: 2.4 },
      { points: arc(152, 156, 22, 9, 0, 180, 14), width: 3.4 },
      // Upward trend arrow
      { points: line(44, 88, 114, 38), role: 'accent', width: 3.6 },
      { points: polyline([[98, 36], [116, 37], [112, 54]]), role: 'accent', width: 3.6 },
    ],
  },

  'calendar-streak': {
    id: 'calendar-streak',
    name: 'Daily Consistency',
    category: 'focus',
    keywords: ['day', 'daily', 'streak', 'consistency', '30 days', 'calendar', 'schedule', 'routine', 'every day'],
    strokes: [
      { points: rect(36, 48, 128, 114, 10), width: 3.8 },
      { points: line(36, 78, 164, 78), width: 3.4 },
      // Rings
      { points: line(68, 34, 68, 56), width: 4.2 },
      { points: line(132, 34, 132, 56), width: 4.2 },
      // Checkmarks across streak
      { points: polyline([[54, 102], [62, 110], [76, 94]]), role: 'accent', width: 3.6 },
      { points: polyline([[90, 102], [98, 110], [112, 94]]), role: 'accent', width: 3.6 },
      { points: polyline([[126, 102], [134, 110], [148, 94]]), role: 'accent', width: 3.6 },
      { points: polyline([[54, 136], [62, 144], [76, 128]]), role: 'accent', width: 3.6 },
      { points: polyline([[90, 136], [98, 144], [112, 128]]), role: 'accent', width: 3.6 },
      { points: circle(136, 136, 11), role: 'accent-fill', fill: true, width: 3 },
    ],
  },

  megaphone: {
    id: 'megaphone',
    name: 'Attention Hook',
    category: 'story',
    keywords: ['hook', 'listen', 'secret', 'attention', 'speak', 'message', 'truth', 'wake up', 'subscribe', 'share'],
    strokes: [
      // Cone
      { points: polyline([[48, 92], [132, 52], [132, 144], [48, 116], [48, 92]]), role: 'accent-fill', fill: true, width: 3.6 },
      // Handle
      { points: polyline([[64, 122], [74, 158], [92, 154], [84, 128]]), width: 3.4 },
      // Mouthpiece
      { points: rect(34, 92, 14, 24, 4), width: 3.4 },
      // Sound waves
      { points: arc(142, 98, 14, 26, -55, 55, 14), role: 'accent', width: 3.4 },
      { points: arc(152, 98, 22, 40, -55, 55, 14), role: 'accent', width: 3 },
    ],
  },

  'heart-calm': {
    id: 'heart-calm',
    name: 'Peace & Emotional Health',
    category: 'mindset',
    keywords: ['peace', 'calm', 'happy', 'love', 'feel', 'emotion', 'stress', 'anxiety', 'mindful', 'relationship'],
    strokes: [
      // Heart shape
      {
        points: [
          ...quad(100, 156, 36, 116, 44, 72),
          ...quad(44, 72, 54, 42, 84, 52),
          ...quad(84, 52, 96, 58, 100, 72),
          ...quad(100, 72, 104, 58, 116, 52),
          ...quad(116, 52, 146, 42, 156, 72),
          ...quad(156, 72, 164, 116, 100, 156),
        ],
        role: 'accent-fill',
        fill: true,
        width: 3.8,
      },
      // Calm pulse line inside
      { points: polyline([[62, 100], [82, 100], [92, 84], [104, 114], [114, 100], [138, 100]]), width: 3.2 },
    ],
  },

  'shield-focus': {
    id: 'shield-focus',
    name: 'Discipline Shield',
    category: 'focus',
    keywords: ['discipline', 'protect', 'rule', 'guard', 'boundary', 'strong', 'resist', 'willpower', 'defend'],
    strokes: [
      {
        points: [
          ...line(100, 30, 156, 50),
          ...quad(156, 50, 154, 128, 100, 170),
          ...quad(100, 170, 46, 128, 44, 50),
          ...line(44, 50, 100, 30),
        ],
        role: 'accent-fill',
        fill: true,
        width: 3.8,
      },
      { points: polyline([[74, 100], [94, 120], [130, 78]]), width: 4.5 },
    ],
  },

  magnet: {
    id: 'magnet',
    name: 'Attraction & Leverage',
    category: 'money',
    keywords: ['attract', 'leverage', 'opportunity', 'magnet', 'pull', 'network', 'skill', 'value'],
    strokes: [
      // U magnet outer
      {
        points: [
          ...line(58, 44, 58, 108),
          ...arc(100, 108, 42, 46, 180, 0, 20),
          ...line(142, 108, 142, 44),
          ...line(142, 44, 118, 44),
          ...line(118, 44, 118, 106),
          ...arc(100, 106, 18, 22, 0, 180, 16),
          ...line(82, 106, 82, 44),
          ...line(82, 44, 58, 44),
        ],
        width: 3.6,
      },
      // Tips
      { points: line(58, 66, 82, 66), role: 'accent', width: 3.6 },
      { points: line(118, 66, 142, 66), role: 'accent', width: 3.6 },
      // Magnetic pull arcs & star
      { points: star(100, 32, 12, 5, 5), role: 'accent-fill', fill: true, width: 2.6 },
      { points: arc(100, 56, 14, 8, 200, 340, 10), role: 'accent', width: 2.6 },
    ],
  },

  maze: {
    id: 'maze',
    name: 'Clarity Through Chaos',
    category: 'mindset',
    keywords: ['complex', 'confuse', 'chaos', 'clarity', 'simple', 'path', 'mistake', 'problem', 'stuck'],
    strokes: [
      { points: rect(36, 36, 128, 128, 6), width: 3.6 },
      { points: line(36, 78, 102, 78), width: 3 },
      { points: line(102, 36, 102, 58), width: 3 },
      { points: line(130, 58, 130, 124), width: 3 },
      { points: line(70, 104, 130, 104), width: 3 },
      { points: line(70, 104, 70, 164), width: 3 },
      // Clear accent solution path
      {
        points: polyline([
          [22, 56],
          [82, 56],
          [82, 66],
          [116, 66],
          [116, 90],
          [52, 90],
          [52, 146],
          [148, 146],
          [148, 126],
          [178, 126],
        ]),
        role: 'accent',
        width: 4,
      },
    ],
  },

  checklist: {
    id: 'checklist',
    name: 'Action Plan',
    category: 'focus',
    keywords: ['plan', 'list', 'action', 'check', 'audit', 'rule', 'pillar', 'habit', 'todo', 'takeaway'],
    strokes: [
      { points: rect(46, 38, 108, 132, 8), width: 3.6 },
      { points: rect(78, 26, 44, 20, 6), role: 'accent-fill', fill: true, width: 3.2 },
      // Row 1
      { points: polyline([[62, 76], [70, 84], [82, 68]]), role: 'accent', width: 3.4 },
      { points: line(92, 78, 138, 78), width: 3 },
      // Row 2
      { points: polyline([[62, 108], [70, 116], [82, 100]]), role: 'accent', width: 3.4 },
      { points: line(92, 110, 138, 110), width: 3 },
      // Row 3
      { points: polyline([[62, 140], [70, 148], [82, 132]]), role: 'accent', width: 3.4 },
      { points: line(92, 142, 130, 142), width: 3 },
    ],
  },

  'clock-alarm': {
    id: 'clock-alarm',
    name: 'Wake-Up Call',
    category: 'focus',
    keywords: ['morning', 'wake', 'alarm', '5am', 'now', 'today', 'urgent', 'second', 'minute'],
    strokes: [
      { points: circle(100, 108, 48), width: 3.8 },
      // Bells
      { points: arc(64, 58, 18, 14, 150, 330, 14), role: 'accent-fill', fill: true, width: 3.4 },
      { points: arc(136, 58, 18, 14, 210, 390, 14), role: 'accent-fill', fill: true, width: 3.4 },
      // Feet
      { points: line(68, 146, 56, 166), width: 3.8 },
      { points: line(132, 146, 144, 166), width: 3.8 },
      // Hands
      { points: polyline([[100, 76], [100, 108], [124, 118]]), role: 'accent', width: 4 },
      { points: circle(100, 108, 4), width: 3 },
      // Ring lines
      { points: arc(48, 46, 14, 14, 170, 260, 10), role: 'accent', width: 2.8 },
      { points: arc(152, 46, 14, 14, 280, 370, 10), role: 'accent', width: 2.8 },
    ],
  },

  'mountain-peak': {
    id: 'mountain-peak',
    name: 'Summit & Vision',
    category: 'growth',
    keywords: ['peak', 'summit', 'dream', 'hard', 'journey', 'climb', 'vision', 'finish', 'greatness'],
    strokes: [
      // Mountains
      { points: polyline([[22, 162], [78, 72], [114, 128], [138, 96], [178, 162], [22, 162]]), width: 3.8 },
      // Snow cap
      { points: polyline([[64, 94], [78, 72], [92, 94], [84, 88], [78, 96], [72, 88], [64, 94]]), role: 'muted', width: 2.6 },
      // Winding path up
      { points: quad(54, 162, 88, 136, 78, 104), role: 'accent', width: 3.2, dash: [5, 5] },
      // Flag at summit
      { points: line(78, 72, 78, 34), width: 3.4 },
      { points: polyline([[78, 36], [116, 46], [78, 58]]), role: 'accent-fill', fill: true, width: 3 },
    ],
  },
};

export const ILLUSTRATIONS: Record<string, IllustrationDef> = {
  ...CORE_ILLUSTRATIONS,
  ...Object.fromEntries(ILLUSTRATIONS_PACK_A.map((d) => [d.id, d])),
  ...Object.fromEntries(ILLUSTRATIONS_PACK_B.map((d) => [d.id, d])),
  ...Object.fromEntries(ILLUSTRATIONS_PACK_C.map((d) => [d.id, d])),
};

export const ILLUSTRATION_LIST: IllustrationDef[] = Object.values(ILLUSTRATIONS);
export const NON_EMPTY_ILLUSTRATIONS: IllustrationDef[] = ILLUSTRATION_LIST.filter(
  (d) => d.id !== 'none'
);

/**
 * Matches the best hand-drawn illustration from 210+ visuals for a scene's text,
 * actively penalizing recently used illustrations so 75-200 scene videos stay fresh and non-repetitive!
 */
export function matchIllustrationForText(
  text: string,
  fallbackIndex = 0,
  recentlyUsed?: Set<string>
): IllustrationId {
  const lower = text.toLowerCase();
  let bestId: IllustrationId | null = null;
  let bestScore = -1;

  for (let idx = 0; idx < NON_EMPTY_ILLUSTRATIONS.length; idx++) {
    const def = NON_EMPTY_ILLUSTRATIONS[idx];
    let score = 0;
    for (const kw of def.keywords) {
      if (lower.includes(kw)) {
        score += kw.length > 4 ? 4 : 2.5;
      }
    }
    if (score > 0 && recentlyUsed?.has(def.id)) {
      score *= 0.2; // Strongly prefer a fresh visual rather than repeating
    }
    if (score > bestScore && score >= 2) {
      bestScore = score;
      bestId = def.id;
    }
  }

  if (bestId) return bestId;

  // Deterministic fresh rotation across all 210+ illustrations
  const total = NON_EMPTY_ILLUSTRATIONS.length;
  for (let offset = 0; offset < total; offset++) {
    const candidate = NON_EMPTY_ILLUSTRATIONS[(fallbackIndex * 7 + offset) % total];
    if (!recentlyUsed || !recentlyUsed.has(candidate.id)) {
      return candidate.id;
    }
  }
  return NON_EMPTY_ILLUSTRATIONS[fallbackIndex % total].id;
}
