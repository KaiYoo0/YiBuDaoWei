/**
 * 主题预览（调试用，上线前可隐藏）
 * 展示色板、按钮态、格子四态、弹窗卡片样例。
 */
import { getSaveStore } from '../../platform';
import {
  brandFontCss,
  captionFontCss,
  THEME,
  titleFontCss,
} from '../themeSystem';
import { pageShellCss, panelCss, touchButtonCss } from '../ui/chrome';
import { setIconLabel } from '../ui/icons';
import type { Page } from './types';

export interface ThemePreviewPageOptions {
  onBack: () => void;
}

export class ThemePreviewPage implements Page {
  readonly id = 'themePreview' as const;

  #root: HTMLElement | null = null;
  readonly #onBack: () => void;

  constructor(options: ThemePreviewPageOptions) {
    this.#onBack = options.onBack;
  }

  mount(root: HTMLElement): void {
    const wrap = document.createElement('div');
    wrap.dataset.page = this.id;
    wrap.style.cssText = pageShellCss(['overflow:auto', 'gap:0']);

    const head = document.createElement('div');
    head.style.cssText = `display:flex;align-items:center;gap:${THEME.space.xs}px;margin-bottom:${THEME.space.md}px;`;

    const back = document.createElement('button');
    back.type = 'button';
    setIconLabel(back, 'back', '返回');
    back.style.cssText = [
      touchButtonCss(),
      'display:inline-flex',
      'align-items:center',
      'justify-content:center',
      `gap:${THEME.space.xxs}px`,
    ].join(';');
    back.addEventListener('click', () => this.#onBack());

    const title = document.createElement('div');
    title.textContent = '主题预览';
    title.style.cssText = `flex:1;${titleFontCss()};text-align:center;`;

    head.append(back, title);

    const note = document.createElement('div');
    note.textContent =
      '调试页 · 色板 / 按钮 / 格子 / 卡片均取自 THEME；特效开关可关闭氛围层';
    note.style.cssText = `${captionFontCss()};color:${THEME.text.secondary};margin-bottom:${THEME.space.md}px;`;

    wrap.append(
      head,
      note,
      this.#section('色板', this.#swatches()),
      this.#section('按钮态', this.#buttons()),
      this.#section('格子四态', this.#cells()),
      this.#section('弹窗卡片', this.#card()),
      this.#section('字号层级', this.#typeScale()),
      this.#effectsToggle(),
    );

    root.appendChild(wrap);
    this.#root = wrap;
  }

  unmount(): void {
    this.#root?.remove();
    this.#root = null;
  }

  #section(label: string, body: HTMLElement): HTMLElement {
    const box = document.createElement('div');
    box.style.cssText = `margin-bottom:${THEME.space.lg}px;`;
    const h = document.createElement('div');
    h.textContent = label;
    h.style.cssText = `${captionFontCss()};color:${THEME.text.secondary};letter-spacing:0.06em;margin-bottom:${THEME.space.xs}px;text-transform:uppercase;`;
    box.append(h, body);
    return box;
  }

  #swatches(): HTMLElement {
    const row = document.createElement('div');
    row.style.cssText = `display:flex;flex-wrap:wrap;gap:${THEME.space.xs}px;`;
    const entries: [string, string][] = [
      ['bg', THEME.color.bg],
      ['bgDeep', THEME.color.bgDeep],
      ['panel', THEME.color.panel],
      ['unvisited', THEME.color.unvisited],
      ['accent', THEME.color.accent],
      ['visited', THEME.color.visited],
      ['bright', THEME.color.bright],
      ['danger', THEME.color.danger],
      ['text', THEME.color.text],
      ['textSecondary', THEME.color.textSecondary],
    ];
    for (const [name, hex] of entries) {
      const item = document.createElement('div');
      item.style.cssText = `width:72px;`;
      const chip = document.createElement('div');
      chip.style.cssText = [
        `height:40px`,
        `border-radius:${THEME.radius.md}px`,
        `background:${hex}`,
        `border:1px solid ${THEME.color.border}`,
        `box-shadow:${THEME.shadow.cellCss}`,
      ].join(';');
      const lab = document.createElement('div');
      lab.textContent = name;
      lab.style.cssText = `${captionFontCss()};color:${THEME.text.muted};margin-top:4px;overflow:hidden;text-overflow:ellipsis;`;
      item.append(chip, lab);
      row.appendChild(item);
    }
    return row;
  }

  #buttons(): HTMLElement {
    const row = document.createElement('div');
    row.style.cssText = `display:flex;flex-wrap:wrap;gap:${THEME.space.xs}px;`;
    const mk = (label: string, opts?: Parameters<typeof touchButtonCss>[0]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = touchButtonCss(opts);
      if (opts?.disabled) b.disabled = true;
      return b;
    };
    row.append(
      mk('默认'),
      mk('强调', { accent: true }),
      mk('禁用', { disabled: true }),
      mk('通栏强调', { accent: true, block: true }),
    );
    return row;
  }

  #cells(): HTMLElement {
    const row = document.createElement('div');
    row.style.cssText = `display:flex;flex-wrap:wrap;gap:${THEME.space.sm}px;align-items:flex-end;`;
    const specs: {
      label: string;
      fill: string;
      stroke?: string;
      glow?: boolean;
    }[] = [
      {
        label: '未访问',
        fill: THEME.cell.unvisited,
        stroke: THEME.cell.strokeMuted,
      },
      {
        label: '已访问',
        fill: `linear-gradient(135deg, ${THEME.cell.visitedLight}, ${THEME.cell.visitedDeep})`,
      },
      {
        label: '起点',
        fill: THEME.cell.start,
        stroke: THEME.cell.stroke,
        glow: true,
      },
      {
        label: '端点',
        fill: THEME.cell.visitedDeep,
        stroke: THEME.cell.endpointStroke,
      },
    ];
    for (const s of specs) {
      const col = document.createElement('div');
      col.style.cssText = 'text-align:center;';
      const cell = document.createElement('div');
      cell.style.cssText = [
        'width:56px',
        'height:56px',
        `border-radius:${THEME.radius.cellMax}px`,
        `background:${s.fill}`,
        s.stroke
          ? `border:2px solid ${s.stroke}`
          : 'border:2px solid transparent',
        s.glow
          ? `box-shadow:0 0 12px ${THEME.cell.startGlow}, ${THEME.shadow.cellCss}`
          : `box-shadow:${THEME.shadow.cellCss}`,
        'display:flex',
        'align-items:center',
        'justify-content:center',
        'margin:0 auto',
      ].join(';');
      const lab = document.createElement('div');
      lab.textContent = s.label;
      lab.style.cssText = `${captionFontCss()};color:${THEME.text.secondary};margin-top:${THEME.space.xxs}px;`;
      col.append(cell, lab);
      row.appendChild(col);
    }
    return row;
  }

  #card(): HTMLElement {
    const card = document.createElement('div');
    card.style.cssText = panelCss([
      `padding:${THEME.space.md}px`,
      `max-width:360px`,
    ]);
    const t = document.createElement('div');
    t.textContent = '过关样例';
    t.style.cssText = titleFontCss() + ';text-align:center;';
    const stars = document.createElement('div');
    stars.textContent = '★ ★ ★';
    stars.style.cssText = [
      `margin:${THEME.space.md}px 0`,
      'text-align:center',
      `font-size:${THEME.space.xl}px`,
      `color:${THEME.color.bright}`,
      `animation:none`,
      `transition:transform ${THEME.motion.durationStd}ms ${THEME.motion.backOut}`,
    ].join(';');
    requestAnimationFrame(() => {
      stars.style.transform = 'scale(1.08)';
    });
    const meta = document.createElement('div');
    meta.textContent = '面板色 · 圆角 20 · 柔投影';
    meta.style.cssText = `${captionFontCss()};color:${THEME.text.secondary};text-align:center;margin-bottom:${THEME.space.sm}px;`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = '下一关';
    btn.style.cssText = touchButtonCss({ accent: true, block: true });
    card.append(t, stars, meta, btn);
    return card;
  }

  #typeScale(): HTMLElement {
    const box = document.createElement('div');
    box.style.cssText = `display:flex;flex-direction:column;gap:${THEME.space.xs}px;`;
    const brand = document.createElement('div');
    brand.textContent = '一步到位';
    brand.style.cssText = brandFontCss();
    const title = document.createElement('div');
    title.textContent = '页面标题 20–22 / 600';
    title.style.cssText = titleFontCss();
    const body = document.createElement('div');
    body.textContent = '正文 14–16 / 400 · The quick brown fox';
    body.style.cssText = `font-size:clamp(${THEME.typography.body.sizeMin}px,2.6vw,${THEME.typography.body.sizeMax}px);font-weight:${THEME.typography.body.weight};color:${THEME.text.primary}`;
    const cap = document.createElement('div');
    cap.textContent = '辅助说明 11–12 / 400';
    cap.style.cssText = `${captionFontCss()};color:${THEME.text.secondary}`;
    box.append(brand, title, body, cap);
    return box;
  }

  #effectsToggle(): HTMLElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    const paint = () => {
      const on = getSaveStore().data.settings.effects !== false;
      btn.textContent = on
        ? '特效 开（点按关闭氛围）'
        : '特效 关（点按恢复氛围）';
      btn.style.cssText = touchButtonCss({ accent: on, block: true });
    };
    paint();
    btn.addEventListener('click', () => {
      const cur = getSaveStore().data.settings.effects !== false;
      getSaveStore().setSettings({ effects: !cur });
      // 重挂以刷新氛围底
      const host = this.#root?.parentElement;
      if (host) {
        this.unmount();
        this.mount(host);
      } else {
        paint();
      }
    });
    return btn;
  }
}
