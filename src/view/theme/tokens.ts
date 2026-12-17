/**
 * 设计系统 Token（视觉唯一真值源）
 * 色板 / 间距 / 圆角 / 字号 / 阴影 / 动效 — 组件禁止散落魔法数。
 * 不改玩法规则；仅供 view 层读取。
 */

/** 4dp 网格步进 */
const S = 4;

const COLOR = {
  bg: '#1E2430',
  bgDeep: '#171C26',
  panel: '#2A3140',
  unvisited: '#C9C9C9',
  accent: '#D97126',
  visited: '#E8893C',
  bright: '#F09A4E',
  danger: '#E05A5A',
  text: '#F2F4F7',
  textSecondary: '#9AA4B2',
  textMuted: '#6B7385',
  textAccent: '#FFF3E0',
  /** 橙色径向微光（≤8%） */
  glowOrange: 'rgba(217, 113, 38, 0.08)',
  pathGlow: 'rgba(232, 137, 60, 0.45)',
  pathGlowStrong: 'rgba(240, 154, 78, 0.55)',
  stroke: '#FFF3E0',
  strokeMuted: 'rgba(255, 255, 255, 0.35)',
  strokeHover: 'rgba(255, 243, 224, 0.75)',
  overlay: 'rgba(10, 14, 22, 0.48)',
  overlayHeavy: 'rgba(8, 12, 22, 0.62)',
  border: 'rgba(255, 255, 255, 0.14)',
  borderStrong: 'rgba(255, 255, 255, 0.22)',
  borderSubtle: 'rgba(255, 255, 255, 0.06)',
  fill: 'rgba(255, 255, 255, 0.08)',
  fillHover: 'rgba(255, 255, 255, 0.12)',
  fillDisabled: 'rgba(255, 255, 255, 0.04)',
  fillAccent: 'rgba(217, 113, 38, 0.22)',
  fillAccentSoft: 'rgba(217, 113, 38, 0.12)',
  borderAccent: 'rgba(217, 113, 38, 0.4)',
  gridLine: 'rgba(255, 255, 255, 0.035)',
  /** 提示描边 RGB，透明度运行时合成 */
  hintRgb: '255, 243, 224',
} as const;

const SHADOW_CELL = { offsetY: 2, blur: 6, alpha: 0.2 } as const;
const SHADOW_PANEL = { offsetY: 4, blur: 16, alpha: 0.3 } as const;

export const THEME = {
  /** 兼容旧读取路径 */
  background: COLOR.bg,
  backgroundDeep: COLOR.bgDeep,
  backgroundGlow: COLOR.glowOrange,

  color: COLOR,

  cell: {
    unvisited: COLOR.unvisited,
    unvisitedHover: '#D8D8D8',
    visited: COLOR.visited,
    visitedLight: COLOR.bright,
    visitedPressed: '#C77830',
    start: COLOR.accent,
    pressed: '#B8B8B8',
    invalid: COLOR.danger,
    stroke: COLOR.stroke,
    strokeMuted: COLOR.strokeMuted,
    strokeHover: COLOR.strokeHover,
    hint: 'rgba(255, 243, 224, 0.9)',
  },

  path: {
    stroke: COLOR.visited,
    glow: COLOR.pathGlow,
    glowStrong: COLOR.pathGlowStrong,
  },

  text: {
    primary: COLOR.text,
    secondary: COLOR.textSecondary,
    muted: COLOR.textMuted,
    accent: COLOR.textAccent,
  },

  /** 间距：4dp 倍数 */
  space: {
    xxs: S * 1,
    xs: S * 2,
    sm: S * 3,
    md: S * 4,
    lg: S * 5,
    xl: S * 6,
    xxl: S * 8,
  },

  radius: {
    button: 12,
    cellMin: 12,
    cellMax: 16,
    panel: 20,
    md: 12,
    board: 16,
  },

  typography: {
    fontFamily:
      '"Trebuchet MS","PingFang SC","Hiragino Sans GB",sans-serif',
    title: { sizeMin: 20, sizeMax: 22, weight: 600 },
    body: { sizeMin: 14, sizeMax: 16, weight: 400 },
    caption: { sizeMin: 11, sizeMax: 12, weight: 400 },
    brand: { sizeMin: 28, sizeMax: 36, weight: 600 },
    button: { size: 14, weight: 600 },
  },

  shadow: {
    cell: SHADOW_CELL,
    panel: SHADOW_PANEL,
    cellCss: `0 ${SHADOW_CELL.offsetY}px ${SHADOW_CELL.blur}px rgba(0,0,0,${SHADOW_CELL.alpha})`,
    panelCss: `0 ${SHADOW_PANEL.offsetY}px ${SHADOW_PANEL.blur}px rgba(0,0,0,${SHADOW_PANEL.alpha})`,
    boardHostCss: `0 ${SHADOW_PANEL.offsetY}px ${SHADOW_PANEL.blur}px rgba(0,0,0,${SHADOW_PANEL.alpha})`,
  },

  motion: {
    easeOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
    /** 星级弹出专用 */
    backOut: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    durationFast: 120,
    durationStd: 180,
    enterCellMs: 120,
    pageFadeMs: 180,
    clearanceMs: 300,
    invalidFlashMs: 280,
    pulsePeriodMs: 900,
    hintPeriodMs: 700,
    clearanceGlowPeak: 1,
  },

  atmosphere: {
    glowEnabled: true,
    gridEnabled: true,
    glowCenterY: '28%',
    glowRadius: '70%',
    gridSize: 24,
  },

  board: {
    gapRatio: 0.14,
    radiusRatio: 0.22,
    pathWidthRatio: 0.28,
    endpointScale: 1.08,
    pressScale: 0.94,
    hoverScale: 1.04,
    safePadding: 16,
    tabletPadMax: 48,
    startStrokeRatio: 0.06,
    endpointStrokeRatio: 0.08,
  },

  /** 兼容旧 chrome.* 读取 */
  chrome: {
    radiusLg: 16,
    radiusMd: 12,
    radiusSm: 12,
    gap: S * 2,
    gapLg: S * 3,
    shadowSoft: `0 ${SHADOW_PANEL.offsetY}px ${SHADOW_PANEL.blur}px rgba(0,0,0,${SHADOW_PANEL.alpha})`,
    shadowPanel: `0 ${SHADOW_PANEL.offsetY}px ${SHADOW_PANEL.blur}px rgba(0,0,0,${SHADOW_PANEL.alpha})`,
    border: COLOR.border,
    borderStrong: COLOR.borderStrong,
    fill: COLOR.fill,
    fillHover: COLOR.fillHover,
    fillAccent: COLOR.fillAccent,
    fillAccentSoft: COLOR.fillAccentSoft,
    borderAccent: COLOR.borderAccent,
  },
} as const;

export type Theme = typeof THEME;

/** 格子圆角：12–16dp clamp */
export function resolveCellRadius(cellSize: number): number {
  const ratio = cellSize * THEME.board.radiusRatio;
  return Math.min(
    THEME.radius.cellMax,
    Math.max(THEME.radius.cellMin, ratio),
  );
}

export function titleFontCss(): string {
  const t = THEME.typography.title;
  return `font-size:clamp(${t.sizeMin}px, 5vw, ${t.sizeMax}px);font-weight:${t.weight}`;
}

export function bodyFontCss(): string {
  const t = THEME.typography.body;
  return `font-size:clamp(${t.sizeMin}px, 2.6vw, ${t.sizeMax}px);font-weight:${t.weight}`;
}

export function captionFontCss(): string {
  const t = THEME.typography.caption;
  return `font-size:clamp(${t.sizeMin}px, 3vw, ${t.sizeMax}px);font-weight:${t.weight}`;
}

export function brandFontCss(): string {
  const t = THEME.typography.brand;
  return `font-size:clamp(${t.sizeMin}px, 8vw, ${t.sizeMax}px);font-weight:${t.weight};letter-spacing:0.14em`;
}
