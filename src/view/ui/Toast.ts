/**
 * 轻量顶部浮层提示（通关夸奖等）
 */
import { bodyFontCss, THEME } from '../themeSystem';

export function showToast(message: string, durationMs = 1800): void {
  const el = document.createElement('div');
  el.dataset.ui = 'toast';
  el.textContent = message;
  el.style.cssText = [
    'position:fixed',
    'left:50%',
    'top:max(16px, env(safe-area-inset-top, 0px))',
    'transform:translateX(-50%) translateY(-8px)',
    'z-index:60',
    `padding:${THEME.space.sm}px ${THEME.space.md}px`,
    `border-radius:${THEME.radius.md}px`,
    `background:${THEME.color.card}`,
    `border:1px solid ${THEME.color.borderAccent}`,
    `color:${THEME.text.primary}`,
    bodyFontCss(),
    'box-shadow:' + THEME.shadow.panelCss,
    'opacity:0',
    `transition:opacity ${THEME.motion.durationStd}ms ${THEME.motion.easeOut},transform ${THEME.motion.durationStd}ms ${THEME.motion.easeOut}`,
    'pointer-events:none',
    'max-width:min(90vw,360px)',
    'text-align:center',
  ].join(';');
  document.body.appendChild(el);
  requestAnimationFrame(() => {
    el.style.opacity = '1';
    el.style.transform = 'translateX(-50%) translateY(0)';
  });
  window.setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(-50%) translateY(-8px)';
    window.setTimeout(() => el.remove(), THEME.motion.durationStd);
  }, durationMs);
}
