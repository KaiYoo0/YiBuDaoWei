/**
 * 通关结算弹窗
 */
import type { StarRating } from '../../core/types';
import { getPlatform } from '../../platform';
import {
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

export interface ResultModalData {
  levelName: string;
  stars: StarRating;
  steps: number;
  elapsedSec: number;
  hintsUsed: number;
  hasNext: boolean;
  headline?: string;
}

export interface ResultModalHandlers {
  onNext: () => void;
  onReplay: () => void;
  onBackToMap: () => void;
}

function formatElapsed(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}分${r}秒` : `${r}秒`;
}

export class ResultModal {
  #overlay: HTMLElement | null = null;
  #starTimers: number[] = [];

  show(data: ResultModalData, handlers: ResultModalHandlers): void {
    this.hide();

    const overlay = document.createElement('div');
    overlay.dataset.ui = 'result-modal';
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:40',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      `padding:${THEME.space.md}px`,
      `padding-bottom:${safeBottomPad(THEME.space.md)}`,
      `padding-left:max(${THEME.space.md}px, env(safe-area-inset-left, 0px))`,
      `padding-right:max(${THEME.space.md}px, env(safe-area-inset-right, 0px))`,
      'box-sizing:border-box',
      `background:${THEME.color.overlay}`,
      'pointer-events:auto',
      `opacity:0`,
      `transition:opacity ${THEME.motion.pageFadeMs}ms ${THEME.motion.easeOut}`,
    ].join(';');

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        handlers.onBackToMap();
      }
    });

    const panel = document.createElement('div');
    panel.style.cssText = panelCss([
      'width:min(420px,100%)',
      `border-radius:${THEME.radius.panel}px`,
      `background:${THEME.color.card}`,
      `padding:${THEME.space.lg}px ${THEME.space.md + 2}px ${THEME.space.md}px`,
      `transform:translateY(${THEME.map.enterOffsetY}px)`,
      'opacity:0',
      `transition:transform ${THEME.motion.pageFadeMs}ms ${THEME.motion.easeOut},opacity ${THEME.motion.pageFadeMs}ms ${THEME.motion.easeOut}`,
    ]);
    panel.addEventListener('click', (e) => e.stopPropagation());

    const title = document.createElement('div');
    title.textContent =
      data.headline ??
      (data.stars >= 3 ? '完美通关' : '挑战成功');
    title.style.cssText = `${titleFontCss()};text-align:center;letter-spacing:0.08em;color:${THEME.color.bright};`;

    const name = document.createElement('div');
    name.textContent = data.levelName;
    name.style.cssText = `margin-top:${THEME.space.xxs + 2}px;font-size:${THEME.typography.body.sizeMin}px;font-weight:${THEME.typography.body.weight};color:${THEME.text.secondary};text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;`;

    const stars = document.createElement('div');
    stars.setAttribute('aria-label', `${data.stars}星`);
    stars.style.cssText = [
      `margin:${THEME.space.md}px 0 ${THEME.space.xs}px`,
      'display:flex',
      'justify-content:center',
      `gap:${THEME.space.sm}px`,
      `font-size:${THEME.space.xl + 8}px`,
      'letter-spacing:0.05em',
      `min-height:${THEME.space.xl + 8}px`,
    ].join(';');

    // 只回显获得的星：逐个弹出 + 对应星级音效
    for (let i = 1; i <= data.stars; i += 1) {
      const s = document.createElement('span');
      s.textContent = '★';
      s.style.cssText = [
        `color:${THEME.color.goal}`,
        'display:inline-block',
        'transform:scale(0.2)',
        'opacity:0',
        `transition:transform ${THEME.motion.durationStd + 40}ms ${THEME.motion.backOut},opacity ${THEME.motion.durationFast}ms ${THEME.motion.easeOut}`,
        'filter:drop-shadow(0 0 8px rgba(255,209,102,0.65))',
      ].join(';');
      stars.appendChild(s);
      const delay = THEME.motion.starStaggerMs * i;
      const timer = window.setTimeout(() => {
        s.style.transform = 'scale(1)';
        s.style.opacity = '1';
        try {
          getPlatform().audio.play(`star${i}`);
        } catch {
          /* ignore */
        }
      }, delay);
      this.#starTimers.push(timer);
    }

    const meta = document.createElement('div');
    meta.textContent = `耗时 ${formatElapsed(data.elapsedSec)} · 步数 ${data.steps} · 提示 ${data.hintsUsed}`;
    meta.style.cssText = `${captionFontCss()};color:${THEME.text.secondary};text-align:center;margin-bottom:${THEME.space.md}px;`;

    const row = document.createElement('div');
    row.style.cssText = `display:flex;flex-direction:column;gap:${THEME.space.sm}px;`;

    row.append(
      this.#action('下一关', handlers.onNext, !data.hasNext, 'primary'),
      this.#action('重玩', handlers.onReplay, false, 'secondary'),
      this.#action('返回', handlers.onBackToMap, false, 'ghost'),
    );

    panel.append(title, name, stars, meta, row);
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
    for (const t of this.#starTimers) {
      window.clearTimeout(t);
    }
    this.#starTimers = [];
    this.#overlay?.remove();
    this.#overlay = null;
  }

  get isOpen(): boolean {
    return this.#overlay !== null;
  }

  #action(
    label: string,
    onClick: () => void,
    disabled: boolean,
    variant: 'primary' | 'secondary' | 'ghost',
  ): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.disabled = disabled;
    b.dataset.variant = variant === 'primary' ? 'primary' : 'secondary';

    if (variant === 'primary') {
      b.style.cssText = matchActionButtonCss({
        primary: !disabled,
        disabled,
        block: true,
      });
    } else if (variant === 'secondary') {
      // 重玩：蓝灰实心底，区别于橙色「下一关」
      b.style.cssText = [
        matchActionButtonCss({ block: true, disabled }),
        'border:none',
        'background:#3E4F66',
        `color:${THEME.text.primary}`,
      ].join(';');
    } else {
      // 返回：更深面板色
      b.style.cssText = [
        matchActionButtonCss({ block: true, disabled }),
        'border:none',
        `background:${THEME.color.panel}`,
        `color:${THEME.text.primary}`,
      ].join(';');
    }

    if (!disabled) {
      b.addEventListener('click', onClick);
      bindPressFeedback(b);
    }
    return b;
  }
}
