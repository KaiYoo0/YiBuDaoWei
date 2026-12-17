/**
 * Pointer 输入（说明书 3.2 / 8.4）
 * 统一 pointerdown / move / up / cancel；失焦与切后台打断，避免幽灵路径。
 */
import type { CellPos } from '../../core/types';
import { posEquals } from '../../core/geometry';
import type { ScreenPoint } from '../boardLayout';

export type CellResolver = (point: ScreenPoint) => CellPos | null;

export type PointerHandlers = {
  onCellDown?: (pos: CellPos) => void;
  onCellEnter?: (pos: CellPos) => void;
  onPointerUp?: () => void;
  onPointerCancel?: () => void;
  /** 鼠标未按下时的悬停格（触控忽略） */
  onHover?: (pos: CellPos | null) => void;
};

export class PointerInput {
  readonly target: HTMLElement;
  readonly resolveCell: CellResolver;
  readonly handlers: PointerHandlers;

  #attached = false;
  #pointerId: number | null = null;
  #lastCell: CellPos | null = null;
  #hoverCell: CellPos | null = null;

  readonly #onDown = (e: PointerEvent) => this.#handleDown(e);
  readonly #onMove = (e: PointerEvent) => this.#handleMove(e);
  readonly #onUp = (e: PointerEvent) => this.#handleUp(e);
  readonly #onCancel = (e: PointerEvent) => this.#handleCancel(e);
  readonly #onLeave = () => this.#clearHover();
  readonly #onBlur = () => this.#interrupt();
  readonly #onVisibility = () => {
    if (document.visibilityState === 'hidden') {
      this.#interrupt();
    }
  };

  constructor(
    target: HTMLElement,
    resolveCell: CellResolver,
    handlers: PointerHandlers = {},
  ) {
    this.target = target;
    this.resolveCell = resolveCell;
    this.handlers = handlers;
  }

  attach(): void {
    if (this.#attached) return;
    this.target.addEventListener('pointerdown', this.#onDown);
    this.target.addEventListener('pointermove', this.#onMove);
    this.target.addEventListener('pointerup', this.#onUp);
    this.target.addEventListener('pointercancel', this.#onCancel);
    this.target.addEventListener('lostpointercapture', this.#onCancel);
    this.target.addEventListener('pointerleave', this.#onLeave);
    window.addEventListener('blur', this.#onBlur);
    document.addEventListener('visibilitychange', this.#onVisibility);
    this.#attached = true;
  }

  detach(): void {
    if (!this.#attached) return;
    this.#interrupt();
    this.#clearHover();
    this.target.removeEventListener('pointerdown', this.#onDown);
    this.target.removeEventListener('pointermove', this.#onMove);
    this.target.removeEventListener('pointerup', this.#onUp);
    this.target.removeEventListener('pointercancel', this.#onCancel);
    this.target.removeEventListener('lostpointercapture', this.#onCancel);
    this.target.removeEventListener('pointerleave', this.#onLeave);
    window.removeEventListener('blur', this.#onBlur);
    document.removeEventListener('visibilitychange', this.#onVisibility);
    this.#attached = false;
  }

  get isAttached(): boolean {
    return this.#attached;
  }

  get isActive(): boolean {
    return this.#pointerId !== null;
  }

  #pointFromEvent(e: PointerEvent): ScreenPoint {
    const rect = this.target.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  #handleDown(e: PointerEvent): void {
    if (this.#pointerId !== null) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    this.#pointerId = e.pointerId;
    try {
      this.target.setPointerCapture(e.pointerId);
    } catch {
      // 部分环境不支持 capture，忽略
    }

    const cell = this.resolveCell(this.#pointFromEvent(e));
    this.#lastCell = cell;
    if (cell) {
      this.handlers.onCellDown?.(cell);
    }
  }

  #handleMove(e: PointerEvent): void {
    // 未按下：仅鼠标悬停反馈
    if (this.#pointerId === null) {
      if (e.pointerType === 'mouse') {
        this.#setHover(this.resolveCell(this.#pointFromEvent(e)));
      }
      return;
    }
    if (this.#pointerId !== e.pointerId) return;
    const cell = this.resolveCell(this.#pointFromEvent(e));
    if (!cell) {
      // 拖出棋盘：不中断会话；清空 last 以便回到同格也能再次触发
      this.#lastCell = null;
      return;
    }
    if (this.#lastCell && posEquals(this.#lastCell, cell)) {
      return;
    }
    this.#lastCell = cell;
    this.handlers.onCellEnter?.(cell);
  }

  #setHover(cell: CellPos | null): void {
    if (cell === null && this.#hoverCell === null) return;
    if (cell && this.#hoverCell && posEquals(cell, this.#hoverCell)) return;
    this.#hoverCell = cell;
    this.handlers.onHover?.(cell);
  }

  #clearHover(): void {
    if (this.#hoverCell === null) {
      this.handlers.onHover?.(null);
      return;
    }
    this.#hoverCell = null;
    this.handlers.onHover?.(null);
  }

  #handleUp(e: PointerEvent): void {
    if (this.#pointerId !== e.pointerId) return;
    this.#releasePointer(e.pointerId);
    this.#pointerId = null;
    this.#lastCell = null;
    this.handlers.onPointerUp?.();
  }

  #handleCancel(e: PointerEvent): void {
    if (this.#pointerId !== null && e.pointerId !== this.#pointerId) return;
    this.#interrupt();
  }

  #interrupt(): void {
    if (this.#pointerId !== null) {
      this.#releasePointer(this.#pointerId);
      this.#pointerId = null;
      this.#lastCell = null;
      this.handlers.onPointerCancel?.();
    }
  }

  #releasePointer(pointerId: number): void {
    try {
      if (this.target.hasPointerCapture(pointerId)) {
        this.target.releasePointerCapture(pointerId);
      }
    } catch {
      // ignore
    }
  }
}
