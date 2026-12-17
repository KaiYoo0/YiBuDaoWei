/**
 * 共用 UI 样式片段 — 全部取值自主题 Token。
 */
import { RULESET } from '../../config/ruleset';
import { getPlatform } from '../../platform';
import {
  atmosphereBackgroundSize,
  atmosphereCssBackground,
  bodyFontCss,
  THEME,
} from '../themeSystem';
import { resolveReducedMotion } from '../fx';

/** 页面根容器：氛围底 + 刘海安全区 + 正文级字号 */
export function pageShellCss(extra: string[] = []): string {
  const plain = resolveReducedMotion();
  const bg = atmosphereCssBackground({ forcePlain: plain });
  const bgSize = atmosphereBackgroundSize({ forcePlain: plain });
  return [
    'display:flex',
    'flex-direction:column',
    'height:100%',
    'width:100%',
    'box-sizing:border-box',
    `color:${THEME.text.primary}`,
    `background:${bg}`,
    `background-size:${bgSize}`,
    `font-family:${THEME.typography.fontFamily}`,
    bodyFontCss(),
    `padding:max(${THEME.space.sm}px, env(safe-area-inset-top, 0px)) max(${THEME.space.md}px, env(safe-area-inset-right, 0px)) max(${THEME.space.md}px, env(safe-area-inset-bottom, 0px)) max(${THEME.space.md}px, env(safe-area-inset-left, 0px))`,
    ...extra,
  ].join(';');
}

export function touchButtonCss(options?: {
  accent?: boolean;
  disabled?: boolean;
  block?: boolean;
}): string {
  const accent = options?.accent === true;
  const disabled = options?.disabled === true;
  const t = THEME.typography.button;
  return [
    `min-width:${RULESET.ui.minTouchTargetPx}px`,
    `min-height:${RULESET.ui.minTouchTargetPx}px`,
    options?.block ? 'width:100%' : '',
    `padding:0 ${THEME.space.sm + 2}px`,
    `border-radius:${THEME.radius.button}px`,
    disabled
      ? `border:1px solid ${THEME.color.borderSubtle};background:${THEME.color.fillDisabled};color:${THEME.text.muted};cursor:not-allowed;opacity:${THEME.hud.disabledOpacity};`
      : accent
        ? `border:1px solid ${THEME.color.borderAccent};background:${THEME.color.fillAccent};color:${THEME.text.primary};cursor:pointer;`
        : `border:1px solid ${THEME.color.border};background:${THEME.color.fill};color:${THEME.text.primary};cursor:pointer;`,
    `font-size:${t.size}px`,
    `font-weight:${t.weight}`,
    `transition:transform ${THEME.motion.durationFast}ms ${THEME.motion.easeOut},background ${THEME.motion.durationFast}ms ${THEME.motion.easeOut},opacity ${THEME.motion.durationFast}ms ${THEME.motion.easeOut}`,
    'box-sizing:border-box',
  ]
    .filter(Boolean)
    .join(';');
}

/**
 * 对局操作按钮
 * primary = 通栏提示（实心橙 + 白字）；secondary = 撤销/重置（竖排图标）
 */
export function matchActionButtonCss(options?: {
  primary?: boolean;
  disabled?: boolean;
  /** stack = 图标在上（撤销/重置）；row = 图标在左（提示） */
  layout?: 'row' | 'stack';
  block?: boolean;
}): string {
  const primary = options?.primary === true;
  const disabled = options?.disabled === true;
  const stack = options?.layout === 'stack';
  const t = THEME.typography.button;
  const primaryFg = '#FFFFFF';
  const base = [
    options?.block ? 'width:100%' : '',
    stack ? 'flex:1 1 0' : '',
    `min-width:${RULESET.ui.minTouchTargetPx}px`,
    stack
      ? `min-height:${THEME.space.xxl + THEME.space.md}px`
      : `min-height:${THEME.space.xl + THEME.space.sm}px`,
    stack
      ? `padding:${THEME.space.sm}px ${THEME.space.md}px`
      : `padding:0 ${THEME.space.md}px`,
    `border-radius:${THEME.radius.button}px`,
    `font-size:${t.size}px`,
    `font-weight:${t.weight}`,
    'box-sizing:border-box',
    'display:inline-flex',
    `flex-direction:${stack ? 'column' : 'row'}`,
    'align-items:center',
    'justify-content:center',
    `gap:${stack ? THEME.space.xxs : THEME.space.xs}px`,
    `transition:transform ${THEME.motion.pressMs}ms ${THEME.motion.easeOut},background ${THEME.motion.pressMs}ms ${THEME.motion.easeOut},opacity ${THEME.motion.durationFast}ms ${THEME.motion.easeOut},filter ${THEME.motion.pressMs}ms ${THEME.motion.easeOut}`,
    'user-select:none',
    '-webkit-tap-highlight-color:transparent',
  ].filter(Boolean);

  if (disabled) {
    return [
      ...base,
      'border:none',
      primary
        ? `background:${THEME.color.accent};color:${primaryFg};`
        : `background:${THEME.color.card};color:${THEME.text.muted};`,
      `opacity:${THEME.hud.disabledOpacity}`,
      'cursor:not-allowed',
      'filter:saturate(0.45)',
    ].join(';');
  }

  if (primary) {
    return [
      ...base,
      'border:none',
      `background:${THEME.color.accent}`,
      `color:${primaryFg}`,
      'cursor:pointer',
    ].join(';');
  }

  return [
    ...base,
    'border:none',
    `background:${THEME.color.card}`,
    `color:${THEME.text.primary}`,
    'cursor:pointer',
  ].join(';');
}

/** 按下 0.96 缩放 + 加深 + 点击音效，约 100ms 回弹（U5） */
export function bindPressFeedback(btn: HTMLButtonElement): void {
  const down = () => {
    if (btn.disabled) return;
    try {
      getPlatform().audio.play('click');
    } catch {
      // 平台未就绪时忽略
    }
    btn.style.transform = `scale(${THEME.hud.pressScale})`;
    if (btn.dataset.variant === 'primary') {
      btn.style.filter = 'brightness(0.9)';
    } else {
      btn.style.filter = 'brightness(0.85)';
    }
  };
  const up = () => {
    btn.style.transform = 'scale(1)';
    btn.style.filter = '';
  };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointerleave', up);
  btn.addEventListener('pointercancel', up);
}

export function panelCss(extra: string[] = []): string {
  return [
    `border-radius:${THEME.radius.panel}px`,
    `background:${THEME.color.panel}`,
    `border:1px solid ${THEME.color.border}`,
    `box-shadow:${THEME.shadow.panelCss}`,
    `color:${THEME.text.primary}`,
    `font-family:${THEME.typography.fontFamily}`,
    ...extra,
  ].join(';');
}

export function safeBottomPad(minPx = THEME.space.md): string {
  return `max(${minPx}px, env(safe-area-inset-bottom, 0px))`;
}
