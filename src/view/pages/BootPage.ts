/**
 * 启动加载页 — 视觉取自主题 Token。
 */
import { RULESET } from '../../config/ruleset';
import { createProgressStore } from '../progress/ProgressStore';
import { bodyFontCss, captionFontCss, THEME } from '../themeSystem';
import { createBrandLogo } from '../ui/brand';
import { bindPressFeedback, pageShellCss, safeBottomPad } from '../ui/chrome';
import type { Page } from './types';

export interface BootPageOptions {
  onReady: () => void;
}

export class BootPage implements Page {
  readonly id = 'boot' as const;
  #el: HTMLElement | null = null;
  #timer = 0;
  readonly #onReady: () => void;

  constructor(options: BootPageOptions) {
    this.#onReady = options.onReady;
  }

  mount(root: HTMLElement): void {
    const wrap = document.createElement('div');
    wrap.dataset.page = this.id;
    wrap.style.cssText = pageShellCss([
      'align-items:center',
      'justify-content:center',
      'position:relative',
    ]);

    const brand = createBrandLogo({ size: 168 });
    brand.style.boxShadow = `0 12px 32px rgba(0,0,0,0.35)`;

    const loading = document.createElement('div');
    loading.textContent = '加载中…';
    loading.style.cssText = `margin-top:${THEME.space.lg}px;${bodyFontCss()};color:${THEME.text.secondary};letter-spacing:0.08em;`;

    const privacy = document.createElement('button');
    privacy.type = 'button';
    privacy.textContent = '隐私政策（预留）';
    privacy.style.cssText = [
      'position:absolute',
      'left:50%',
      'transform:translateX(-50%)',
      `bottom:${safeBottomPad(THEME.space.md)}`,
      `min-width:${RULESET.ui.minTouchTargetPx}px`,
      `min-height:${RULESET.ui.minTouchTargetPx}px`,
      `padding:0 ${THEME.space.sm + 2}px`,
      'border:none',
      'background:transparent',
      `color:${THEME.text.muted}`,
      captionFontCss(),
      'cursor:pointer',
      'text-decoration:underline',
    ].join(';');
    privacy.addEventListener('click', () => {
      createProgressStore().acceptPrivacy();
      privacy.textContent = '已记录同意（预留）';
    });
    bindPressFeedback(privacy);

    wrap.append(brand, loading, privacy);
    root.appendChild(wrap);
    this.#el = wrap;

    createProgressStore();

    this.#timer = window.setTimeout(() => {
      loading.textContent = '准备就绪';
      this.#onReady();
    }, 700);
  }

  unmount(): void {
    if (this.#timer) {
      clearTimeout(this.#timer);
      this.#timer = 0;
    }
    this.#el?.remove();
    this.#el = null;
  }
}
