/**
 * 横屏提示（U6）— 本期锁定竖屏；误入横屏时提示，不改玩法布局。
 */
import { bodyFontCss, THEME } from '../themeSystem';

const ATTR = 'data-ui';
const VALUE = 'portrait-hint';

export function mountPortraitHint(host: HTMLElement = document.body): () => void {
  let el = host.querySelector<HTMLElement>(`[${ATTR}="${VALUE}"]`);
  if (!el) {
    el = document.createElement('div');
    el.setAttribute(ATTR, VALUE);
    el.setAttribute('role', 'status');
    el.textContent = '请竖屏游玩 · 获得最佳体验';
    el.style.cssText = [
      'position:fixed',
      'inset:auto 0 0 0',
      'z-index:100',
      'display:none',
      'align-items:center',
      'justify-content:center',
      `padding:max(${THEME.space.sm}px, env(safe-area-inset-bottom, 0px)) ${THEME.space.md}px`,
      `min-height:${THEME.space.xl + THEME.space.md}px`,
      `background:${THEME.color.panel}`,
      `border-top:1px solid ${THEME.color.borderAccent}`,
      `color:${THEME.text.primary}`,
      bodyFontCss(),
      'text-align:center',
      'letter-spacing:0.04em',
      'pointer-events:none',
      'box-sizing:border-box',
    ].join(';');
    host.appendChild(el);
  }

  const sync = () => {
    const landscape =
      typeof window !== 'undefined' &&
      window.matchMedia('(orientation: landscape)').matches &&
      Math.min(window.innerWidth, window.innerHeight) < 600;
    el!.style.display = landscape ? 'flex' : 'none';
  };

  sync();
  const mq = window.matchMedia('(orientation: landscape)');
  const onChange = () => sync();
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', onChange);
  } else {
    mq.addListener(onChange);
  }
  window.addEventListener('resize', sync);

  return () => {
    if (typeof mq.removeEventListener === 'function') {
      mq.removeEventListener('change', onChange);
    } else {
      mq.removeListener(onChange);
    }
    window.removeEventListener('resize', sync);
    el?.remove();
  };
}
