import React, { useEffect, useRef } from 'react';
import { IllustrationId, ThemeId } from '../types/story';
import { drawSketchIllustration } from '../engine/canvasRenderer';
import { THEMES } from '../engine/themes';

interface SketchThumbProps {
  illustration: IllustrationId;
  theme: ThemeId;
  accentColor: string;
  size?: number;
}

export const SketchThumb: React.FC<SketchThumbProps> = ({
  illustration,
  theme,
  accentColor,
  size = 56,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    const palette = THEMES[theme] || THEMES.whiteboard;
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, size, size);

    if (illustration === 'none') {
      ctx.strokeStyle = palette.inkMuted;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(size * 0.28, size * 0.72);
      ctx.lineTo(size * 0.72, size * 0.28);
      ctx.stroke();
    } else {
      drawSketchIllustration(ctx, illustration, 4, 4, size - 8, 1, palette, accentColor, 0, false, 0, false);
    }
    ctx.restore();
  }, [illustration, theme, accentColor, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="rounded-md border border-white/10 shrink-0"
    />
  );
};
