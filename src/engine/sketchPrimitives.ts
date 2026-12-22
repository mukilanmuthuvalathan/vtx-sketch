export interface Point {
  x: number;
  y: number;
}

export type StrokeRole = 'ink' | 'accent' | 'muted' | 'accent-fill';

export interface SketchStroke {
  points: Point[];
  role?: StrokeRole;
  width?: number;
  closed?: boolean;
  fill?: boolean;
  dash?: number[];
}

export type IllustrationCategory =
  | 'character'
  | 'money'
  | 'mindset'
  | 'growth'
  | 'focus'
  | 'health'
  | 'story'
  | 'tech';

export interface IllustrationDef {
  id: string;
  name: string;
  category: IllustrationCategory;
  keywords: string[];
  strokes: SketchStroke[];
}

// Geometry helpers in 0..200 normalized sketch canvas space
export function line(x1: number, y1: number, x2: number, y2: number, steps = 8): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push({ x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t });
  }
  return pts;
}

export function polyline(coords: [number, number][], subSteps = 5): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < coords.length - 1; i++) {
    const [x1, y1] = coords[i];
    const [x2, y2] = coords[i + 1];
    for (let s = 0; s < subSteps; s++) {
      const t = s / subSteps;
      pts.push({ x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t });
    }
  }
  const last = coords[coords.length - 1];
  pts.push({ x: last[0], y: last[1] });
  return pts;
}

export function quad(
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  steps = 14
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    pts.push({
      x: mt * mt * x1 + 2 * mt * t * cx + t * t * x2,
      y: mt * mt * y1 + 2 * mt * t * cy + t * t * y2,
    });
  }
  return pts;
}

export function arc(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startDeg: number,
  endDeg: number,
  steps = 24
): Point[] {
  const pts: Point[] = [];
  const a1 = (startDeg * Math.PI) / 180;
  const a2 = (endDeg * Math.PI) / 180;
  for (let i = 0; i <= steps; i++) {
    const a = a1 + (a2 - a1) * (i / steps);
    pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  return pts;
}

export function circle(cx: number, cy: number, r: number, steps = 28): Point[] {
  return arc(cx, cy, r, r, -90, 270, steps);
}

export function ellipse(cx: number, cy: number, rx: number, ry: number, steps = 28): Point[] {
  return arc(cx, cy, rx, ry, -90, 270, steps);
}

export function rect(x: number, y: number, w: number, h: number, radius = 0): Point[] {
  if (radius <= 0) {
    return polyline([
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
      [x, y],
    ]);
  }
  const r = Math.min(radius, w / 2, h / 2);
  return [
    ...line(x + r, y, x + w - r, y, 5),
    ...arc(x + w - r, y + r, r, r, -90, 0, 5),
    ...line(x + w, y + r, x + w, y + h - r, 5),
    ...arc(x + w - r, y + h - r, r, r, 0, 90, 5),
    ...line(x + w - r, y + h, x + r, y + h, 5),
    ...arc(x + r, y + h - r, r, r, 90, 180, 5),
    ...line(x, y + h - r, x, y + r, 5),
    ...arc(x + r, y + r, r, r, 180, 270, 5),
  ];
}

export function star(cx: number, cy: number, outerR: number, innerR: number, spikes = 5): Point[] {
  const coords: [number, number][] = [];
  for (let i = 0; i <= spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    coords.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r]);
  }
  return polyline(coords, 3);
}

export function polygon(cx: number, cy: number, r: number, sides: number, rotDeg = -90): Point[] {
  const coords: [number, number][] = [];
  const rot = (rotDeg * Math.PI) / 180;
  for (let i = 0; i <= sides; i++) {
    const a = rot + (i * Math.PI * 2) / sides;
    coords.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return polyline(coords, 4);
}

export function gear(cx: number, cy: number, r: number, teeth = 8): Point[] {
  const coords: [number, number][] = [];
  const outer = r + 7;
  const inner = r - 2;
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    coords.push([cx + Math.cos(a) * inner, cy + Math.sin(a) * inner]);
    coords.push([cx + Math.cos(a + step * 0.2) * outer, cy + Math.sin(a + step * 0.2) * outer]);
    coords.push([cx + Math.cos(a + step * 0.55) * outer, cy + Math.sin(a + step * 0.55) * outer]);
    coords.push([cx + Math.cos(a + step * 0.75) * inner, cy + Math.sin(a + step * 0.75) * inner]);
  }
  coords.push(coords[0]);
  return polyline(coords, 2);
}

export function arrowStrokes(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  role: StrokeRole = 'accent',
  width = 3.6,
  headSize = 14
): SketchStroke[] {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  return [
    { points: line(x1, y1, x2, y2), role, width },
    {
      points: polyline([
        [x2 - headSize * Math.cos(ang - 0.52), y2 - headSize * Math.sin(ang - 0.52)],
        [x2, y2],
        [x2 - headSize * Math.cos(ang + 0.52), y2 - headSize * Math.sin(ang + 0.52)],
      ]),
      role,
      width,
    },
  ];
}

export function stickFigure(
  cx: number,
  headY: number,
  scale = 1,
  pose: 'stand' | 'cheer' | 'point-right' | 'walk' | 'sit' | 'think' = 'stand'
): SketchStroke[] {
  const s = scale;
  const r = 14 * s;
  const neckY = headY + r;
  const hipY = neckY + 38 * s;
  const footY = hipY + 34 * s;
  const strokes: SketchStroke[] = [
    { points: circle(cx, headY, r), width: 3.4 },
    { points: line(cx, neckY, cx, hipY), width: 3.5 },
  ];

  if (pose === 'cheer') {
    strokes.push(
      { points: polyline([[cx - 24 * s, neckY - 8 * s], [cx, neckY + 12 * s], [cx + 24 * s, neckY - 8 * s]]), width: 3.2 },
      { points: polyline([[cx - 16 * s, footY], [cx, hipY], [cx + 16 * s, footY]]), width: 3.4 }
    );
  } else if (pose === 'point-right') {
    strokes.push(
      { points: polyline([[cx - 16 * s, neckY + 24 * s], [cx, neckY + 10 * s], [cx + 32 * s, neckY + 8 * s]]), width: 3.2 },
      { points: polyline([[cx - 14 * s, footY], [cx, hipY], [cx + 14 * s, footY]]), width: 3.4 }
    );
  } else if (pose === 'walk') {
    strokes.push(
      { points: polyline([[cx - 20 * s, neckY + 20 * s], [cx, neckY + 10 * s], [cx + 22 * s, neckY + 18 * s]]), width: 3.2 },
      { points: polyline([[cx - 20 * s, footY], [cx, hipY], [cx + 22 * s, footY - 4 * s]]), width: 3.4 }
    );
  } else if (pose === 'sit') {
    strokes.push(
      { points: polyline([[cx - 16 * s, neckY + 22 * s], [cx, neckY + 12 * s], [cx + 20 * s, neckY + 22 * s]]), width: 3.2 },
      { points: polyline([[cx, hipY], [cx + 24 * s, hipY + 4 * s], [cx + 24 * s, hipY + 28 * s]]), width: 3.4 }
    );
  } else if (pose === 'think') {
    strokes.push(
      { points: polyline([[cx - 18 * s, neckY + 24 * s], [cx, neckY + 12 * s], [cx + 16 * s, neckY + 18 * s], [cx + 8 * s, headY + r * 0.7]]), width: 3.2 },
      { points: polyline([[cx - 14 * s, footY], [cx, hipY], [cx + 14 * s, footY]]), width: 3.4 }
    );
  } else {
    strokes.push(
      { points: polyline([[cx - 20 * s, neckY + 24 * s], [cx, neckY + 10 * s], [cx + 20 * s, neckY + 24 * s]]), width: 3.2 },
      { points: polyline([[cx - 15 * s, footY], [cx, hipY], [cx + 15 * s, footY]]), width: 3.4 }
    );
  }
  return strokes;
}

export function heartPath(cx: number, cy: number, s = 1): Point[] {
  return [
    ...quad(cx, cy + 44 * s, cx - 54 * s, cy + 12 * s, cx - 46 * s, cy - 22 * s),
    ...quad(cx - 46 * s, cy - 22 * s, cx - 36 * s, cy - 46 * s, cx - 12 * s, cy - 38 * s),
    ...quad(cx - 12 * s, cy - 38 * s, cx - 2 * s, cy - 32 * s, cx, cy - 20 * s),
    ...quad(cx, cy - 20 * s, cx + 2 * s, cy - 32 * s, cx + 12 * s, cy - 38 * s),
    ...quad(cx + 12 * s, cy - 38 * s, cx + 36 * s, cy - 46 * s, cx + 46 * s, cy - 22 * s),
    ...quad(cx + 46 * s, cy - 22 * s, cx + 54 * s, cy + 12 * s, cx, cy + 44 * s),
  ];
}

export function cloudPath(cx: number, cy: number, s = 1): Point[] {
  return [
    ...arc(cx - 34 * s, cy + 6 * s, 22 * s, 20 * s, 90, 290, 12),
    ...arc(cx - 6 * s, cy - 12 * s, 28 * s, 24 * s, 190, 355, 12),
    ...arc(cx + 30 * s, cy + 4 * s, 24 * s, 22 * s, -65, 95, 12),
    ...line(cx + 30 * s, cy + 26 * s, cx - 34 * s, cy + 26 * s, 8),
  ];
}
