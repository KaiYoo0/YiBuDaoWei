/**
 * 全局氛围层：竖向渐变 + 橙色径向微光 + 细网格底纹
 * 可由 settings.effects / reducedMotion 一键关闭，不报错。
 */
import { allowDecorFx, resolveReducedMotion } from '../fx';
import { THEME } from './tokens';

export type AtmosphereOptions = {
  /** 强制关闭微光/底纹（预览切换用） */
  forcePlain?: boolean;
  reducedMotion?: boolean;
};

/** 是否绘制氛围装饰（微光 / 网格） */
export function isAtmosphereEnabled(options?: AtmosphereOptions): boolean {
  if (options?.forcePlain) return false;
  const reduced = resolveReducedMotion(options?.reducedMotion);
  if (!allowDecorFx(reduced)) return false;
  return THEME.atmosphere.glowEnabled || THEME.atmosphere.gridEnabled;
}

/**
 * CSS 背景层（页面壳）。
 * 层序：细网格 → 径向微光 → 竖向渐变（最后一层为底）。
 */
export function atmosphereCssBackground(options?: AtmosphereOptions): string {
  const { color, atmosphere } = THEME;
  const base = `linear-gradient(180deg, ${color.bg} 0%, ${color.bgDeep} 100%)`;

  if (!isAtmosphereEnabled(options)) {
    return base;
  }

  const layers: string[] = [];

  if (atmosphere.gridEnabled) {
    void atmosphere.gridSize;
    layers.push(
      `linear-gradient(${color.gridLine} 1px, transparent 1px)`,
      `linear-gradient(90deg, ${color.gridLine} 1px, transparent 1px)`,
    );
    // size 写在 background-size，见 atmosphereBackgroundSize
  }

  if (atmosphere.glowEnabled) {
    layers.push(
      `radial-gradient(ellipse ${atmosphere.glowRadius} at 50% ${atmosphere.glowCenterY}, ${color.glowOrange} 0%, transparent 70%)`,
    );
  }

  layers.push(base);
  return layers.join(',');
}

export function atmosphereBackgroundSize(options?: AtmosphereOptions): string {
  if (!isAtmosphereEnabled(options) || !THEME.atmosphere.gridEnabled) {
    return 'auto';
  }
  const g = THEME.atmosphere.gridSize;
  // 两层网格 + 可选微光 + 渐变
  const parts: string[] = [`${g}px ${g}px`, `${g}px ${g}px`];
  if (THEME.atmosphere.glowEnabled) parts.push('auto');
  parts.push('auto');
  return parts.join(',');
}

/** Canvas：与页面一致的氛围底（棋盘区） */
export function paintAtmosphere(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options?: AtmosphereOptions,
): void {
  const { color, atmosphere } = THEME;

  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, color.bg);
  bg.addColorStop(1, color.bgDeep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (!isAtmosphereEnabled(options)) return;

  if (atmosphere.glowEnabled) {
    const cy = height * 0.28;
    const rg = Math.max(width, height) * 0.55;
    const glow = ctx.createRadialGradient(
      width * 0.5,
      cy,
      0,
      width * 0.5,
      cy,
      rg,
    );
    glow.addColorStop(0, color.glowOrange);
    glow.addColorStop(1, 'rgba(217,113,38,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }

  if (atmosphere.gridEnabled) {
    const step = atmosphere.gridSize;
    ctx.strokeStyle = color.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = 0; y <= height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();
  }
}
