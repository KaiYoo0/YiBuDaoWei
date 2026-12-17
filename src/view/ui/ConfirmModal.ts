/**
 * 轻量确认弹窗（重置二次确认）
 */
import { bodyFontCss, THEME, titleFontCss } from '../themeSystem';
import {
  bindPressFeedback,
  matchActionButtonCss,
  panelCss,
  safeBottomPad,
} from './chrome';

export function showConfirm(options: {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
}): Promise<boolean> {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.dataset.ui = 'confirm-modal';
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:55',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      `padding:${THEME.space.md}px`,
      `padding-bottom:${safeBottomPad(THEME.space.md)}`,
      'box-sizing:border-box',
      `background:${THEME.color.overlay}`,
    ].join(';');

    const panel = document.createElement('div');
    panel.style.cssText = panelCss([
      'width:min(360px,100%)',
      `padding:${THEME.space.lg}px ${THEME.space.md}px ${THEME.space.md}px`,
      'text-align:center',
    ]);

    const title = document.createElement('div');
    title.textContent = options.title;
    title.style.cssText = `${titleFontCss()};letter-spacing:0.04em;`;

    const msg = document.createElement('div');
    msg.textContent = options.message;
    msg.style.cssText = `margin:${THEME.space.sm}px 0 ${THEME.space.md}px;${bodyFontCss()};color:${THEME.text.secondary};line-height:1.45;`;

    const row = document.createElement('div');
    row.style.cssText = `display:flex;gap:${THEME.space.sm}px;`;

    const finish = (ok: boolean) => {
      overlay.remove();
      resolve(ok);
    };

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = options.cancelLabel ?? '取消';
    cancel.style.cssText = matchActionButtonCss({ primary: false });
    cancel.style.flex = '1';
    cancel.addEventListener('click', () => finish(false));
    bindPressFeedback(cancel);

    const ok = document.createElement('button');
    ok.type = 'button';
    ok.textContent = options.confirmLabel ?? '确定';
    ok.dataset.variant = 'primary';
    ok.style.cssText = matchActionButtonCss({ primary: true });
    ok.style.flex = '1';
    ok.addEventListener('click', () => finish(true));
    bindPressFeedback(ok);

    row.append(cancel, ok);
    panel.append(title, msg, row);
    overlay.appendChild(panel);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) finish(false);
    });
    document.body.appendChild(overlay);
  });
}
