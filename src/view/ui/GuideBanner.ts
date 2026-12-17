/**
 * 新手引导条 — 视觉取自主题 Token。
 */
import { bodyFontCss, THEME } from '../themeSystem';
import { bindPressFeedback, touchButtonCss } from './chrome';

export class GuideBanner {
  #el: HTMLElement | null = null;

  show(host: HTMLElement, text: string, onDismiss: () => void): void {
    this.hide();

    const el = document.createElement('div');
    el.dataset.ui = 'guide-banner';
    el.style.cssText = [
      'flex:0 0 auto',
      `margin:0 ${THEME.space.xxs}px ${THEME.space.xs}px`,
      `padding:${THEME.space.sm}px ${THEME.space.sm + 2}px`,
      `border-radius:${THEME.radius.md}px`,
      `border:1px solid ${THEME.color.borderAccent}`,
      `background:${THEME.color.fillAccentSoft}`,
      `color:${THEME.text.accent}`,
      'display:flex',
      'align-items:center',
      `gap:${THEME.space.sm}px`,
      'box-sizing:border-box',
    ].join(';');

    const msg = document.createElement('div');
    msg.textContent = text;
    msg.style.cssText = `flex:1;${bodyFontCss()};line-height:1.4;min-width:0;overflow:hidden;`;

    const ok = document.createElement('button');
    ok.type = 'button';
    ok.textContent = '知道了';
    ok.style.cssText = [touchButtonCss(), 'flex-shrink:0'].join(';');
    ok.addEventListener('click', () => {
      onDismiss();
      this.hide();
    });
    bindPressFeedback(ok);

    el.append(msg, ok);
    host.appendChild(el);
    this.#el = el;
  }

  hide(): void {
    this.#el?.remove();
    this.#el = null;
  }

  get isVisible(): boolean {
    return this.#el !== null;
  }
}
