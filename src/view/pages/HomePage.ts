/**
 * 首页（对齐「一步到位-首页」预览稿）
 * 品牌、进度、继续游戏 / 选择关卡、设置四宫格。
 */
import { LEVELS, listLevels } from '../../config/levels';
import { getSaveStore } from '../../platform';
import {
  createProgressStore,
  type ProgressStore,
} from '../progress/ProgressStore';
import { THEME, THEME_PREVIEW_ENABLED } from '../themeSystem';
import { createBrandLogo } from '../ui/brand';
import { bindPressFeedback, pageShellCss } from '../ui/chrome';
import { showToast } from '../ui/Toast';
import type { Page } from './types';

export interface HomePageOptions {
  onContinue: (levelId: string) => void;
  onOpenLevels: () => void;
  onOpenThemePreview?: () => void;
}

type SettingKey = 'sfx' | 'vibrate' | 'effects';

const SETTING_ICONS: Record<SettingKey | 'theme', string[]> = {
  sfx: [
    'M11 5 6 9H3v6h3l5 4z',
    'M15.5 8.5a5 5 0 0 1 0 7',
    'M18.5 5.5a9 9 0 0 1 0 13',
  ],
  vibrate: ['M6 8v8', 'M10 5v14', 'M14 8v8', 'M18 6v12'],
  effects: [
    'm12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7z',
    'm19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  ],
  theme: [
    'circle:12,12,3',
    'M19 15a2 2 0 0 0 1 2l-2 3a2 2 0 0 0-2 0h-4a2 2 0 0 0-2 0l-3-2a2 2 0 0 0 0-2v-4a2 2 0 0 0 0-2l2-3a2 2 0 0 0 2 0h4a2 2 0 0 0 2 0l3 2a2 2 0 0 0 0 2z',
  ],
};

/** 下一道待挑战关（已解锁且未通关）；否则当前关 */
export function resolveContinueLevelId(progress: ProgressStore): string {
  const next = LEVELS.find(
    (l) => progress.isUnlocked(l.id) && progress.getStars(l.id) === 0,
  )?.id;
  return next ?? progress.currentLevelId ?? '1';
}

export class HomePage implements Page {
  readonly id = 'home' as const;

  #root: HTMLElement | null = null;
  #countEl: HTMLElement | null = null;
  #hintEl: HTMLElement | null = null;
  #fillEl: HTMLElement | null = null;
  #continueSubEl: HTMLElement | null = null;
  #progress: ProgressStore | null = null;

  readonly #onContinue: (levelId: string) => void;
  readonly #onOpenLevels: () => void;
  readonly #onOpenThemePreview?: () => void;

  constructor(options: HomePageOptions) {
    this.#onContinue = options.onContinue;
    this.#onOpenLevels = options.onOpenLevels;
    this.#onOpenThemePreview = options.onOpenThemePreview;
  }

  mount(root: HTMLElement): void {
    this.#progress = createProgressStore();

    const wrap = document.createElement('div');
    wrap.dataset.page = this.id;
    wrap.style.cssText = pageShellCss([
      'overflow:auto',
      'display:flex',
      'flex-direction:column',
      `padding-left:max(22px, env(safe-area-inset-left, 0px))`,
      `padding-right:max(22px, env(safe-area-inset-right, 0px))`,
      'gap:0',
    ]);

    wrap.append(
      this.#buildBrand(),
      this.#buildProgressCard(),
      this.#buildContinueBtn(),
      this.#buildLevelsBtn(),
      this.#buildSettingsTitle(),
      this.#buildSettings(),
      this.#buildFooter(),
    );
    root.appendChild(wrap);
    this.#root = wrap;
    this.refresh();
  }

  refresh(): void {
    this.#progress = createProgressStore();
    this.#paintProgress();
  }

  unmount(): void {
    this.#root?.remove();
    this.#root = null;
    this.#countEl = null;
    this.#hintEl = null;
    this.#fillEl = null;
    this.#continueSubEl = null;
    this.#progress = null;
  }

  #buildBrand(): HTMLElement {
    const brand = document.createElement('header');
    brand.style.cssText = 'text-align:center;padding:30px 0 26px;';

    const logo = createBrandLogo({ size: 104 });
    logo.style.margin = '0 auto 16px';
    logo.style.borderRadius = '27px';
    logo.style.border = '1px solid rgba(255,255,255,0.12)';
    logo.style.boxShadow = '0 12px 28px #0d1420';

    const h1 = document.createElement('h1');
    h1.textContent = '一步到位';
    h1.style.cssText = [
      'font-size:32px',
      'letter-spacing:2px',
      'margin:0 0 7px',
      'font-weight:900',
      `color:${THEME.text.primary}`,
    ].join(';');

    const tag = document.createElement('div');
    tag.textContent = '每一步，都要恰到好处';
    tag.style.cssText = `color:${THEME.text.secondary};font-size:13px;letter-spacing:1px;`;

    brand.append(logo, h1, tag);
    return brand;
  }

  #buildProgressCard(): HTMLElement {
    const card = document.createElement('section');
    card.style.cssText = [
      `background:${THEME.color.card}`,
      `border:1px solid ${THEME.color.border}`,
      'border-radius:19px',
      'padding:17px',
      'margin:4px 0 20px',
    ].join(';');

    const row = document.createElement('div');
    row.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;gap:12px;';

    const strong = document.createElement('strong');
    strong.textContent = '当前进度';
    strong.style.cssText = 'font-size:15px;';

    const count = document.createElement('span');
    count.style.cssText = `color:${THEME.color.bright};font-weight:800;font-size:14px;`;
    this.#countEl = count;

    row.append(strong, count);

    const track = document.createElement('div');
    track.style.cssText =
      'height:7px;background:#485466;border-radius:99px;margin:13px 0 8px;overflow:hidden;';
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

    const hint = document.createElement('div');
    hint.style.cssText = `font-size:12px;color:${THEME.text.secondary};`;
    this.#hintEl = hint;

    card.append(row, track, hint);
    return card;
  }

  #buildContinueBtn(): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.style.cssText = [
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'text-align:center',
      'border-radius:17px',
      'min-height:62px',
      'font-weight:850',
      'letter-spacing:0.4px',
      `background:linear-gradient(110deg,${THEME.color.accent},${THEME.color.bright})`,
      'color:#fff',
      'font-size:19px',
      'box-shadow:0 8px 18px rgba(241,132,44,0.15)',
      'border:none',
      'width:100%',
      'cursor:pointer',
      'flex-direction:column',
      'gap:0',
      'padding:12px 16px',
      'box-sizing:border-box',
      '-webkit-tap-highlight-color:transparent',
    ].join(';');

    const label = document.createElement('span');
    label.textContent = '继续游戏';
    const sub = document.createElement('small');
    sub.style.cssText =
      'display:block;font-size:11px;font-weight:600;opacity:0.9;margin-top:4px;';
    this.#continueSubEl = sub;
    btn.append(label, sub);

    btn.addEventListener('click', () => {
      if (!this.#progress) return;
      const id = resolveContinueLevelId(this.#progress);
      this.#onContinue(id);
    });
    bindPressFeedback(btn);
    return btn;
  }

  #buildLevelsBtn(): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = '选择关卡　›';
    btn.style.cssText = [
      'margin-top:12px',
      `background:${THEME.color.card}`,
      'border:1px solid rgba(255,255,255,0.12)',
      `color:${THEME.text.primary}`,
      'font-size:16px',
      'min-height:54px',
      'border-radius:17px',
      'font-weight:850',
      'letter-spacing:0.4px',
      'width:100%',
      'cursor:pointer',
      'box-sizing:border-box',
      '-webkit-tap-highlight-color:transparent',
    ].join(';');
    btn.addEventListener('click', () => this.#onOpenLevels());
    bindPressFeedback(btn);
    return btn;
  }

  #buildSettingsTitle(): HTMLElement {
    const el = document.createElement('div');
    el.textContent = '游戏设置';
    el.style.cssText =
      'font-size:12px;color:#8390a3;margin:27px 2px 11px;letter-spacing:1px;';
    return el;
  }

  #buildSettings(): HTMLElement {
    const section = document.createElement('section');
    section.setAttribute('aria-label', '游戏设置');
    section.style.cssText =
      'display:grid;grid-template-columns:repeat(4,1fr);gap:9px;';
    section.append(
      this.#settingTile('音效', 'sfx'),
      this.#settingTile('震动', 'vibrate'),
      this.#settingTile('特效', 'effects'),
      this.#themeTile(),
    );
    return section;
  }

  #buildFooter(): HTMLElement {
    const footer = document.createElement('footer');
    footer.textContent = '一步一步，走到终点。';
    footer.style.cssText = [
      'margin-top:auto',
      'text-align:center',
      'color:#788497',
      'font-size:11px',
      'padding-top:30px',
    ].join(';');
    return footer;
  }

  #paintProgress(): void {
    if (!this.#progress) return;
    const levels = listLevels();
    const total = levels.length;
    const cleared = levels.filter((l) => this.#progress!.getStars(l.id) > 0)
      .length;
    const continueId = resolveContinueLevelId(this.#progress);
    const pct = total > 0 ? Math.min(100, (cleared / total) * 100) : 0;

    if (this.#countEl) {
      this.#countEl.textContent = `${cleared} / ${total} 关`;
    }
    if (this.#fillEl) {
      this.#fillEl.style.width = `${pct}%`;
    }
    if (this.#hintEl) {
      this.#hintEl.textContent =
        cleared <= 0
          ? '从第 1 关开始挑战吧！'
          : cleared >= total
            ? '全部通关，太厉害了！'
            : `已完成 ${cleared} 关，继续挑战吧！`;
    }
    if (this.#continueSubEl) {
      this.#continueSubEl.textContent =
        cleared >= total
          ? '再玩一局回顾精彩'
          : `从第 ${continueId} 关开始挑战`;
    }
  }

  #settingTile(label: string, key: SettingKey): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.style.cssText = this.#settingCss();

    const paint = () => {
      const on = getSaveStore().data.settings[key] !== false;
      btn.replaceChildren();
      btn.append(
        this.#svg(SETTING_ICONS[key], on ? THEME.color.bright : '#8c96a6', 23),
      );
      const b = document.createElement('b');
      b.textContent = label;
      b.style.cssText = 'font-size:12px;font-weight:700;';
      const small = document.createElement('small');
      small.textContent = on ? '开启' : '关闭';
      small.style.cssText = `font-size:10px;color:${on ? THEME.color.success : '#929cac'};`;
      btn.append(b, small);
    };

    paint();
    btn.addEventListener('click', () => {
      const cur = getSaveStore().data.settings[key] !== false;
      getSaveStore().setSettings({ [key]: !cur });
      paint();
      if (key === 'effects' && this.#root) {
        this.#root.style.cssText = pageShellCss([
          'overflow:auto',
          'display:flex',
          'flex-direction:column',
          `padding-left:max(22px, env(safe-area-inset-left, 0px))`,
          `padding-right:max(22px, env(safe-area-inset-right, 0px))`,
          'gap:0',
        ]);
      }
      showToast(`${label}已${cur ? '关闭' : '开启'}`);
    });
    bindPressFeedback(btn);
    return btn;
  }

  #themeTile(): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.style.cssText = this.#settingCss();
    btn.append(this.#svg(SETTING_ICONS.theme, THEME.color.bright, 23));
    const b = document.createElement('b');
    b.textContent = '主题';
    b.style.cssText = 'font-size:12px;font-weight:700;';
    const small = document.createElement('small');
    small.textContent = '设置';
    small.style.cssText = `font-size:10px;color:${THEME.color.success};`;
    btn.append(b, small);
    btn.addEventListener('click', () => {
      if (THEME_PREVIEW_ENABLED && this.#onOpenThemePreview) {
        this.#onOpenThemePreview();
        return;
      }
      showToast('主题设置即将开放');
    });
    bindPressFeedback(btn);
    return btn;
  }

  #settingCss(): string {
    return [
      `background:${THEME.color.card}`,
      `border:1px solid ${THEME.color.border}`,
      'border-radius:15px',
      'min-height:76px',
      'display:flex',
      'flex-direction:column',
      'align-items:center',
      'justify-content:center',
      'gap:6px',
      `color:${THEME.text.primary}`,
      'cursor:pointer',
      'padding:8px 4px',
      'box-sizing:border-box',
      '-webkit-tap-highlight-color:transparent',
    ].join(';');
  }

  #svg(paths: string[], stroke: string, size: number): SVGSVGElement {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'display:block;flex-shrink:0;';
    for (const d of paths) {
      if (d.startsWith('circle:')) {
        const [, cx, cy, r] = d.split(/[:,]/);
        const c = document.createElementNS(
          'http://www.w3.org/2000/svg',
          'circle',
        );
        c.setAttribute('cx', cx);
        c.setAttribute('cy', cy);
        c.setAttribute('r', r);
        c.setAttribute('fill', 'none');
        c.setAttribute('stroke', stroke);
        c.setAttribute('stroke-width', '1.9');
        svg.appendChild(c);
        continue;
      }
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', stroke);
      p.setAttribute('stroke-width', '1.9');
      p.setAttribute('stroke-linecap', 'round');
      p.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(p);
    }
    return svg;
  }
}
