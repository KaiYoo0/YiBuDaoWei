/**
 * 选择关卡页（对齐「一步到位-选择关卡」预览稿）
 */
import { getLevel, listLevels } from '../../config/levels';
import { RULESET } from '../../config/ruleset';
import {
  createProgressStore,
  type ProgressStore,
} from '../progress/ProgressStore';
import { THEME } from '../themeSystem';
import { bindPressFeedback, pageShellCss } from '../ui/chrome';
import { setIconLabel } from '../ui/icons';
import { showSolutionPathModal } from '../ui/SolutionPathModal';
import { resolveContinueLevelId } from './HomePage';
import type { Page } from './types';

const LEVEL_HOLD_MS = 5000;

export interface MapPageOptions {
  onSelectLevel: (levelId: string) => void;
  onBack: () => void;
}

export class MapPage implements Page {
  readonly id = 'map' as const;

  #root: HTMLElement | null = null;
  #totalEl: HTMLElement | null = null;
  #unlockedEl: HTMLElement | null = null;
  #fillEl: HTMLElement | null = null;
  #listEl: HTMLElement | null = null;
  #progress: ProgressStore | null = null;
  #holdTimer: ReturnType<typeof setTimeout> | null = null;

  readonly #onSelectLevel: (levelId: string) => void;
  readonly #onBack: () => void;

  constructor(options: MapPageOptions) {
    this.#onSelectLevel = options.onSelectLevel;
    this.#onBack = options.onBack;
  }

  mount(root: HTMLElement): void {
    this.#progress = createProgressStore();

    const wrap = document.createElement('div');
    wrap.dataset.page = this.id;
    wrap.style.cssText = pageShellCss([
      'overflow:auto',
      `padding-left:max(20px, env(safe-area-inset-left, 0px))`,
      `padding-right:max(20px, env(safe-area-inset-right, 0px))`,
      'gap:0',
    ]);

    wrap.append(
      this.#buildTop(),
      this.#buildSummary(),
      this.#buildChapter(),
      this.#buildGrid(),
      this.#buildNote(),
    );
    root.appendChild(wrap);
    this.#root = wrap;
    this.refresh();
  }

  refresh(): void {
    this.#progress = createProgressStore();
    this.#renderLevels();
  }

  unmount(): void {
    this.#clearHold();
    document.querySelector('[data-ui="solution-path-modal"]')?.remove();
    this.#root?.remove();
    this.#root = null;
    this.#totalEl = null;
    this.#unlockedEl = null;
    this.#fillEl = null;
    this.#listEl = null;
    this.#progress = null;
  }

  #clearHold(): void {
    if (this.#holdTimer !== null) {
      clearTimeout(this.#holdTimer);
      this.#holdTimer = null;
    }
  }

  #bindLevelHold(btn: HTMLButtonElement, levelId: string): void {
    let suppressClick = false;

    const startHold = (e: PointerEvent) => {
      if (e.button !== undefined && e.button !== 0) return;
      suppressClick = false;
      this.#clearHold();
      this.#holdTimer = setTimeout(() => {
        this.#holdTimer = null;
        suppressClick = true;
        const level = getLevel(levelId);
        if (level) showSolutionPathModal(level);
      }, LEVEL_HOLD_MS);
    };

    const endHold = () => this.#clearHold();

    btn.addEventListener('pointerdown', startHold);
    btn.addEventListener('pointerup', endHold);
    btn.addEventListener('pointerleave', endHold);
    btn.addEventListener('pointercancel', endHold);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());

    btn.addEventListener('click', (e) => {
      if (suppressClick) {
        e.preventDefault();
        e.stopImmediatePropagation();
        suppressClick = false;
        return;
      }
      if (btn.getAttribute('aria-disabled') === 'true') return;
      this.#onSelectLevel(levelId);
    });
  }

  #buildTop(): HTMLElement {
    const top = document.createElement('header');
    top.style.cssText = [
      'height:48px',
      'display:grid',
      'grid-template-columns:1fr auto 1fr',
      'align-items:center',
      'margin-bottom:17px',
    ].join(';');

    const back = document.createElement('button');
    back.type = 'button';
    setIconLabel(back, 'back', '返回首页');
    back.style.cssText = [
      `min-height:${RULESET.ui.minTouchTargetPx}px`,
      'justify-self:start',
      'border:none',
      'background:transparent',
      'color:#dce3ed',
      'font-size:14px',
      'display:inline-flex',
      'align-items:center',
      `gap:${THEME.space.xxs}px`,
      'cursor:pointer',
      'padding:0',
      '-webkit-tap-highlight-color:transparent',
    ].join(';');
    back.addEventListener('click', () => this.#onBack());
    bindPressFeedback(back);

    const title = document.createElement('div');
    title.textContent = '选择关卡';
    title.style.cssText = 'font-size:20px;font-weight:850;text-align:center;';

    const total = document.createElement('div');
    total.style.cssText = [
      'text-align:right',
      `color:${THEME.text.secondary}`,
      'font-size:12px',
      'justify-self:end',
    ].join(';');
    this.#totalEl = total;

    top.append(back, title, total);
    return top;
  }

  #buildSummary(): HTMLElement {
    const summary = document.createElement('section');
    summary.style.cssText = [
      `background:${THEME.color.card}`,
      'border:1px solid rgba(255,255,255,0.06)',
      'border-radius:17px',
      'padding:15px 16px',
      'margin-bottom:22px',
    ].join(';');

    const row = document.createElement('div');
    row.style.cssText =
      'display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:750;';

    const label = document.createElement('span');
    label.textContent = '闯关进度';

    const unlocked = document.createElement('span');
    unlocked.style.cssText = `color:${THEME.color.bright};font-size:12px;`;
    this.#unlockedEl = unlocked;

    row.append(label, unlocked);

    const track = document.createElement('div');
    track.style.cssText =
      'height:6px;background:#485466;border-radius:99px;margin-top:12px;overflow:hidden;';
    const fill = document.createElement('div');
    fill.style.cssText = [
      'display:block',
      'height:100%',
      'width:0%',
      `background:linear-gradient(90deg,${THEME.color.accent},${THEME.color.bright})`,
      'border-radius:99px',
      `transition:width ${THEME.motion.durationStd}ms ${THEME.motion.easeOut}`,
    ].join(';');
    this.#fillEl = fill;
    track.appendChild(fill);

    summary.append(row, track);
    return summary;
  }

  #buildChapter(): HTMLElement {
    const h2 = document.createElement('h2');
    h2.style.cssText =
      'font-size:15px;font-weight:800;margin:0 2px 12px;color:inherit;';
    h2.append('全部关卡');
    const small = document.createElement('small');
    small.textContent = '按编号顺序闯关 · 通关解锁下一关';
    small.style.cssText = `display:block;color:${THEME.text.secondary};font-size:11px;font-weight:500;margin-top:4px;`;
    h2.appendChild(small);
    return h2;
  }

  #buildGrid(): HTMLElement {
    const grid = document.createElement('section');
    grid.setAttribute('aria-label', '关卡列表');
    grid.style.cssText = [
      'display:grid',
      'grid-template-columns:repeat(5,minmax(0,1fr))',
      'gap:12px',
    ].join(';');
    this.#listEl = grid;
    return grid;
  }

  #buildNote(): HTMLElement {
    const note = document.createElement('div');
    note.textContent = '完成当前关卡，即可解锁下一关';
    note.style.cssText =
      'text-align:center;color:#788497;font-size:11px;margin-top:23px;margin-bottom:8px;';
    return note;
  }

  #renderLevels(): void {
    if (!this.#listEl || !this.#progress) return;
    this.#listEl.replaceChildren();

    const levels = listLevels();
    const total = levels.length;
    const cleared = levels.filter((l) => this.#progress!.getStars(l.id) > 0)
      .length;
    const unlockedCount = levels.filter((l) =>
      this.#progress!.isUnlocked(l.id),
    ).length;
    const pct = total > 0 ? Math.min(100, (cleared / total) * 100) : 0;
    const focusId = resolveContinueLevelId(this.#progress);

    if (this.#totalEl) {
      this.#totalEl.textContent = `${cleared} / ${total} 已通关`;
    }
    if (this.#unlockedEl) {
      this.#unlockedEl.textContent = `已解锁 ${unlockedCount} / ${total}`;
    }
    if (this.#fillEl) {
      this.#fillEl.style.width = `${pct}%`;
    }

    for (const level of levels) {
      this.#listEl.appendChild(
        this.#levelNode(level.id, focusId === level.id),
      );
    }
  }

  #levelNode(levelId: string, isCurrent: boolean): HTMLButtonElement {
    const progress = this.#progress!;
    const unlocked = progress.isUnlocked(levelId);
    const stars = progress.getStars(levelId);
    const cleared = stars > 0;

    const btn = document.createElement('button');
    btn.type = 'button';
    // 不用 disabled：未解锁也需支持长按看路径；点击仍拦截
    btn.setAttribute('aria-disabled', unlocked ? 'false' : 'true');
    btn.setAttribute(
      'aria-label',
      cleared
        ? `关卡 ${levelId}，${stars} 星`
        : unlocked
          ? `关卡 ${levelId}，可挑战`
          : `关卡 ${levelId}，未解锁`,
    );

    const base = [
      'aspect-ratio:1/1',
      'width:100%',
      'border-radius:17px',
      'display:flex',
      'flex-direction:column',
      'align-items:center',
      'justify-content:center',
      'gap:3px',
      'position:relative',
      'box-sizing:border-box',
      'padding:0',
      `min-height:${RULESET.ui.minTouchTargetPx}px`,
      '-webkit-tap-highlight-color:transparent',
      `transition:transform ${THEME.motion.durationFast}ms ${THEME.motion.easeOut}`,
    ];

    if (cleared) {
      btn.style.cssText = [
        ...base,
        // 比未通关面板明显更亮的橙黄渐变
        'background:linear-gradient(145deg,#FFD078,#FF9B2E)',
        'color:#FFFFFF',
        'border:0',
        'box-shadow:inset 0 1px rgba(255,255,255,0.45),0 6px 14px rgba(241,132,44,0.35)',
        'cursor:pointer',
      ].join(';');
      const num = document.createElement('span');
      num.textContent = levelId;
      num.style.cssText =
        'font-size:19px;font-weight:850;line-height:1;color:#FFFFFF;text-shadow:0 1px 2px rgba(0,0,0,0.2);';
      const starEl = document.createElement('span');
      starEl.textContent = '★'.repeat(Math.max(1, stars));
      starEl.style.cssText = [
        'font-size:14px',
        'letter-spacing:0',
        `color:${THEME.color.goal}`,
        'line-height:1.2',
        'text-shadow:0 0 6px rgba(255,209,102,0.85),0 1px 2px rgba(0,0,0,0.25)',
      ].join(';');
      btn.append(num, starEl);
    } else if (unlocked && isCurrent) {
      btn.style.cssText = [
        ...base,
        `background:${THEME.color.card}`,
        `border:2px solid ${THEME.color.accent}`,
        'box-shadow:0 0 0 3px rgba(241,132,44,0.15),0 0 18px rgba(241,132,44,0.12)',
        'cursor:pointer',
        `color:${THEME.text.primary}`,
      ].join(';');
      const num = document.createElement('span');
      num.textContent = levelId;
      num.style.cssText =
        'font-size:19px;font-weight:850;line-height:1;color:#fff;';
      const tag = document.createElement('span');
      tag.textContent = '继续';
      tag.style.cssText = `font-size:10px;color:${THEME.color.bright};font-weight:800;`;
      btn.append(num, tag);
    } else if (unlocked) {
      btn.style.cssText = [
        ...base,
        `background:${THEME.color.panel}`,
        'border:1px solid rgba(255,255,255,0.06)',
        'cursor:pointer',
        `color:${THEME.text.primary}`,
      ].join(';');
      const num = document.createElement('span');
      num.textContent = levelId;
      num.style.cssText = 'font-size:19px;font-weight:850;line-height:1;';
      const tag = document.createElement('span');
      tag.textContent = '可玩';
      tag.style.cssText = `font-size:10px;color:${THEME.color.bright};font-weight:700;`;
      btn.append(num, tag);
    } else {
      btn.style.cssText = [
        ...base,
        'background:#252d3b',
        'color:#8792a3',
        'border:1px solid rgba(255,255,255,0.05)',
        'cursor:not-allowed',
      ].join(';');
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('width', '18');
      svg.setAttribute('height', '18');
      svg.setAttribute('aria-hidden', 'true');
      const rect = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'rect',
      );
      rect.setAttribute('x', '5');
      rect.setAttribute('y', '10');
      rect.setAttribute('width', '14');
      rect.setAttribute('height', '11');
      rect.setAttribute('rx', '2');
      rect.setAttribute('fill', 'none');
      rect.setAttribute('stroke', '#aeb8c8');
      rect.setAttribute('stroke-width', '1.8');
      const path = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'path',
      );
      path.setAttribute('d', 'M8 10V7a4 4 0 0 1 8 0v3');
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', '#aeb8c8');
      path.setAttribute('stroke-width', '1.8');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      svg.append(rect, path);
      const num = document.createElement('span');
      num.textContent = levelId;
      num.style.cssText = 'font-size:12px;font-weight:500;';
      btn.append(svg, num);
    }

    this.#bindLevelHold(btn, levelId);
    if (unlocked) {
      bindPressFeedback(btn);
    }
    return btn;
  }
}
