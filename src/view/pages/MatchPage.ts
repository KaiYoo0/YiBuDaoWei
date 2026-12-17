/**
 * 对局页（说明书 3.4 / 5 / 6.1 · U3 HUD）
 * 含提示消耗、高亮与激励广告占位；视觉取自主题 Token。
 */
import { LEVELS, getLevel, getNextLevel } from '../../config/levels';
import { RULESET } from '../../config/ruleset';
import { createBoard, type Board } from '../../core/board';
import { rateLevel } from '../../core/rating';
import type { CellPos, LevelConfig, MatchPhase } from '../../core/types';
import { getPlatform, registerAdUiPresenter } from '../../platform';
import { BoardView } from '../BoardView';
import { HintStock } from '../hint/HintStock';
import { getNextHintCell } from '../hint/nextHintCell';
import { BoardPlayInput } from '../input/BoardPlayInput';
import {
  createProgressStore,
  type ProgressStore,
} from '../progress/ProgressStore';
import { captionFontCss, THEME, titleFontCss } from '../themeSystem';
import { AdPlaceholderModal } from '../ui/AdPlaceholderModal';
import {
  bindPressFeedback,
  matchActionButtonCss,
  pageShellCss,
  safeBottomPad,
  touchButtonCss,
} from '../ui/chrome';
import { showConfirm } from '../ui/ConfirmModal';
import { GuideBanner } from '../ui/GuideBanner';
import { setIconLabel, type UiIconId } from '../ui/icons';
import { ResultModal } from '../ui/ResultModal';
import { pickClearPraise } from '../copy/clearPraise';
import { showToast } from '../ui/Toast';
import type { Page } from './types';

export interface MatchPageOptions {
  levelId?: string;
  onBackToMap: () => void;
  onHintStockChange?: (stock: number) => void;
  onProgressChange?: () => void;
}

export class MatchPage implements Page {
  readonly id = 'match' as const;

  #root: HTMLElement | null = null;
  #boardHost: HTMLElement | null = null;
  #titleEl: HTMLElement | null = null;
  #progressEl: HTMLElement | null = null;
  #contextEl: HTMLElement | null = null;
  #stockEl: HTMLElement | null = null;
  #guideHost: HTMLElement | null = null;
  #resetBtn: HTMLButtonElement | null = null;
  #hintBtn: HTMLButtonElement | null = null;
  #view: BoardView | null = null;
  #board: Board | null = null;
  #play: BoardPlayInput | null = null;
  #level: LevelConfig;
  #modal = new ResultModal();
  #adModal = new AdPlaceholderModal();
  #guide = new GuideBanner();
  #stock: HintStock;
  #progress: ProgressStore;
  #activeHint: CellPos | null = null;
  #clearing = false;
  #hintBusy = false;
  #hintsUsedThisMatch = 0;
  #levelStartedAt = 0;
  #progressFill: HTMLElement | null = null;
  readonly #onBackToMap: () => void;
  readonly #onHintStockChange?: (stock: number) => void;
  readonly #onProgressChange?: () => void;

  constructor(options: MatchPageOptions) {
    this.#onBackToMap = options.onBackToMap;
    this.#onHintStockChange = options.onHintStockChange;
    this.#onProgressChange = options.onProgressChange;
    this.#level =
      (options.levelId ? getLevel(options.levelId) : undefined) ?? LEVELS[0];
    this.#stock = new HintStock();
    this.#progress = createProgressStore();
  }

  open(levelId: string): void {
    const level = getLevel(levelId);
    if (level) {
      this.#level = level;
    }
  }

  get hintStock(): number {
    return this.#stock.value;
  }

  mount(root: HTMLElement): void {
    this.#stock = new HintStock();
    this.#progress = createProgressStore();

    registerAdUiPresenter((scene, unitId, cb) => {
      this.#adModal.show(scene, unitId, cb);
    });

    const wrap = document.createElement('div');
    wrap.dataset.page = this.id;
    wrap.style.cssText = pageShellCss([
      'padding-left:max(12px, env(safe-area-inset-left, 0px))',
      'padding-right:max(12px, env(safe-area-inset-right, 0px))',
      `padding-bottom:${safeBottomPad(THEME.space.md)}`,
      `gap:${THEME.space.xs}px`,
    ]);

    wrap.append(
      this.#buildHud(),
      this.#buildGuideHost(),
      this.#buildBoardHost(),
      this.#buildContextBar(),
      this.#buildBottomBar(),
    );
    root.appendChild(wrap);
    this.#root = wrap;

    this.#boardHost?.addEventListener('pointerdown', () => {
      this.#skipClearanceIfNeeded();
    });

    if (this.#boardHost) {
      this.#view = new BoardView({ container: this.#boardHost });
    }
    this.#loadLevel(this.#level, true);
  }

  unmount(): void {
    registerAdUiPresenter(null);
    this.#adModal.hide();
    this.#modal.hide();
    this.#guide.hide();
    this.#clearHint();
    this.#clearing = false;
    this.#play?.detach();
    this.#play = null;
    this.#view?.destroy();
    this.#view = null;
    this.#board = null;
    this.#root?.remove();
    this.#root = null;
    this.#boardHost = null;
    this.#guideHost = null;
    this.#titleEl = null;
    this.#progressEl = null;
    this.#contextEl = null;
    this.#stockEl = null;
    this.#progressFill = null;
    this.#resetBtn = null;
    this.#hintBtn = null;
  }

  /** 顶部 HUD：返回 / 关卡 / 提示 + 进度条，参考统一圆角面板 */
  #buildHud(): HTMLElement {
    const hud = document.createElement('div');
    hud.style.cssText = [
      'flex:0 0 auto',
      'display:flex',
      'flex-direction:column',
      `gap:${THEME.space.sm}px`,
      `padding:${THEME.space.sm}px ${THEME.space.md}px ${THEME.space.sm + 2}px`,
      `border-radius:${THEME.radius.panel}px`,
      `background:${THEME.color.panel}`,
      `border:1px solid ${THEME.color.border}`,
      'box-sizing:border-box',
    ].join(';');

    const row = document.createElement('div');
    row.style.cssText = [
      'display:flex',
      'align-items:center',
      `gap:${THEME.space.xs}px`,
      `min-height:${THEME.hud.topBarMinHeight}px`,
    ].join(';');

    const back = this.#chromeBtn('back', '返回', () => {
      if (this.#skipClearanceIfNeeded()) return;
      this.#backToMap();
    });
    // 左右同宽，保证关卡标题视觉居中；轻量文字按钮无重边框
    const sideSlot = 72;
    back.style.cssText = [
      `width:${sideSlot}px`,
      `min-height:${RULESET.ui.minTouchTargetPx}px`,
      'padding:0',
      'border:none',
      'background:transparent',
      `color:${THEME.text.primary}`,
      `font-size:${THEME.typography.button.size}px`,
      `font-weight:${THEME.typography.button.weight}`,
      'display:inline-flex',
      'align-items:center',
      'justify-content:flex-start',
      `gap:${THEME.space.xxs}px`,
      'cursor:pointer',
      'box-sizing:border-box',
      '-webkit-tap-highlight-color:transparent',
    ].join(';');

    const title = document.createElement('div');
    title.style.cssText = [
      'flex:1',
      titleFontCss(),
      'letter-spacing:0.04em',
      'text-align:center',
      'overflow:hidden',
      'text-overflow:ellipsis',
      'white-space:nowrap',
      'min-width:0',
      `color:${THEME.text.primary}`,
    ].join(';');
    this.#titleEl = title;

    // 提示库存暂隐藏；右侧占位保持标题居中
    const stock = document.createElement('div');
    stock.style.cssText = [
      `width:${sideSlot}px`,
      `min-height:${RULESET.ui.minTouchTargetPx}px`,
      'visibility:hidden',
      'pointer-events:none',
    ].join(';');
    this.#stockEl = stock;

    row.append(back, title, stock);

    const track = document.createElement('div');
    track.style.cssText = [
      'width:100%',
      'height:6px',
      'border-radius:999px',
      `background:${THEME.color.fill}`,
      'overflow:hidden',
    ].join(';');
    const fill = document.createElement('div');
    fill.style.cssText = [
      'height:100%',
      'width:0%',
      `background:${THEME.color.accent}`,
      'border-radius:999px',
      `transition:width ${THEME.motion.durationFast}ms ${THEME.motion.easeOut}`,
    ].join(';');
    this.#progressFill = fill;
    track.appendChild(fill);

    const progress = document.createElement('div');
    progress.style.cssText = [
      captionFontCss(),
      `color:${THEME.text.secondary}`,
      'text-align:center',
      'white-space:nowrap',
      'overflow:hidden',
      'text-overflow:ellipsis',
      'letter-spacing:0.02em',
    ].join(';');
    this.#progressEl = progress;

    hud.append(row, track, progress);
    return hud;
  }

  #buildGuideHost(): HTMLElement {
    const guideHost = document.createElement('div');
    guideHost.style.cssText = 'flex:0 0 auto;';
    this.#guideHost = guideHost;
    return guideHost;
  }

  #buildBoardHost(): HTMLElement {
    const boardHost = document.createElement('div');
    boardHost.style.cssText = [
      'flex:1 1 auto',
      'min-height:0',
      `border-radius:${THEME.radius.board}px`,
      'overflow:hidden',
      `box-shadow:${THEME.shadow.boardHostCss}`,
    ].join(';');
    this.#boardHost = boardHost;
    return boardHost;
  }

  #buildContextBar(): HTMLElement {
    const el = document.createElement('div');
    el.style.cssText = [
      'flex:0 0 auto',
      captionFontCss(),
      `color:${THEME.text.secondary}`,
      'text-align:center',
      `padding:${THEME.space.xxs}px ${THEME.space.xs}px`,
      `min-height:${THEME.space.lg}px`,
      'white-space:nowrap',
      'overflow:hidden',
      'text-overflow:ellipsis',
      `border-radius:${THEME.radius.md}px`,
      'box-sizing:border-box',
    ].join(';');
    this.#contextEl = el;
    return el;
  }

  #buildBottomBar(): HTMLElement {
    const bottomBar = document.createElement('div');
    bottomBar.style.cssText = [
      'flex:0 0 auto',
      'display:flex',
      'flex-direction:column',
      `gap:${THEME.space.sm}px`,
      'width:100%',
      `padding:${THEME.space.xxs}px 0 0`,
    ].join(';');

    this.#resetBtn = this.#actionBtn(
      'reset',
      '重置',
      () => void this.#resetBoard(),
      { block: true },
    );
    // 提示功能暂隐藏：不挂载按钮，逻辑保留便于日后恢复
    this.#hintBtn = null;
    void this.#onHintClick;

    bottomBar.append(this.#resetBtn);
    return bottomBar;
  }

  #chromeBtn(
    icon: UiIconId,
    label: string,
    onClick: () => void,
  ): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    setIconLabel(b, icon, label);
    b.style.cssText = [
      touchButtonCss(),
      'display:inline-flex',
      'align-items:center',
      'justify-content:center',
      `gap:${THEME.space.xxs}px`,
    ].join(';');
    b.addEventListener('click', onClick);
    bindPressFeedback(b);
    return b;
  }

  #actionBtn(
    icon: UiIconId,
    label: string,
    onClick: () => void,
    opts?: { primary?: boolean; layout?: 'row' | 'stack'; block?: boolean },
  ): HTMLButtonElement {
    const primary = opts?.primary === true;
    const layout = opts?.layout ?? 'row';
    const block = opts?.block === true;
    const b = document.createElement('button');
    b.type = 'button';
    setIconLabel(b, icon, label, { layout });
    b.dataset.variant = primary ? 'primary' : 'secondary';
    b.dataset.icon = icon;
    b.dataset.layout = layout;
    if (block) b.dataset.block = '1';
    b.style.cssText = matchActionButtonCss({ primary, layout, block });
    b.addEventListener('click', () => {
      if (b.disabled) return;
      if (this.#skipClearanceIfNeeded()) return;
      onClick();
    });
    bindPressFeedback(b);
    return b;
  }

  /** 过关演出中点按钮/棋盘 → 跳过直接结算（U5） */
  #skipClearanceIfNeeded(): boolean {
    if (!this.#clearing) return false;
    this.#view?.skipClearance();
    return true;
  }

  #paintActionBtn(
    btn: HTMLButtonElement | null,
    opts: {
      primary?: boolean;
      disabled: boolean;
      label: string;
      icon: UiIconId;
    },
  ): void {
    if (!btn) return;
    const layout = (btn.dataset.layout as 'row' | 'stack' | undefined) ?? 'row';
    const block = btn.dataset.block === '1';
    btn.disabled = opts.disabled;
    setIconLabel(btn, opts.icon, opts.label, { layout });
    btn.dataset.icon = opts.icon;
    btn.style.cssText = matchActionButtonCss({
      primary: opts.primary,
      disabled: opts.disabled,
      layout,
      block,
    });
    btn.dataset.variant = opts.primary ? 'primary' : 'secondary';
  }

  #bindPlay(): void {
    this.#play?.detach();
    this.#play = null;
    if (!this.#board || !this.#view) return;

    this.#play = new BoardPlayInput({
      board: this.#board,
      view: this.#view,
      platform: getPlatform(),
      target: this.#view.canvas,
      solution: this.#level.solution,
      onChanged: (meta) => this.#onBoardChanged(meta),
    });
    this.#play.attach();
  }

  #onBoardChanged(meta?: {
    provisional?: boolean;
    strokeReverted?: boolean;
  }): void {
    if (this.#activeHint) {
      this.#clearHint();
    }

    this.#syncView();

    if (!this.#board) return;

    if (this.#board.isWin()) {
      this.#enterCleared();
      return;
    }

    if (meta?.provisional) {
      this.#view?.setEndpointPulse(false);
      this.#setStatus('连线中');
      this.#refreshChrome({ keepStatus: true });
      return;
    }

    if (meta?.strokeReverted) {
      this.#view?.setEndpointPulse(false);
      this.#setStatus('走错了 · 本笔已清空，请重连');
      this.#refreshChrome({ keepStatus: true });
      return;
    }

    this.#refreshChrome();
    this.#view?.setEndpointPulse(this.#board.isDeadEnd());
  }

  #enterCleared(): void {
    if (this.#clearing || this.#modal.isOpen) return;
    this.#play?.setEnabled(false);
    this.#view?.setEndpointPulse(false);
    this.#clearHint();
    this.#clearing = true;
    this.#setStatus('过关演出中 · 点棋盘可跳过');
    this.#refreshChrome({ keepStatus: true });
    this.#view?.playClearance(() => {
      this.#clearing = false;
      this.#showResult();
    });
  }

  #showResult(): void {
    if (!this.#board) return;
    const stars = rateLevel(this.#board.stats);
    this.#progress.setStars(this.#level.id, stars);
    this.#progress.markGuideDone(this.#level.id);
    this.#progress.setCurrentLevelId(this.#level.id);
    this.#onProgressChange?.();

    const praise = pickClearPraise(stars);
    showToast(praise, 2400);

    const steps = Math.max(0, this.#board.snapshot.path.length - 1);
    const elapsedSec =
      this.#levelStartedAt > 0
        ? (performance.now() - this.#levelStartedAt) / 1000
        : 0;
    const next = getNextLevel(this.#level.id);
    const nextUnlocked = next ? this.#progress.isUnlocked(next.id) : false;

    this.#modal.show(
      {
        levelName: `第 ${this.#level.id} 关 · ${this.#level.name}`,
        stars,
        steps,
        elapsedSec,
        hintsUsed: this.#hintsUsedThisMatch,
        hasNext: Boolean(next) && nextUnlocked,
        headline: praise,
      },
      {
        onNext: () => {
          this.#modal.hide();
          if (next && this.#progress.isUnlocked(next.id)) {
            this.#loadLevel(next, true);
          }
        },
        onReplay: () => {
          this.#modal.hide();
          void this.#resetBoard({ skipConfirm: true });
        },
        onBackToMap: () => {
          this.#modal.hide();
          this.#backToMap();
        },
      },
    );
  }

  #loadLevel(level: LevelConfig, bindInput: boolean): void {
    this.#modal.hide();
    this.#guide.hide();
    this.#clearing = false;
    this.#hintBusy = false;
    this.#hintsUsedThisMatch = 0;
    this.#levelStartedAt = performance.now();
    this.#clearHint();
    this.#level = level;
    this.#board = createBoard({
      cells: level.cells,
      start: level.start,
      end: level.end,
    });
    if (this.#titleEl) {
      this.#titleEl.textContent = `第 ${level.id} 关`;
    }
    this.#syncView();
    this.#view?.setEndpointPulse(false);
    if (bindInput) this.#bindPlay();
    this.#play?.setEnabled(true);
    this.#refreshChrome();
    this.#showGuideIfNeeded();
  }

  #showGuideIfNeeded(): void {
    if (!this.#guideHost) return;
    const text = this.#progress.guideText(this.#level.id);
    if (!text) return;
    this.#guide.show(this.#guideHost, text, () => {
      this.#progress.markGuideDone(this.#level.id);
    });
  }

  #syncView(): void {
    if (!this.#board || !this.#view) return;
    this.#view.render(this.#board.snapshot, {
      cols: this.#level.cols,
      rows: this.#level.rows,
    });
  }

  #phase(): MatchPhase {
    return this.#board?.phase ?? 'idle';
  }

  #refreshChrome(options?: { keepStatus?: boolean }): void {
    const phase = this.#phase();
    const pathLen = this.#board?.snapshot.path.length ?? 1;
    const total = this.#board?.snapshot.cells.length ?? this.#level.cells.length;
    // 过关演出中保留按钮可点，用于跳过演出
    const canReset = this.#clearing || phase !== 'cleared';

    if (this.#progressEl) {
      this.#progressEl.textContent = `${pathLen} / ${total} 格`;
    }
    if (this.#progressFill) {
      const pct = total > 0 ? Math.min(100, (pathLen / total) * 100) : 0;
      this.#progressFill.style.width = `${pct}%`;
    }

    if (this.#stockEl) {
      this.#stockEl.textContent = `提示 ${this.#stock.value}`;
    }

    this.#paintActionBtn(this.#resetBtn, {
      icon: 'reset',
      disabled: !canReset,
      label: '重置',
    });

    const n = this.#stock.value;
    const tutorial = this.#progress.isTutorialLevel(this.#level.id);
    let hintIcon: UiIconId = 'hint';
    let hintLabel = n > 0 ? `提示 ${n}` : '获取提示';
    let hintDisabled =
      this.#hintBusy || (phase === 'cleared' && !this.#clearing);
    if (tutorial) {
      hintDisabled = hintDisabled || n <= 0;
      if (n <= 0) hintLabel = '获取提示';
    } else if (n <= 0) {
      hintIcon = 'hint';
      hintLabel = '获取提示';
    }
    if (this.#hintBusy) hintLabel = '加载中…';
    this.#paintActionBtn(this.#hintBtn, {
      icon: hintIcon,
      primary: true,
      disabled: hintDisabled,
      label: hintLabel,
    });

    if (options?.keepStatus) {
      this.#styleContext(phase === 'deadEnd');
      return;
    }

    if (phase === 'idle') {
      this.#setStatus('从绿点出发 · 拖拽连线，可沿原路拖回');
    } else if (phase === 'drawing') {
      this.#setStatus(
        this.#activeHint ? '提示中 · 走向高亮格' : '连线中 · 拖回可撤销',
      );
    } else if (phase === 'deadEnd') {
      this.#setStatus('路线已断 · 沿原路拖回或重置');
    } else if (phase === 'cleared' && !this.#clearing && !this.#modal.isOpen) {
      this.#setStatus('已过关');
    }
  }

  #setStatus(text: string): void {
    if (!this.#contextEl) return;
    this.#contextEl.textContent = text;
    const danger =
      text.includes('路线已断') ||
      text.includes('走错了') ||
      text.includes('广告失败');
    this.#styleContext(danger);
  }

  #styleContext(danger: boolean): void {
    if (!this.#contextEl) return;
    if (danger) {
      this.#contextEl.style.color = THEME.color.danger;
      this.#contextEl.style.background = THEME.color.dangerSoft;
      this.#contextEl.style.border = `1px solid ${THEME.color.danger}`;
    } else {
      this.#contextEl.style.color = THEME.text.secondary;
      this.#contextEl.style.background = 'transparent';
      this.#contextEl.style.border = '1px solid transparent';
    }
  }

  #notifyStock(): void {
    this.#onHintStockChange?.(this.#stock.value);
    this.#refreshChrome();
  }

  #onHintClick(): void {
    if (this.#skipClearanceIfNeeded()) return;
    if (!this.#board || this.#board.isWin() || this.#hintBusy) return;

    const cost = this.#level.hintCost || RULESET.hint.defaultCost;

    if (!this.#stock.canAfford(cost)) {
      if (this.#progress.isTutorialLevel(this.#level.id)) {
        this.#setStatus('新手关暂无广告 · 攒提示再来');
        return;
      }
      this.#hintBusy = true;
      this.#refreshChrome({ keepStatus: true });
      getPlatform().showRewardedAd('hint', (result) => {
        this.#hintBusy = false;
        if (result === 'completed') {
          this.#stock.grant(1);
          this.#notifyStock();
          this.#setStatus(`获得 1 次提示 · 当前 ${this.#stock.value}`);
        } else if (result === 'skipped') {
          this.#refreshChrome();
          this.#setStatus('已关闭广告 · 未获得提示');
        } else {
          this.#refreshChrome();
          this.#setStatus('广告失败 · 未获得提示');
        }
      });
      return;
    }

    const next = getNextHintCell(
      this.#board.snapshot.path,
      this.#level.solution,
    );
    if (!next) {
      this.#setStatus('当前无需提示');
      return;
    }

    if (!this.#stock.consume(cost)) {
      return;
    }

    this.#hintsUsedThisMatch += 1;
    this.#board.markHintUsed();
    this.#activeHint = next;
    this.#view?.setHintHighlight(next, RULESET.hint.highlightMs);
    this.#notifyStock();
    this.#setStatus('提示中 · 走向高亮格');
    getPlatform().audio.play('hint');
  }

  #clearHint(): void {
    this.#activeHint = null;
    this.#view?.clearHintHighlight();
  }

  async #resetBoard(opts?: { skipConfirm?: boolean }): Promise<void> {
    if (this.#skipClearanceIfNeeded()) return;
    const pathLen = this.#board?.snapshot.path.length ?? 1;
    if (!opts?.skipConfirm && pathLen > 1) {
      const ok = await showConfirm({
        title: '重置本关？',
        message: '当前连线进度将清空，无法恢复。',
        confirmLabel: '重置',
        cancelLabel: '取消',
      });
      if (!ok) return;
    }
    this.#modal.hide();
    this.#clearing = false;
    this.#hintsUsedThisMatch = 0;
    this.#levelStartedAt = performance.now();
    this.#clearHint();
    this.#board?.reset();
    this.#syncView();
    this.#view?.setEndpointPulse(false);
    this.#play?.setEnabled(true);
    this.#refreshChrome();
    getPlatform().audio.play('reset');
  }

  #backToMap(): void {
    this.#modal.hide();
    this.#adModal.hide();
    this.#onBackToMap();
  }
}
