import { CaptionStyle, IllustrationId, Scene, StoryProject } from '../types/story';
import { ILLUSTRATIONS, Point, SketchStroke } from './illustrations';
import { THEMES, ThemePalette } from './themes';

// Deterministic pseudo-random helper for organic hand-drawn jitter without chaotic flicker
function hash2d(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.65;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

function easeInOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Compute stroke arc lengths for accurate progressive drawing
function strokeLength(pts: Point[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return len;
}

function wobblePoints(pts: Point[], seed: number, boilFrame: number, amount = 0.78): Point[] {
  return pts.map((p, idx) => {
    const jx = (hash2d(seed + idx * 1.3, boilFrame * 3.7) - 0.5) * 2 * amount;
    const jy = (hash2d(seed + idx * 2.1 + 19, boilFrame * 5.3) - 0.5) * 2 * amount;
    return { x: p.x + jx, y: p.y + jy };
  });
}

/**
 * Draws a subtle organic watercolor backdrop halo + animated hand-drawn sparkles
 * behind focal illustrations so sketches pop off the whiteboard with depth.
 */
function drawSketchBackdropHalo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  accentColor: string,
  palette: ThemePalette,
  progress: number,
  sceneTime: number
) {
  const p = easeOutCubic(progress);
  if (p <= 0.01) return;

  ctx.save();
  // Soft atmospheric accent wash
  const grad = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius * 1.15);
  grad.addColorStop(0, hexToRgba(accentColor, (palette.isDark ? 0.22 : 0.18) * p));
  grad.addColorStop(0.65, hexToRgba(accentColor, (palette.isDark ? 0.07 : 0.06) * p));
  grad.addColorStop(1, hexToRgba(accentColor, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Organic hand-drawn dashed aura ring
  ctx.strokeStyle = hexToRgba(accentColor, (palette.isDark ? 0.28 : 0.26) * p);
  ctx.lineWidth = Math.max(1.8, radius * 0.012);
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.ellipse(
    cx,
    cy,
    radius * 0.86 * p,
    radius * 0.82 * p,
    Math.sin(sceneTime * 0.6) * 0.05,
    0,
    Math.PI * 2
  );
  ctx.stroke();
  ctx.setLineDash([]);

  // Floating tiny 4-point hand-drawn sparkles around completed sketch
  if (progress > 0.55) {
    const sparkAlpha = Math.min(1, (progress - 0.55) / 0.35);
    const sparkles = [
      { ang: -2.4, dist: 0.94, sz: 0.065, phase: 0 },
      { ang: -0.55, dist: 0.98, sz: 0.055, phase: 1.7 },
      { ang: 0.72, dist: 0.92, sz: 0.05, phase: 3.1 },
      { ang: 2.55, dist: 0.96, sz: 0.048, phase: 4.5 },
    ];
    sparkles.forEach((sp) => {
      const pulse = 0.78 + 0.22 * Math.sin(sceneTime * 3.2 + sp.phase);
      const sx = cx + Math.cos(sp.ang) * radius * sp.dist;
      const sy = cy + Math.sin(sp.ang) * radius * sp.dist;
      const r = radius * sp.sz * pulse;
      drawSparkle(ctx, sx, sy, r, accentColor, sparkAlpha * 0.85);
    });
  }

  ctx.restore();
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws an illustration inside (x, y, size, size) with progressive double-pass
 * hand-inked stroke animation, soft shadow depth, and optional animated drawing pen.
 */
export function drawSketchIllustration(
  ctx: CanvasRenderingContext2D,
  illustrationId: IllustrationId,
  x: number,
  y: number,
  size: number,
  progress: number, // 0..1
  palette: ThemePalette,
  accentColor: string,
  boilFrame: number,
  showPen: boolean,
  sceneTime = 0,
  withHalo = true
): void {
  const def = ILLUSTRATIONS[illustrationId];
  if (!def || def.strokes.length === 0) return;

  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0.001) return;

  const floatY = p >= 0.92 ? Math.sin(sceneTime * 2.3) * (size * 0.012) : 0;

  if (withHalo) {
    drawSketchBackdropHalo(
      ctx,
      x + size / 2,
      y + size / 2 + floatY,
      size * 0.52,
      accentColor,
      palette,
      p,
      sceneTime
    );
  }

  const scale = size / 200;
  const lengths = def.strokes.map((s) => Math.max(1, strokeLength(s.points)));
  const totalLen = lengths.reduce((acc, v) => acc + v, 0);
  const targetLen = totalLen * p;

  ctx.save();
  ctx.translate(x, y + floatY);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  let accumulated = 0;
  let penTip: Point | null = null;

  for (let i = 0; i < def.strokes.length; i++) {
    const stroke: SketchStroke = def.strokes[i];
    const len = lengths[i];
    if (accumulated >= targetLen) break;

    const strokeFrac = Math.min(1, (targetLen - accumulated) / len);
    const pts = wobblePoints(stroke.points, i * 37 + 11, boilFrame, 0.72);

    // Soft offset watercolor/marker fill once stroke is >= 70% complete
    if (stroke.fill && strokeFrac > 0.7) {
      const fillAlpha = Math.min(1, (strokeFrac - 0.7) / 0.3);
      ctx.save();
      ctx.translate(2.5, 2.5);
      ctx.beginPath();
      pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.closePath();
      if (stroke.role === 'accent-fill') {
        ctx.fillStyle = hexToRgba(accentColor, (palette.isDark ? 0.3 : 0.28) * fillAlpha);
      } else if (stroke.role === 'accent') {
        ctx.fillStyle = hexToRgba(accentColor, 0.88 * fillAlpha);
      } else {
        ctx.fillStyle = hexToRgba(palette.stroke, 0.14 * fillAlpha);
      }
      ctx.fill();
      ctx.restore();
    }

    // Determine stroke color
    let color = palette.stroke;
    if (stroke.role === 'accent') color = accentColor;
    else if (stroke.role === 'accent-fill') color = palette.stroke;
    else if (stroke.role === 'muted') color = palette.inkMuted;

    // Collect partial polyline points up to strokeFrac
    const drawDist = len * strokeFrac;
    let walked = 0;
    const partialPts: Point[] = [pts[0]];
    let lastDrawn: Point = pts[0];

    for (let j = 1; j < pts.length; j++) {
      const segLen = Math.hypot(pts[j].x - pts[j - 1].x, pts[j].y - pts[j - 1].y);
      if (walked + segLen <= drawDist || strokeFrac >= 0.999) {
        partialPts.push(pts[j]);
        walked += segLen;
        lastDrawn = pts[j];
      } else {
        const remain = Math.max(0, drawDist - walked);
        const r = segLen > 0 ? remain / segLen : 0;
        const ix = pts[j - 1].x + (pts[j].x - pts[j - 1].x) * r;
        const iy = pts[j - 1].y + (pts[j].y - pts[j - 1].y) * r;
        partialPts.push({ x: ix, y: iy });
        lastDrawn = { x: ix, y: iy };
        break;
      }
    }

    // Pass 1: Soft shadow / depth stroke underneath
    if (stroke.role !== 'muted') {
      ctx.save();
      ctx.strokeStyle = palette.isDark
        ? hexToRgba(stroke.role === 'accent' ? accentColor : '#000000', 0.28)
        : 'rgba(15, 23, 42, 0.08)';
      ctx.lineWidth = (stroke.width ?? 3.6) + 1.8;
      if (stroke.dash) ctx.setLineDash(stroke.dash);
      ctx.beginPath();
      partialPts.forEach((pt, idx) =>
        idx === 0 ? ctx.moveTo(pt.x + 2, pt.y + 3) : ctx.lineTo(pt.x + 2, pt.y + 3)
      );
      ctx.stroke();
      ctx.restore();
    }

    // Pass 2: Primary crisp ink stroke
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = (stroke.width ?? 3.5) * 1.08;
    if (stroke.dash) ctx.setLineDash(stroke.dash);
    ctx.beginPath();
    partialPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
    ctx.restore();

    // Pass 3: Subtle hand-sketched secondary over-stroke for authentic artist ink texture
    if (!stroke.dash && partialPts.length > 2) {
      ctx.save();
      ctx.strokeStyle = hexToRgba(color === palette.stroke ? palette.stroke : accentColor, 0.25);
      ctx.lineWidth = Math.max(1.2, (stroke.width ?? 3.4) * 0.48);
      ctx.beginPath();
      partialPts.forEach((pt, idx) => {
        const ox = (hash2d(i * 17 + idx, boilFrame + 3) - 0.5) * 2.4;
        const oy = (hash2d(i * 23 + idx, boilFrame + 9) - 0.5) * 2.4;
        if (idx === 0) ctx.moveTo(pt.x + ox, pt.y + oy);
        else ctx.lineTo(pt.x + ox, pt.y + oy);
      });
      ctx.stroke();
      ctx.restore();
    }

    if (strokeFrac < 1) {
      penTip = lastDrawn;
    }
    accumulated += len;
  }

  // Animated whiteboard marker pen at the active stroke tip
  if (showPen && penTip && p < 0.98) {
    drawAnimatedPen(ctx, penTip.x, penTip.y, palette, accentColor);
  }

  ctx.restore();
}

function drawAnimatedPen(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  palette: ThemePalette,
  accentColor: string
) {
  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(-0.62);

  // Soft drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(12, 6, 16, 4.5, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Nib tip
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(11, -4.5);
  ctx.lineTo(11, 4.5);
  ctx.closePath();
  ctx.fill();

  // Barrel
  ctx.fillStyle = palette.isDark ? '#F1F5F9' : '#181C26';
  ctx.strokeStyle = palette.isDark ? '#0F172A' : '#090B10';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(10, -6.5, 50, 13, 3.5);
  ctx.fill();
  ctx.stroke();

  // Accent grip band
  ctx.fillStyle = accentColor;
  ctx.fillRect(16, -6, 9, 12);

  // Metallic clip detail
  ctx.fillStyle = palette.isDark ? '#94A3B8' : '#475569';
  ctx.beginPath();
  ctx.roundRect(57, -5.5, 10, 11, 2.5);
  ctx.fill();

  ctx.restore();
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: ThemePalette,
  accentColor: string,
  paperTexture: boolean,
  sceneTime: number
) {
  // Base studio gradient
  const grad = ctx.createRadialGradient(
    w * 0.5,
    h * 0.38,
    w * 0.05,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.78
  );
  grad.addColorStop(0, palette.bg);
  grad.addColorStop(1, palette.bgSecondary);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle breathing ambient accent glow orbs in corners for modern depth
  ctx.save();
  const drift = Math.sin(sceneTime * 0.55) * w * 0.015;
  const g1 = ctx.createRadialGradient(
    w * 0.14 + drift,
    h * 0.18,
    0,
    w * 0.14 + drift,
    h * 0.18,
    Math.max(w, h) * 0.42
  );
  g1.addColorStop(0, hexToRgba(accentColor, palette.isDark ? 0.12 : 0.09));
  g1.addColorStop(1, hexToRgba(accentColor, 0));
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const g2 = ctx.createRadialGradient(
    w * 0.88 - drift,
    h * 0.82,
    0,
    w * 0.88 - drift,
    h * 0.82,
    Math.max(w, h) * 0.4
  );
  g2.addColorStop(0, hexToRgba(accentColor, palette.isDark ? 0.1 : 0.075));
  g2.addColorStop(1, hexToRgba(accentColor, 0));
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  if (paperTexture) {
    ctx.save();
    if (palette.gridType === 'dots') {
      ctx.fillStyle = palette.gridColor;
      const spacing = Math.round(Math.min(w, h) * 0.036);
      for (let gx = spacing; gx < w; gx += spacing) {
        for (let gy = spacing; gy < h; gy += spacing) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (palette.gridType === 'lines') {
      ctx.strokeStyle = palette.gridColor;
      ctx.lineWidth = 1.2;
      const step = Math.round(h * 0.055);
      for (let gy = step * 2; gy < h; gy += step) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(220, 68, 55, 0.14)';
      ctx.beginPath();
      ctx.moveTo(w * 0.065, 0);
      ctx.lineTo(w * 0.065, h);
      ctx.stroke();
    } else if (palette.gridType === 'subtle-grid') {
      ctx.strokeStyle = palette.gridColor;
      ctx.lineWidth = 1;
      const step = Math.round(Math.min(w, h) * 0.055);
      for (let gx = step; gx < w; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = step; gy < h; gy += step) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Subtle editorial vignette around edges
  ctx.save();
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    Math.min(w, h) * 0.38,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.72
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, palette.isDark ? 'rgba(0,0,0,0.34)' : 'rgba(20,16,10,0.06)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/**
 * Minimalist hand-drawn curved arrow connecting headline to visual focal point.
 */
function drawCurvedPointer(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  accentColor: string,
  progress: number,
  scale: number
) {
  const p = easeOutCubic(progress);
  if (p <= 0.02) return;
  ctx.save();
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3.2 * scale;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.85 * p;

  const steps = 18;
  const maxStep = Math.max(1, Math.floor(steps * p));
  ctx.beginPath();
  let lastX = x1;
  let lastY = y1;
  let prevX = x1;
  let prevY = y1;
  for (let i = 0; i <= maxStep; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const px = mt * mt * x1 + 2 * mt * t * cx + t * t * x2;
    const py = mt * mt * y1 + 2 * mt * t * cy + t * t * y2;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
    prevX = lastX;
    prevY = lastY;
    lastX = px;
    lastY = py;
  }
  ctx.stroke();

  // Arrowhead at end
  if (p > 0.75) {
    const ang = Math.atan2(lastY - prevY, lastX - prevX);
    const headLen = 14 * scale;
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(lastX - headLen * Math.cos(ang - 0.45), lastY - headLen * Math.sin(ang - 0.45));
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(lastX - headLen * Math.cos(ang + 0.45), lastY - headLen * Math.sin(ang + 0.45));
    ctx.stroke();
  }
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

/**
 * Draws springy kinetic headline text with expressive animated highlights
 * (marker swipe, double swoosh underline, hand-drawn oval, or tilted sticker pill).
 */
function drawKineticHeadline(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  x: number,
  y: number,
  maxWidth: number,
  fontSize: number,
  align: 'left' | 'center',
  sceneTime: number,
  palette: ThemePalette,
  boilFrame: number
): number {
  ctx.save();
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
  ctx.textBaseline = 'top';

  const lines = wrapTextLines(ctx, scene.headline, maxWidth);
  const lineHeight = fontSize * 1.24;
  const highlightLower = scene.highlightWord.trim().toLowerCase();

  let wordIdx = 0;

  lines.forEach((lineStr, lineIndex) => {
    const lineWidth = ctx.measureText(lineStr).width;
    let cursorX = align === 'center' ? x - lineWidth / 2 : x;
    const lineY = y + lineIndex * lineHeight;

    const words = lineStr.split(' ');
    const spaceW = ctx.measureText(' ').width;

    words.forEach((word) => {
      const cleanWord = word.replace(/[^a-zA-Z0-9%$₹]/g, '').toLowerCase();
      const isHighlighted =
        highlightLower.length > 0 &&
        (highlightLower.split(/\s+/).includes(cleanWord) ||
          cleanWord === highlightLower ||
          (cleanWord.length > 2 && highlightLower.includes(cleanWord)));

      const wordStart = 0.04 + wordIdx * 0.085;
      const rawT = Math.max(0, Math.min(1, (sceneTime - wordStart) / 0.34));
      const pop = easeOutBack(rawT);
      const alpha = easeOutCubic(rawT);
      const wordW = ctx.measureText(word).width;

      if (alpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = alpha;
        const slideY = (1 - pop) * (fontSize * 0.22);
        const cxWord = cursorX + wordW / 2;
        const cyWord = lineY + fontSize * 0.55 + slideY;
        const sc = 0.9 + 0.1 * pop;

        ctx.translate(cxWord, cyWord);
        ctx.scale(sc, sc);
        ctx.translate(-cxWord, -cyWord);

        // Animated highlight decoration behind/around keyword
        if (isHighlighted) {
          const hlProg = easeOutCubic((sceneTime - (wordStart + 0.12)) / 0.34);
          if (hlProg > 0.01) {
            drawWordHighlight(
              ctx,
              cursorX,
              lineY + slideY,
              wordW,
              fontSize,
              scene.highlightStyle,
              scene.accentColor,
              hlProg,
              palette,
              boilFrame + wordIdx
            );
          }
        }

        // Subtle dark-mode text glow for highlighted words
        if (isHighlighted && palette.isDark && scene.highlightStyle !== 'pill') {
          ctx.shadowColor = hexToRgba(scene.accentColor, 0.45);
          ctx.shadowBlur = 18;
        }

        // Draw word text
        if (isHighlighted && scene.highlightStyle === 'pill') {
          ctx.fillStyle = '#0F1117';
        } else if (isHighlighted && scene.highlightStyle === 'marker' && !palette.isDark) {
          ctx.fillStyle = palette.ink;
        } else if (isHighlighted && palette.isDark && scene.highlightStyle !== 'marker') {
          ctx.fillStyle = scene.accentColor;
        } else {
          ctx.fillStyle = palette.ink;
        }

        ctx.fillText(word, cursorX, lineY + slideY);
        ctx.restore();
      }

      cursorX += wordW + spaceW;
      wordIdx++;
    });
  });

  ctx.restore();
  return y + lines.length * lineHeight;
}

function drawWordHighlight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  style: Scene['highlightStyle'],
  accentColor: string,
  progress: number,
  palette: ThemePalette,
  seed: number
) {
  ctx.save();
  const padX = h * 0.16;
  const padY = h * 0.07;

  if (style === 'marker') {
    // Expressive dual-stroke angled highlighter brush sweep
    const drawW = (w + padX * 2) * progress;
    ctx.fillStyle = hexToRgba(accentColor, palette.isDark ? 0.34 : 0.42);
    ctx.beginPath();
    ctx.moveTo(x - padX, y + h * 0.24);
    ctx.lineTo(x - padX + drawW, y + h * 0.16);
    ctx.lineTo(x - padX + drawW - 5, y + h * 1.03);
    ctx.lineTo(x - padX - 4, y + h * 1.08);
    ctx.closePath();
    ctx.fill();

    // Brighter core ink streak
    ctx.fillStyle = hexToRgba(accentColor, palette.isDark ? 0.22 : 0.28);
    ctx.beginPath();
    ctx.moveTo(x - padX * 0.6, y + h * 0.42);
    ctx.lineTo(x - padX * 0.6 + drawW * 0.94, y + h * 0.36);
    ctx.lineTo(x - padX * 0.6 + drawW * 0.92, y + h * 0.88);
    ctx.lineTo(x - padX * 0.6 - 3, y + h * 0.92);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'pill') {
    // Dynamic tilted sticker badge with offset ink shadow
    const pw = (w + padX * 2.2) * progress;
    const ph = h * 1.14;
    ctx.translate(x + w / 2, y + h * 0.54);
    ctx.rotate(-0.025);
    ctx.translate(-(x + w / 2), -(y + h * 0.54));

    ctx.fillStyle = palette.isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.18)';
    ctx.beginPath();
    ctx.roundRect(x - padX * 1.1 + 4, y - padY + 5, pw, ph, h * 0.22);
    ctx.fill();

    ctx.fillStyle = accentColor;
    ctx.strokeStyle = palette.isDark ? '#0B0D12' : palette.stroke;
    ctx.lineWidth = Math.max(2, h * 0.038);
    ctx.beginPath();
    ctx.roundRect(x - padX * 1.1, y - padY, pw, ph, h * 0.22);
    ctx.fill();
    ctx.stroke();
  } else if (style === 'underline') {
    // Energetic double curved brush swoosh underline
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = Math.max(4, h * 0.095);
    ctx.lineCap = 'round';
    const endX = x + w * progress;
    const uy = y + h * 1.06;
    ctx.beginPath();
    ctx.moveTo(x - 3, uy + 2 + (hash2d(seed, 1) - 0.5) * 3);
    ctx.quadraticCurveTo(x + (endX - x) * 0.48, uy - 5, endX + 3, uy + 1);
    ctx.stroke();

    // Fine second accent swoosh underneath
    if (progress > 0.35) {
      const p2 = (progress - 0.35) / 0.65;
      ctx.lineWidth = Math.max(2.2, h * 0.045);
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.08, uy + h * 0.14);
      ctx.quadraticCurveTo(
        x + w * 0.08 + w * 0.72 * p2 * 0.5,
        uy + h * 0.09,
        x + w * 0.08 + w * 0.78 * p2,
        uy + h * 0.16
      );
      ctx.stroke();
    }
  } else if (style === 'circle') {
    // Expressive hand-drawn double-loop marker oval
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = Math.max(3.5, h * 0.075);
    ctx.lineCap = 'round';
    const cx = x + w / 2;
    const cy = y + h * 0.54;
    const rx = w * 0.58 + padX;
    const ry = h * 0.66;
    const totalAngle = Math.PI * 2.22 * progress;
    ctx.beginPath();
    for (let i = 0; i <= 32; i++) {
      const frac = i / 32;
      if (frac > progress) break;
      const a = -Math.PI * 0.78 + totalAngle * (frac / Math.max(0.01, progress));
      const wobble = 1 + (hash2d(seed + i, 7) - 0.5) * 0.04;
      const px = cx + Math.cos(a) * rx * wobble;
      const py = cy + Math.sin(a) * ry * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawChapterBadge(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  x: number,
  y: number,
  align: 'left' | 'center',
  scale: number,
  sceneTime: number,
  palette: ThemePalette
) {
  if (!scene.title && !scene.chapterNumber) return;
  const prog = easeOutBack(Math.min(1, sceneTime / 0.36));
  const alpha = easeOutCubic(Math.min(1, sceneTime / 0.25));
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  const label = scene.chapterNumber
    ? `${scene.chapterNumber}  •  ${scene.title.toUpperCase()}`
    : scene.title.toUpperCase();
  const fontSize = Math.round(19 * scale);
  ctx.font = `800 ${fontSize}px "JetBrains Mono", Inter, monospace`;
  const textW = ctx.measureText(label).width;
  const dotGap = 14 * scale;
  const padX = 18 * scale;
  const boxW = textW + padX * 2 + dotGap;
  const boxH = 40 * scale;
  const bx = align === 'center' ? x - boxW / 2 : x;

  ctx.translate(bx + boxW / 2, y + boxH / 2);
  ctx.scale(0.92 + 0.08 * prog, 0.92 + 0.08 * prog);
  ctx.translate(-(bx + boxW / 2), -(y + boxH / 2));

  // Subtle offset shadow
  ctx.fillStyle = hexToRgba(scene.accentColor, palette.isDark ? 0.22 : 0.18);
  ctx.beginPath();
  ctx.roundRect(bx + 3 * scale, y + 4 * scale, boxW, boxH, 999);
  ctx.fill();

  ctx.fillStyle = palette.cardBg;
  ctx.strokeStyle = scene.accentColor;
  ctx.lineWidth = 2.4 * scale;
  ctx.beginPath();
  ctx.roundRect(bx, y, boxW, boxH, 999);
  ctx.fill();
  ctx.stroke();

  // Accent dot
  ctx.fillStyle = scene.accentColor;
  ctx.beginPath();
  ctx.arc(bx + padX, y + boxH / 2, 4.5 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.isDark ? scene.accentColor : palette.ink;
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + padX + dotGap, y + boxH / 2 + 1);
  ctx.restore();
}

function drawSubpoints(
  ctx: CanvasRenderingContext2D,
  points: string[],
  x: number,
  startY: number,
  maxWidth: number,
  fontSize: number,
  sceneTime: number,
  accentColor: string,
  palette: ThemePalette
) {
  const clean = points.filter((p) => p.trim().length > 0);
  if (clean.length === 0) return;

  ctx.save();
  ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
  ctx.textBaseline = 'top';

  let cursorY = startY;
  clean.forEach((pt, idx) => {
    const delay = 0.55 + idx * 0.38;
    const prog = easeOutCubic((sceneTime - delay) / 0.34);
    if (prog <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = prog;
    const offsetX = (1 - prog) * 28;

    // Accent check-pill bullet
    const r = fontSize * 0.42;
    const bx = x + offsetX + r;
    const by = cursorY + fontSize * 0.55;
    ctx.fillStyle = hexToRgba(accentColor, palette.isDark ? 0.22 : 0.2);
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = Math.max(2.2, fontSize * 0.09);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(bx - r * 0.38, by);
    ctx.lineTo(bx - r * 0.06, by + r * 0.34);
    ctx.lineTo(bx + r * 0.42, by - r * 0.32);
    ctx.stroke();

    // Wrapped text
    ctx.fillStyle = palette.isDark ? '#CBD5E1' : palette.inkMuted;
    const wrapped = wrapTextLines(ctx, pt, maxWidth - fontSize * 1.45);
    wrapped.forEach((l, li) => {
      ctx.fillText(l, x + offsetX + fontSize * 1.25, cursorY + li * fontSize * 1.38);
    });
    cursorY += wrapped.length * fontSize * 1.38 + fontSize * 0.52;
    ctx.restore();
  });

  ctx.restore();
}

function drawHandFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: ThemePalette,
  accentColor: string,
  progress: number
) {
  const p = easeOutCubic(progress);
  if (p <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = p;

  // Soft ambient elevation shadow
  ctx.shadowColor = palette.isDark ? 'rgba(0,0,0,0.55)' : 'rgba(15, 23, 42, 0.10)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;

  // Solid offset accent block shadow (editorial sketchbook aesthetic)
  ctx.fillStyle = hexToRgba(accentColor, palette.isDark ? 0.25 : 0.24);
  ctx.beginPath();
  ctx.roundRect(x + 11, y + 11, w, h, 26);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.fillStyle = palette.cardBg;
  ctx.strokeStyle = palette.cardBorder;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 26);
  ctx.fill();
  ctx.stroke();

  // Subtle top accent trim bar inside card
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 26);
  ctx.clip();
  ctx.fillStyle = hexToRgba(accentColor, palette.isDark ? 0.85 : 0.9);
  ctx.fillRect(x, y, w, 6);
  ctx.restore();

  ctx.restore();
}

function drawGrowthChart(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  progress: number,
  palette: ThemePalette
) {
  const pts =
    scene.chartPoints && scene.chartPoints.length >= 2
      ? scene.chartPoints
      : [
          { label: 'Day 1', value: 12 },
          { label: 'Day 30', value: 22 },
          { label: 'Day 90', value: 42 },
          { label: 'Day 180', value: 68 },
          { label: 'Year 1', value: 98 },
        ];

  const p = easeInOutQuad(progress);
  const padL = 56;
  const padB = 56;
  const padT = 36;
  const padR = 36;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const ox = x + padL;
  const oy = y + padT + plotH;

  ctx.save();
  // Axes
  ctx.strokeStyle = palette.stroke;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ox, y + padT);
  ctx.lineTo(ox, oy);
  ctx.lineTo(ox + plotW, oy);
  ctx.stroke();

  // Subtle dashed horizontal grid lines
  ctx.strokeStyle = hexToRgba(palette.inkMuted, 0.2);
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  for (let i = 1; i <= 3; i++) {
    const gy = oy - (plotH * i) / 3;
    ctx.beginPath();
    ctx.moveTo(ox, gy);
    ctx.lineTo(ox + plotW, gy);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const maxVal = Math.max(...pts.map((pt) => pt.value), 100);
  const coords = pts.map((pt, i) => ({
    x: ox + (plotW * i) / (pts.length - 1),
    y: oy - (plotH * pt.value) / maxVal,
    label: pt.label,
    value: pt.value,
  }));

  // Gradient bars + labels
  coords.forEach((c, idx) => {
    const barProg = easeOutCubic((p * pts.length - idx * 0.65) / 1.1);
    if (barProg <= 0.01) return;
    const barW = Math.min(58, (plotW / pts.length) * 0.44);
    const bh = (oy - c.y) * barProg;
    const bGrad = ctx.createLinearGradient(c.x, oy - bh, c.x, oy);
    bGrad.addColorStop(0, hexToRgba(scene.accentColor, palette.isDark ? 0.36 : 0.32));
    bGrad.addColorStop(1, hexToRgba(scene.accentColor, 0.05));
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.roundRect(c.x - barW / 2, oy - bh, barW, bh, [10, 10, 0, 0]);
    ctx.fill();

    ctx.fillStyle = palette.inkMuted;
    ctx.font = `700 ${Math.round(w * 0.026)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(c.label, c.x, oy + 28);
  });

  // Glowing animated area + curve
  if (p > 0.05) {
    const totalSegs = coords.length - 1;
    const segPos = p * totalSegs;

    const curvePts: Point[] = [{ x: coords[0].x, y: coords[0].y }];
    for (let i = 0; i < totalSegs; i++) {
      if (segPos >= i + 1) {
        curvePts.push({ x: coords[i + 1].x, y: coords[i + 1].y });
      } else if (segPos > i) {
        const f = segPos - i;
        curvePts.push({
          x: coords[i].x + (coords[i + 1].x - coords[i].x) * f,
          y: coords[i].y + (coords[i + 1].y - coords[i].y) * f,
        });
      }
    }

    // Translucent area under curve
    if (curvePts.length >= 2) {
      const aGrad = ctx.createLinearGradient(ox, y + padT, ox, oy);
      aGrad.addColorStop(0, hexToRgba(scene.accentColor, 0.22));
      aGrad.addColorStop(1, hexToRgba(scene.accentColor, 0));
      ctx.fillStyle = aGrad;
      ctx.beginPath();
      ctx.moveTo(curvePts[0].x, oy);
      curvePts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
      ctx.lineTo(curvePts[curvePts.length - 1].x, oy);
      ctx.closePath();
      ctx.fill();
    }

    ctx.save();
    ctx.strokeStyle = scene.accentColor;
    ctx.lineWidth = 5.5;
    ctx.shadowColor = hexToRgba(scene.accentColor, 0.45);
    ctx.shadowBlur = 12;
    ctx.beginPath();
    curvePts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
    ctx.restore();

    // Milestone nodes + top value pill on latest reached node
    coords.forEach((c, i) => {
      if (segPos >= i) {
        ctx.fillStyle = palette.cardBg;
        ctx.strokeStyle = scene.accentColor;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (i === coords.length - 1 && segPos >= i) {
          const tag = `${c.value}%`;
          ctx.font = `800 ${Math.round(w * 0.025)}px "JetBrains Mono", monospace`;
          const tw = ctx.measureText(tag).width + 18;
          ctx.fillStyle = scene.accentColor;
          ctx.beginPath();
          ctx.roundRect(c.x - tw / 2, c.y - 40, tw, 28, 999);
          ctx.fill();
          ctx.fillStyle = '#0F1117';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tag, c.x, c.y - 25);
        }
      }
    });
  }

  ctx.restore();
}

/**
 * Renders 4 attractive, high-retention YouTube-grade kinetic caption styles:
 * - 'highlight-pop' (Default: floating glass card with spring-popping active word badge)
 * - 'clean-outline' (Bold outlined Shorts/Reels creator captions with zero bulky box)
 * - 'karaoke-pill' (Minimalist studio bar with live progress underline)
 * - 'editorial-box' (Warm sketchbook bordered ribbon with marker sweep)
 */
function drawKineticCaptions(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  captionStyle: CaptionStyle,
  w: number,
  h: number,
  sceneProgress: number,
  palette: ThemePalette,
  isVertical: boolean
) {
  const words = scene.narration.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return;

  const chunkSize = isVertical ? 4 : 6;
  const chunks: string[][] = [];
  for (let i = 0; i < words.length; i += chunkSize) {
    chunks.push(words.slice(i, i + chunkSize));
  }

  const totalWords = words.length;
  const exactWordPos = sceneProgress * totalWords;
  const currentWordGlobal = Math.min(totalWords - 1, Math.floor(exactWordPos));
  const wordLocalFrac = exactWordPos - Math.floor(exactWordPos); // 0..1 inside active word
  const popSpring = easeOutBack(Math.min(1, wordLocalFrac / 0.35));

  const chunkIdx = Math.floor(currentWordGlobal / chunkSize);
  const activeInChunk = currentWordGlobal % chunkSize;
  const currentChunk = chunks[chunkIdx] || [];
  if (currentChunk.length === 0) return;

  const accent = scene.accentColor || palette.defaultAccent;
  const baseFontSize =
    captionStyle === 'clean-outline'
      ? isVertical
        ? Math.round(w * 0.056)
        : Math.round(h * 0.048)
      : isVertical
      ? Math.round(w * 0.046)
      : Math.round(h * 0.039);

  ctx.save();
  ctx.font = `800 ${baseFontSize}px "Plus Jakarta Sans", Inter, system-ui, sans-serif`;
  ctx.textBaseline = 'middle';

  const gap = baseFontSize * 0.36;
  const wordMetrics = currentChunk.map((word) => ctx.measureText(word).width);
  const totalTextW =
    wordMetrics.reduce((acc, width) => acc + width, 0) + gap * (currentChunk.length - 1);

  const bottomMargin = isVertical ? h * 0.075 : h * 0.048;

  if (captionStyle === 'clean-outline') {
    // High-retention creator style: crisp bold text + thick outline + pop-scaled active word
    const cy = h - bottomMargin - baseFontSize * 0.7;
    let cx = (w - totalTextW) / 2;

    currentChunk.forEach((word, idx) => {
      const ww = wordMetrics[idx];
      const isActive = idx === activeInChunk;
      const isNum = /\d/.test(word);
      const sc = isActive ? 1 + 0.16 * popSpring : 1;
      const wCenterX = cx + ww / 2;

      ctx.save();
      ctx.translate(wCenterX, cy);
      ctx.scale(sc, sc);
      if (isActive) ctx.rotate(-0.02);

      // Thick crisp outline + hard shadow
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(8, baseFontSize * 0.22);
      ctx.strokeStyle = 'rgba(10, 12, 18, 0.94)';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;
      ctx.strokeText(word, -ww / 2, 0);

      ctx.shadowColor = isActive ? hexToRgba(accent, 0.55) : 'transparent';
      ctx.shadowBlur = isActive ? 16 : 0;
      ctx.fillStyle = isActive ? accent : isNum ? '#FEF08A' : '#FFFFFF';
      ctx.fillText(word, -ww / 2, 0);
      ctx.restore();

      cx += ww + gap;
    });

    ctx.restore();
    return;
  }

  const padX = baseFontSize * 0.95;
  const padY = baseFontSize * 0.5;
  const pillW = Math.min(w * 0.92, totalTextW + padX * 2);
  const pillH = baseFontSize + padY * 2;
  const pillX = (w - pillW) / 2;
  const pillY = h - pillH - bottomMargin;
  const cy = pillY + pillH / 2;

  if (captionStyle === 'editorial-box') {
    // Sketchbook bordered ribbon with offset accent shadow & marker sweep
    ctx.save();
    ctx.fillStyle = hexToRgba(accent, palette.isDark ? 0.35 : 0.32);
    ctx.beginPath();
    ctx.roundRect(pillX + 6, pillY + 6, pillW, pillH, 16);
    ctx.fill();

    ctx.fillStyle = palette.isDark ? 'rgba(18, 22, 32, 0.94)' : 'rgba(255, 253, 248, 0.96)';
    ctx.strokeStyle = palette.isDark ? hexToRgba(accent, 0.65) : palette.stroke;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 16);
    ctx.fill();
    ctx.stroke();

    // Left accent stripe
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(pillX + 8, pillY + 10, 6, pillH - 20, 4);
    ctx.fill();
    ctx.restore();

    let cx = (w - totalTextW) / 2 + 4;
    currentChunk.forEach((word, idx) => {
      const ww = wordMetrics[idx];
      const isActive = idx === activeInChunk;
      ctx.save();
      if (isActive) {
        ctx.fillStyle = hexToRgba(accent, palette.isDark ? 0.36 : 0.45);
        ctx.beginPath();
        ctx.roundRect(cx - 8, cy - baseFontSize * 0.54, (ww + 16) * Math.min(1, popSpring), baseFontSize * 1.08, 8);
        ctx.fill();
        ctx.fillStyle = palette.isDark ? '#FFFFFF' : palette.ink;
      } else {
        ctx.fillStyle =
          idx < activeInChunk
            ? palette.isDark
              ? '#E2E8F0'
              : palette.ink
            : palette.inkMuted;
      }
      ctx.fillText(word, cx, cy + 1);
      ctx.restore();
      cx += ww + gap;
    });

    ctx.restore();
    return;
  }

  // 'highlight-pop' (Default) & 'karaoke-pill'
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;

  // Sleek dark studio glass pill with subtle top highlight border
  const bgGrad = ctx.createLinearGradient(pillX, pillY, pillX, pillY + pillH);
  bgGrad.addColorStop(0, 'rgba(18, 21, 30, 0.93)');
  bgGrad.addColorStop(1, 'rgba(10, 12, 18, 0.96)');
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 20);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = hexToRgba(accent, 0.36);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle live reading progress bar along bottom edge for karaoke-pill
  if (captionStyle === 'karaoke-pill') {
    const chunkProg = (activeInChunk + wordLocalFrac) / Math.max(1, currentChunk.length);
    ctx.fillStyle = hexToRgba(accent, 0.2);
    ctx.fillRect(pillX + 18, pillY + pillH - 6, pillW - 36, 3.5);
    ctx.fillStyle = accent;
    ctx.fillRect(pillX + 18, pillY + pillH - 6, (pillW - 36) * Math.min(1, chunkProg), 3.5);
  }
  ctx.restore();

  let cx = (w - totalTextW) / 2;
  currentChunk.forEach((word, idx) => {
    const ww = wordMetrics[idx];
    const isActive = idx === activeInChunk;
    const isNum = /\d/.test(word);

    if (isActive) {
      const sc = captionStyle === 'highlight-pop' ? 1 + 0.1 * popSpring : 1.03;
      const wCenterX = cx + ww / 2;

      ctx.save();
      ctx.translate(wCenterX, cy);
      ctx.scale(sc, sc);

      // Glowing vibrant active-word badge
      ctx.shadowColor = hexToRgba(accent, 0.5);
      ctx.shadowBlur = 14;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(-ww / 2 - 11, -baseFontSize * 0.63, ww + 22, baseFontSize * 1.26, 11);
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#0B0D12';
      ctx.fillText(word, -ww / 2, 1);
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle =
        idx < activeInChunk
          ? '#F8FAFC'
          : isNum
          ? hexToRgba(accent, 0.92)
          : 'rgba(226, 232, 240, 0.68)';
      ctx.fillText(word, cx, cy + 1);
      ctx.restore();
    }

    cx += ww + gap;
  });

  ctx.restore();
}

export interface MediaCache {
  images: Map<string, HTMLImageElement>;
  videos: Map<string, HTMLVideoElement>;
}

function drawSceneMedia(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  mediaCache?: MediaCache
): boolean {
  if (!scene.media || !mediaCache) return false;
  const source =
    scene.media.type === 'video'
      ? mediaCache.videos.get(scene.media.url)
      : mediaCache.images.get(scene.media.url);

  if (!source) return false;
  const sw = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const sh = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  if (!sw || !sh) return false;

  ctx.save();
  ctx.globalAlpha = scene.media.opacity ?? 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, scene.media.fit === 'background' ? 0 : 18);
  ctx.clip();

  const scale = Math.max(w / sw, h / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  ctx.drawImage(source, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
  return true;
}

/**
 * Renders a single scene at a specific local time `sceneTime` (in seconds).
 */
export function renderSceneLayer(
  ctx: CanvasRenderingContext2D,
  project: StoryProject,
  scene: Scene,
  sceneTime: number,
  w: number,
  h: number,
  mediaCache?: MediaCache
) {
  const palette = THEMES[project.theme] || THEMES.whiteboard;
  const isVertical = h > w;
  const duration = Math.max(0.5, scene.duration);
  const sceneProgress = Math.max(0, Math.min(1, sceneTime / duration));
  const sketchWindow = Math.max(0.2, Math.min(0.95, scene.sketchDuration || 0.58));
  const sketchProgress = easeOutCubic(Math.min(1, sceneProgress / sketchWindow));
  const boilFrame = project.handBoil ? Math.floor(sceneTime * 6) : 0;
  const uiScale = isVertical ? w / 1080 : w / 1920;

  ctx.save();

  // Studio background with ambient accent wash & vignette
  drawBackground(ctx, w, h, palette, scene.accentColor, project.paperTexture, sceneTime);

  // Optional full-bleed background media
  if (scene.media?.fit === 'background') {
    drawSceneMedia(ctx, scene, 0, 0, w, h, mediaCache);
    ctx.fillStyle = palette.isDark ? 'rgba(10,12,18,0.62)' : 'rgba(250,249,246,0.72)';
    ctx.fillRect(0, 0, w, h);
  }

  // Camera motion transform
  ctx.save();
  let camScale = 1;
  let camX = 0;
  let camY = 0;
  if (scene.camera === 'zoom-in') {
    camScale = 1 + sceneProgress * 0.055;
  } else if (scene.camera === 'zoom-out') {
    camScale = 1.055 - sceneProgress * 0.055;
  } else if (scene.camera === 'pan-left') {
    camScale = 1.04;
    camX = (0.5 - sceneProgress) * w * 0.03;
  } else if (scene.camera === 'pan-right') {
    camScale = 1.04;
    camX = (sceneProgress - 0.5) * w * 0.03;
  } else if (scene.camera === 'float') {
    camScale = 1.02;
    camY = Math.sin(sceneProgress * Math.PI * 2) * h * 0.008;
  }
  ctx.translate(w / 2 + camX, h / 2 + camY);
  ctx.scale(camScale, camScale);
  ctx.translate(-w / 2, -h / 2);

  // Top chapter progress bar (segmented up to 24 scenes, continuous + visual counter badge for 25-200 visuals)
  const sceneIdx = project.scenes.findIndex((s) => s.id === scene.id);
  const totalScenes = Math.max(1, project.scenes.length);
  if (totalScenes <= 24) {
    const segW = (w - 120 * uiScale) / totalScenes;
    for (let i = 0; i < totalScenes; i++) {
      const bx = 60 * uiScale + i * segW;
      const by = 28 * uiScale;
      ctx.fillStyle = hexToRgba(palette.inkMuted, 0.16);
      ctx.beginPath();
      ctx.roundRect(bx, by, Math.max(4, segW - 10 * uiScale), 6 * uiScale, 4);
      ctx.fill();
      if (i <= sceneIdx) {
        const fillFrac = i < sceneIdx ? 1 : sceneProgress;
        ctx.fillStyle = scene.accentColor;
        ctx.beginPath();
        ctx.roundRect(bx, by, Math.max(2, (segW - 10 * uiScale) * fillFrac), 6 * uiScale, 4);
        ctx.fill();
      }
    }
  } else {
    const barX = 60 * uiScale;
    const barY = 28 * uiScale;
    const barW = w - 210 * uiScale;
    const overallProg = (Math.max(0, sceneIdx) + sceneProgress) / totalScenes;
    ctx.fillStyle = hexToRgba(palette.inkMuted, 0.18);
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 7 * uiScale, 4);
    ctx.fill();
    ctx.fillStyle = scene.accentColor;
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(8 * uiScale, barW * overallProg), 7 * uiScale, 4);
    ctx.fill();

    // Subtle visual counter badge on top right (e.g. "42 / 120")
    ctx.save();
    ctx.font = `700 ${Math.round(18 * uiScale)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = palette.inkMuted;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.max(1, sceneIdx + 1)} / ${totalScenes}`, w - 60 * uiScale, barY + 4 * uiScale);
    ctx.restore();
  }

  // Layout-specific rendering
  const marginX = (isVertical ? 76 : 112) * uiScale;
  const bottomSafe = project.showCaptions ? (isVertical ? 245 : 158) * uiScale : 72 * uiScale;
  const contentTop = (isVertical ? 108 : 84) * uiScale;
  const contentH = h - contentTop - bottomSafe;

  if (scene.layout === 'hook-slam') {
    const sketchSize = (isVertical ? 410 : 340) * uiScale;
    const cx = w / 2;
    drawChapterBadge(ctx, scene, cx, contentTop + 14 * uiScale, 'center', uiScale, sceneTime, palette);

    const headlineFont = Math.round((isVertical ? 78 : 88) * uiScale);
    const headlineY = contentTop + (isVertical ? 114 : 88) * uiScale;
    const afterHeadlineY = drawKineticHeadline(
      ctx,
      scene,
      cx,
      headlineY,
      w - marginX * 2,
      headlineFont,
      'center',
      sceneTime,
      palette,
      boilFrame
    );

    const visualY = Math.min(h - bottomSafe - sketchSize + 8 * uiScale, afterHeadlineY + 20 * uiScale);

    // Subtle hand-drawn curved accent arrow pointing from headline toward sketch
    if (!isVertical && scene.illustration !== 'none') {
      drawCurvedPointer(
        ctx,
        cx - sketchSize * 0.85,
        afterHeadlineY + 12 * uiScale,
        cx - sketchSize * 0.92,
        visualY + sketchSize * 0.42,
        cx - sketchSize * 0.56,
        visualY + sketchSize * 0.48,
        scene.accentColor,
        (sceneTime - 0.5) / 0.45,
        uiScale
      );
    }

    if (scene.media?.fit === 'framed') {
      drawHandFrame(ctx, cx - sketchSize * 0.72, visualY, sketchSize * 1.44, sketchSize * 0.9, palette, scene.accentColor, sketchProgress);
      drawSceneMedia(ctx, scene, cx - sketchSize * 0.72 + 8, visualY + 12, sketchSize * 1.44 - 16, sketchSize * 0.9 - 20, mediaCache);
    } else {
      drawSketchIllustration(
        ctx,
        scene.illustration,
        cx - sketchSize / 2,
        visualY,
        sketchSize,
        sketchProgress,
        palette,
        scene.accentColor,
        boilFrame,
        scene.showPen,
        sceneTime,
        true
      );
    }
  } else if (scene.layout === 'sketch-left' || scene.layout === 'sketch-right') {
    if (isVertical) {
      const sketchSize = 440 * uiScale;
      const cx = w / 2;
      drawChapterBadge(ctx, scene, cx, contentTop + 8 * uiScale, 'center', uiScale, sceneTime, palette);
      const frameY = contentTop + 82 * uiScale;
      drawHandFrame(ctx, cx - sketchSize * 0.56, frameY, sketchSize * 1.12, sketchSize * 1.05, palette, scene.accentColor, sketchProgress);
      if (scene.media?.fit === 'framed') {
        drawSceneMedia(ctx, scene, cx - sketchSize * 0.56 + 10, frameY + 14, sketchSize * 1.12 - 20, sketchSize * 1.05 - 24, mediaCache);
      } else {
        drawSketchIllustration(ctx, scene.illustration, cx - sketchSize / 2, frameY + 14 * uiScale, sketchSize, sketchProgress, palette, scene.accentColor, boilFrame, scene.showPen, sceneTime, true);
      }
      const afterH = drawKineticHeadline(
        ctx,
        scene,
        cx,
        frameY + sketchSize * 1.15,
        w - marginX * 2,
        Math.round(62 * uiScale),
        'center',
        sceneTime,
        palette,
        boilFrame
      );
      drawSubpoints(ctx, scene.subpoints, marginX + 20 * uiScale, afterH + 24 * uiScale, w - marginX * 2 - 40 * uiScale, Math.round(32 * uiScale), sceneTime, scene.accentColor, palette);
    } else {
      const sketchLeft = scene.layout === 'sketch-left';
      const colGap = 86 * uiScale;
      const visualBoxW = 640 * uiScale;
      const visualBoxH = Math.min(contentH - 36 * uiScale, 630 * uiScale);
      const visualX = sketchLeft ? marginX : w - marginX - visualBoxW;
      const visualY = contentTop + (contentH - visualBoxH) / 2;

      const textX = sketchLeft ? marginX + visualBoxW + colGap : marginX;
      const textW = w - marginX * 2 - visualBoxW - colGap;
      const textStartY = contentTop + 52 * uiScale;

      drawHandFrame(ctx, visualX, visualY, visualBoxW, visualBoxH, palette, scene.accentColor, sketchProgress);
      if (scene.media?.fit === 'framed') {
        drawSceneMedia(ctx, scene, visualX + 12, visualY + 16, visualBoxW - 24, visualBoxH - 28, mediaCache);
      } else {
        const sSize = Math.min(visualBoxW, visualBoxH) * 0.82;
        drawSketchIllustration(
          ctx,
          scene.illustration,
          visualX + (visualBoxW - sSize) / 2,
          visualY + (visualBoxH - sSize) / 2 + 4 * uiScale,
          sSize,
          sketchProgress,
          palette,
          scene.accentColor,
          boilFrame,
          scene.showPen,
          sceneTime,
          true
        );
      }

      drawChapterBadge(ctx, scene, textX, textStartY, 'left', uiScale, sceneTime, palette);
      const afterHeadlineY = drawKineticHeadline(
        ctx,
        scene,
        textX,
        textStartY + 68 * uiScale,
        textW,
        Math.round(68 * uiScale),
        'left',
        sceneTime,
        palette,
        boilFrame
      );
      drawSubpoints(
        ctx,
        scene.subpoints,
        textX,
        afterHeadlineY + 34 * uiScale,
        textW,
        Math.round(31 * uiScale),
        sceneTime,
        scene.accentColor,
        palette
      );
    }
  } else if (scene.layout === 'pillar-card') {
    const cardW = w - marginX * 2;
    const cardH = contentH - 20 * uiScale;
    const cardX = marginX;
    const cardY = contentTop + 10 * uiScale;

    drawHandFrame(ctx, cardX, cardY, cardW, cardH, palette, scene.accentColor, Math.min(1, sceneTime / 0.4));

    const numStr = scene.chapterNumber || '01';
    ctx.save();
    ctx.font = `800 ${Math.round((isVertical ? 190 : 240) * uiScale)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = hexToRgba(scene.accentColor, palette.isDark ? 0.13 : 0.14);
    ctx.textBaseline = 'top';
    ctx.fillText(numStr, cardX + 44 * uiScale, cardY + 20 * uiScale);
    ctx.restore();

    if (isVertical) {
      const cx = w / 2;
      drawChapterBadge(ctx, scene, cx, cardY + 56 * uiScale, 'center', uiScale, sceneTime, palette);
      const afterH = drawKineticHeadline(ctx, scene, cx, cardY + 132 * uiScale, cardW - 110 * uiScale, Math.round(64 * uiScale), 'center', sceneTime, palette, boilFrame);
      const sSize = 360 * uiScale;
      drawSketchIllustration(ctx, scene.illustration, cx - sSize / 2, afterH + 22 * uiScale, sSize, sketchProgress, palette, scene.accentColor, boilFrame, scene.showPen, sceneTime, true);
      drawSubpoints(ctx, scene.subpoints, cardX + 64 * uiScale, afterH + sSize + 40 * uiScale, cardW - 128 * uiScale, Math.round(32 * uiScale), sceneTime, scene.accentColor, palette);
    } else {
      const leftW = cardW * 0.56;
      const textX = cardX + 76 * uiScale;
      drawChapterBadge(ctx, scene, textX, cardY + 60 * uiScale, 'left', uiScale, sceneTime, palette);
      const afterH = drawKineticHeadline(ctx, scene, textX, cardY + 130 * uiScale, leftW - 40 * uiScale, Math.round(66 * uiScale), 'left', sceneTime, palette, boilFrame);
      drawSubpoints(ctx, scene.subpoints, textX, afterH + 34 * uiScale, leftW - 40 * uiScale, Math.round(30 * uiScale), sceneTime, scene.accentColor, palette);

      const sSize = Math.min(cardW * 0.34, cardH * 0.78);
      drawSketchIllustration(
        ctx,
        scene.illustration,
        cardX + cardW - sSize - 68 * uiScale,
        cardY + (cardH - sSize) / 2 + 6 * uiScale,
        sSize,
        sketchProgress,
        palette,
        scene.accentColor,
        boilFrame,
        scene.showPen,
        sceneTime,
        true
      );
    }
  } else if (scene.layout === 'split-compare') {
    const cx = w / 2;
    drawChapterBadge(ctx, scene, cx, contentTop + 6 * uiScale, 'center', uiScale, sceneTime, palette);
    const afterH = drawKineticHeadline(
      ctx,
      scene,
      cx,
      contentTop + 68 * uiScale,
      w - marginX * 2,
      Math.round((isVertical ? 58 : 62) * uiScale),
      'center',
      sceneTime,
      palette,
      boilFrame
    );

    const leftData = scene.compareLeft || { label: 'The Trap', points: ['Reactive habits', 'Short-term comfort', 'Linear results'] };
    const rightData = scene.compareRight || { label: 'The System', points: ['Intentional focus', 'Daily compounding', 'Long-term freedom'] };

    const boxTop = afterH + 34 * uiScale;
    const availH = h - bottomSafe - boxTop - 16 * uiScale;

    if (isVertical) {
      const boxW = w - marginX * 2;
      const boxH = (availH - 32 * uiScale) / 2;
      drawCompareBox(ctx, marginX, boxTop, boxW, boxH, leftData.label, leftData.points, '#EF4444', false, sceneTime, palette, uiScale);
      drawCompareBox(ctx, marginX, boxTop + boxH + 32 * uiScale, boxW, boxH, rightData.label, rightData.points, scene.accentColor, true, sceneTime - 0.35, palette, uiScale);
    } else {
      const gap = 56 * uiScale;
      const boxW = (w - marginX * 2 - gap) / 2;
      drawCompareBox(ctx, marginX, boxTop, boxW, availH, leftData.label, leftData.points, '#EF4444', false, sceneTime, palette, uiScale);
      drawCompareBox(ctx, marginX + boxW + gap, boxTop, boxW, availH, rightData.label, rightData.points, scene.accentColor, true, sceneTime - 0.35, palette, uiScale);

      const vsProg = easeOutBack(Math.min(1, (sceneTime - 0.25) / 0.35));
      if (vsProg > 0.01) {
        ctx.save();
        ctx.translate(cx, boxTop + availH / 2);
        ctx.scale(vsProg, vsProg);
        ctx.fillStyle = palette.ink;
        ctx.beginPath();
        ctx.arc(0, 0, 36 * uiScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = scene.accentColor;
        ctx.lineWidth = 3 * uiScale;
        ctx.stroke();
        ctx.fillStyle = palette.bg;
        ctx.font = `800 ${Math.round(24 * uiScale)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('VS', 0, 1);
        ctx.restore();
      }
    }
  } else if (scene.layout === 'big-quote') {
    const cx = w / 2;
    const cy = contentTop + contentH * 0.45;

    ctx.save();
    ctx.font = `700 ${Math.round(200 * uiScale)}px "Caveat", Georgia, serif`;
    ctx.fillStyle = hexToRgba(scene.accentColor, 0.34);
    ctx.textAlign = 'center';
    ctx.fillText('“', cx - (isVertical ? 320 : 530) * uiScale, cy - 115 * uiScale);
    ctx.restore();

    drawChapterBadge(ctx, scene, cx, contentTop + 28 * uiScale, 'center', uiScale, sceneTime, palette);
    const afterH = drawKineticHeadline(
      ctx,
      scene,
      cx,
      contentTop + contentH * 0.22,
      w - marginX * (isVertical ? 2 : 3.2),
      Math.round((isVertical ? 66 : 76) * uiScale),
      'center',
      sceneTime,
      palette,
      boilFrame
    );

    if (scene.subpoints[0]) {
      const subProg = easeOutCubic((sceneTime - 0.65) / 0.4);
      ctx.save();
      ctx.globalAlpha = subProg;
      ctx.font = `600 ${Math.round(32 * uiScale)}px "Patrick Hand", Inter, sans-serif`;
      ctx.fillStyle = palette.inkMuted;
      ctx.textAlign = 'center';
      ctx.fillText(`— ${scene.subpoints[0]}`, cx, afterH + 34 * uiScale);
      ctx.restore();
    }

    const sSize = (isVertical ? 270 : 225) * uiScale;
    drawSketchIllustration(
      ctx,
      scene.illustration,
      cx - sSize / 2,
      Math.min(h - bottomSafe - sSize, afterH + 78 * uiScale),
      sSize,
      sketchProgress,
      palette,
      scene.accentColor,
      boilFrame,
      scene.showPen,
      sceneTime,
      true
    );
  } else if (scene.layout === 'growth-chart') {
    const cx = w / 2;
    drawChapterBadge(ctx, scene, cx, contentTop + 6 * uiScale, 'center', uiScale, sceneTime, palette);
    const afterH = drawKineticHeadline(
      ctx,
      scene,
      cx,
      contentTop + 66 * uiScale,
      w - marginX * 2,
      Math.round((isVertical ? 58 : 62) * uiScale),
      'center',
      sceneTime,
      palette,
      boilFrame
    );

    const chartTop = afterH + 26 * uiScale;
    const chartW = w - marginX * (isVertical ? 2 : 3);
    const chartH = Math.max(260 * uiScale, h - bottomSafe - chartTop - 20 * uiScale);
    const chartX = (w - chartW) / 2;
    drawHandFrame(ctx, chartX, chartTop, chartW, chartH, palette, scene.accentColor, Math.min(1, sceneTime / 0.35));
    drawGrowthChart(ctx, scene, chartX + 20 * uiScale, chartTop + 22 * uiScale, chartW - 40 * uiScale, chartH - 42 * uiScale, sketchProgress, palette);
  } else {
    // center-stage
    const cx = w / 2;
    drawChapterBadge(ctx, scene, cx, contentTop + 8 * uiScale, 'center', uiScale, sceneTime, palette);
    const sketchSize = (isVertical ? 470 : 410) * uiScale;
    const sketchY = contentTop + (isVertical ? 96 : 72) * uiScale;
    if (scene.media?.fit === 'framed') {
      drawHandFrame(ctx, cx - sketchSize * 0.75, sketchY, sketchSize * 1.5, sketchSize * 0.92, palette, scene.accentColor, sketchProgress);
      drawSceneMedia(ctx, scene, cx - sketchSize * 0.75 + 10, sketchY + 14, sketchSize * 1.5 - 20, sketchSize * 0.92 - 24, mediaCache);
    } else {
      drawSketchIllustration(
        ctx,
        scene.illustration,
        cx - sketchSize / 2,
        sketchY,
        sketchSize,
        sketchProgress,
        palette,
        scene.accentColor,
        boilFrame,
        scene.showPen,
        sceneTime,
        true
      );
    }
    drawKineticHeadline(
      ctx,
      scene,
      cx,
      sketchY + sketchSize + 22 * uiScale,
      w - marginX * 2,
      Math.round((isVertical ? 64 : 66) * uiScale),
      'center',
      sceneTime,
      palette,
      boilFrame
    );
  }

  ctx.restore(); // end camera transform

  // Viral kinetic subtitles bar (pinned crisp outside camera transform)
  if (project.showCaptions && scene.narration.trim().length > 0) {
    drawKineticCaptions(
      ctx,
      scene,
      project.captionStyle || 'highlight-pop',
      w,
      h,
      sceneProgress,
      palette,
      isVertical
    );
  }

  ctx.restore();
}

function drawCompareBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  points: string[],
  color: string,
  isPositive: boolean,
  sceneTime: number,
  palette: ThemePalette,
  uiScale: number
) {
  const prog = easeOutCubic(sceneTime / 0.4);
  if (prog <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = prog;

  drawHandFrame(ctx, x, y, w, h, palette, color, prog);

  const headerH = 72 * uiScale;
  ctx.fillStyle = hexToRgba(color, palette.isDark ? 0.18 : 0.14);
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 6, w - 6, headerH, [20, 20, 0, 0]);
  ctx.fill();

  ctx.font = `800 ${Math.round(32 * uiScale)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = palette.isDark ? color : palette.ink;
  ctx.textBaseline = 'middle';
  ctx.fillText(`${isPositive ? '✓' : '✕'}  ${label}`, x + 32 * uiScale, y + 6 + headerH / 2);

  const fontSize = Math.round(28 * uiScale);
  ctx.font = `600 ${fontSize}px Inter, sans-serif`;
  ctx.textBaseline = 'top';
  let py = y + headerH + 38 * uiScale;
  points.slice(0, 4).forEach((pt, idx) => {
    const pProg = easeOutCubic((sceneTime - 0.3 - idx * 0.3) / 0.3);
    if (pProg <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = pProg;
    ctx.fillStyle = color;
    ctx.fillText(isPositive ? '→' : '•', x + 32 * uiScale, py);
    ctx.fillStyle = palette.isDark ? '#CBD5E1' : palette.inkMuted;
    const lines = wrapTextLines(ctx, pt, w - 92 * uiScale);
    lines.forEach((l, li) => {
      ctx.fillText(l, x + 64 * uiScale, py + li * fontSize * 1.35);
    });
    py += lines.length * fontSize * 1.35 + 22 * uiScale;
    ctx.restore();
  });

  ctx.restore();
}

/**
 * Finds the active scene and transition blend at global timeline `timeSec`
 * and renders the complete frame to `ctx`.
 */
export function renderProjectFrame(
  ctx: CanvasRenderingContext2D,
  project: StoryProject,
  timeSec: number,
  w: number,
  h: number,
  mediaCache?: MediaCache
): { sceneIndex: number; sceneTime: number } {
  const scenes = project.scenes;
  if (scenes.length === 0) {
    const palette = THEMES[project.theme] || THEMES.whiteboard;
    drawBackground(ctx, w, h, palette, palette.defaultAccent, project.paperTexture, timeSec);
    return { sceneIndex: -1, sceneTime: 0 };
  }

  let acc = 0;
  let activeIdx = scenes.length - 1;
  let localTime = 0;

  for (let i = 0; i < scenes.length; i++) {
    const d = Math.max(0.5, scenes[i].duration);
    if (timeSec < acc + d || i === scenes.length - 1) {
      activeIdx = i;
      localTime = Math.max(0, Math.min(d, timeSec - acc));
      break;
    }
    acc += d;
  }

  const currentScene = scenes[activeIdx];
  const transitionDur = 0.42;

  if (activeIdx > 0 && localTime < transitionDur && currentScene.transition !== 'none') {
    const prevScene = scenes[activeIdx - 1];
    const t = easeInOutQuad(localTime / transitionDur);

    if (currentScene.transition === 'fade') {
      renderSceneLayer(ctx, project, prevScene, prevScene.duration, w, h, mediaCache);
      ctx.save();
      ctx.globalAlpha = t;
      renderSceneLayer(ctx, project, currentScene, localTime, w, h, mediaCache);
      ctx.restore();
    } else if (currentScene.transition === 'wipe-right') {
      renderSceneLayer(ctx, project, prevScene, prevScene.duration, w, h, mediaCache);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w * t, h);
      ctx.clip();
      renderSceneLayer(ctx, project, currentScene, localTime, w, h, mediaCache);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = currentScene.accentColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w * t, 0);
      ctx.lineTo(w * t, h);
      ctx.stroke();
      ctx.restore();
    } else if (currentScene.transition === 'slide-left') {
      ctx.save();
      ctx.translate(-w * t, 0);
      renderSceneLayer(ctx, project, prevScene, prevScene.duration, w, h, mediaCache);
      ctx.restore();
      ctx.save();
      ctx.translate(w * (1 - t), 0);
      renderSceneLayer(ctx, project, currentScene, localTime, w, h, mediaCache);
      ctx.restore();
    } else if (currentScene.transition === 'zoom-in') {
      renderSceneLayer(ctx, project, prevScene, prevScene.duration, w, h, mediaCache);
      ctx.save();
      ctx.globalAlpha = t;
      const sc = 0.92 + 0.08 * t;
      ctx.translate(w / 2, h / 2);
      ctx.scale(sc, sc);
      ctx.translate(-w / 2, -h / 2);
      renderSceneLayer(ctx, project, currentScene, localTime, w, h, mediaCache);
      ctx.restore();
    } else {
      renderSceneLayer(ctx, project, currentScene, localTime, w, h, mediaCache);
    }
  } else {
    renderSceneLayer(ctx, project, currentScene, localTime, w, h, mediaCache);
  }

  return { sceneIndex: activeIdx, sceneTime: localTime };
}

export function getTotalDuration(project: StoryProject): number {
  return project.scenes.reduce((acc, s) => acc + Math.max(0.5, s.duration), 0);
}
