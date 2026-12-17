/**
 * 激励广告占位弹窗（U4）
 * 与结算卡同风格；标题「提示」；占位期可模拟看完/关闭。
 */
import type { AdResult, AdScene } from '../../platform/types';
import {
  bodyFontCss,
  captionFontCss,
  THEME,
  titleFontCss,
} from '../themeSystem';
import {
  bindPressFeedback,
  matchActionButtonCss,
  panelCss,
  safeBottomPad,
} from './chrome';

export class AdPlaceholderModal {
  #overlay: HTMLElement | null = null;

  show(
    scene: AdScene,
    unitId: string,
    cb: (result: AdResult) => void,
  ): void {
    this.hide();

    const overlay = document.createElement('div');
    overlay.dataset.ui = 'ad-placeholder';
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:50',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      `padding:${THEME.space.lg}px`,
      `padding-bottom:${safeBottomPad(THEME.space.lg)}`,
      `padding-left:max(${THEME.space.lg}px, env(safe-area-inset-left, 0px))`,
      `padding-right:max(${THEME.space.lg}px, env(safe-area-inset-right, 0px))`,
      'box-sizing:border-box',
      `background:${THEME.color.overlayHeavy}`,
      'opacity:0',
      `transition:opacity ${THEME.motion.pageFadeMs}ms ${THEME.motion.easeOut}`,
    ].join(';');

    const panel = document.createElement('div');
    panel.style.cssText = panelCss([
      'width:min(360px,100%)',
      `border-radius:${THEME.radius.panel}px`,
      `padding:${THEME.space.lg + 2}px ${THEME.space.md + 2}px ${THEME.space.md}px`,
      'text-align:center',
      `transform:translateY(${THEME.map.enterOffsetY}px)`,
      'opacity:0',
      `transition:transform ${THEME.motion.pageFadeMs}ms ${THEME.motion.easeOut},opacity ${THEME.motion.pageFadeMs}ms ${THEME.motion.easeOut}`,
    ]);

    const title = document.createElement('div');
    title.textContent = '提示';
    title.style.cssText = `${titleFontCss()};letter-spacing:0.06em;`;

    const desc = document.createElement('div');
    desc.textContent =
      scene === 'hint'
        ? '观看激励视频可获得 1 次提示（占位期模拟）'
        : '激励场景预留（本期不展示结算广告）';
    desc.style.cssText = `margin:${THEME.space.sm}px 0 ${THEME.space.xxs + 2}px;${bodyFontCss()};color:${THEME.text.secondary};line-height:1.45;`;

    const meta = document.createElement('div');
    meta.textContent = `占位广告位 · ${unitId || '—'}（上线前替换为真实 SDK）`;
    meta.style.cssText = `${captionFontCss()};color:${THEME.text.muted};margin-bottom:${THEME.space.md + 2}px;word-break:break-all;`;

    const finish = (result: AdResult) => {
      this.hide();
      cb(result);
    };

    const col = document.createElement('div');
    col.style.cssText = `display:flex;flex-direction:column;gap:${THEME.space.sm}px;`;
    col.append(
      this.#btn('模拟看完', () => finish('completed'), true),
      this.#btn('关闭', () => finish('skipped'), false),
    );

    // 调试用失败入口：弱化展示，不抢主按钮层级
    const fail = document.createElement('button');
    fail.type = 'button';
    fail.textContent = '模拟失败（调试）';
    fail.style.cssText = [
      'border:none',
      'background:transparent',
      `color:${THEME.text.muted}`,
      captionFontCss(),
      'cursor:pointer',
      'text-decoration:underline',
      `min-height:${THEME.space.xl}px`,
    ].join(';');
    fail.addEventListener('click', () => finish('failed'));
    col.appendChild(fail);

    panel.append(title, desc, meta, col);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
    this.#overlay = overlay;

    requestAnimationFrame(() => {
      overlay.style.opacity = '1';
      panel.style.opacity = '1';
      panel.style.transform = 'translateY(0)';
    });
  }

  hide(): void {
    this.#overlay?.remove();
    this.#overlay = null;
  }

  get isOpen(): boolean {
    return this.#overlay !== null;
  }

  #btn(
    label: string,
    onClick: () => void,
    primary: boolean,
  ): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.dataset.variant = primary ? 'primary' : 'secondary';
    b.style.cssText = matchActionButtonCss({ primary });
    b.style.width = '100%';
    b.addEventListener('click', onClick);
    bindPressFeedback(b);
    return b;
  }
}
