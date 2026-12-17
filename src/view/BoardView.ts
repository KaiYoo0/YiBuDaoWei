/**
 * 棋盘渲染（说明书 2.2 / U2–U5）
 * 格子四态、路径流光、入格/撤销/死路/提示动效；特效关则降级为纯色+基础位移。
 */
import { RULESET } from '../config/ruleset';
import { cellKey, posEquals } from '../core/geometry';
import type { BoardSnapshot, CellPos } from '../core/types';
import {
  buildCellCenters,
  computeBoardLayout,
  hitTestCell,
  type BoardLayout,
  type ScreenPoint,
} from './boardLayout';
import { allowDecorFx, resolveReducedMotion } from './fx';
import { paintAtmosphere, resolveCellRadius, THEME } from './themeSystem';

export type { ScreenPoint } from './boardLayout';

export interface BoardViewOptions {
  container: HTMLElement;
  /** 强制降级动效（纯色切换）；默认跟随 settings.effects + prefers-reduced-motion */
  reducedMotion?: boolean;
}

export interface BoardGridSize {
  cols: number;
  rows: number;
}

type AnimKind = 'enter' | 'undo' | 'reset' | 'clear';

interface CellAnim {
  key: string;
  kind: AnimKind;
  start: number;
  duration: number;
}

export class BoardView {
  readonly container: HTMLElement;
  readonly canvas: HTMLCanvasElement;

  #ctx: CanvasRenderingContext2D;
  #ro: ResizeObserver;
  #reducedMotion: boolean;

  #snapshot: BoardSnapshot | null = null;
  #grid: BoardGridSize = { cols: 1, rows: 1 };
  #layout: BoardLayout | null = null;
  #centers = new Map<string, ScreenPoint>();

  #prevPathLen = 0;
  #prevPathTail: CellPos | null = null;
  #anims: CellAnim[] = [];
  #raf = 0;
  #clearanceToken = 0;
  #onClearanceDone: (() => void) | null = null;
  #invalid: { key: string; start: number; duration: number } | null = null;
  #endpointPulse = false;
  #deadEndShake: { start: number; duration: number } | null = null;
  #pathFlow: { start: number; duration: number } | null = null;
  /** 撤销时路径段收回：from=被退格 → to=新端点 */
  #pathRetract: {
    from: CellPos;
    to: CellPos;
    start: number;
    duration: number;
  } | null = null;
  #clearanceTimer = 0;
  #hint: { key: string; start: number; duration: number } | null = null;
  #pressedKey: string | null = null;
  #hoverKey: string | null = null;

  readonly #onVisibility = () => this.#handleVisibility();

  constructor(options: BoardViewOptions) {
    this.container = options.container;
    this.#reducedMotion = resolveReducedMotion(options.reducedMotion);

    this.container.style.position = 'relative';
    this.container.style.width = '100%';
    this.container.style.height = '100%';
    this.container.style.minHeight = '0';
    this.container.style.overflow = 'hidden';

    this.canvas = document.createElement('canvas');
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.touchAction = 'none';
    this.container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('[view/BoardView] 无法创建 2D 上下文');
    }
    this.#ctx = ctx;

    this.#ro = new ResizeObserver(() => this.resize());
    this.#ro.observe(this.container);
    document.addEventListener('visibilitychange', this.#onVisibility);
    this.resize();
  }

  get reducedMotion(): boolean {
    return this.#reducedMotion;
  }

  /** 运行时切换特效（地图「特效」开关后重进对局会重建；也可热切） */
  setReducedMotion(reduced: boolean): void {
    this.#reducedMotion = reduced;
    if (reduced) {
      this.#anims = [];
      this.#pressedKey = null;
      this.#hoverKey = null;
    }
    this.#paint();
  }

  /**
   * 根据关卡网格与对局快照重绘。
   * grid 提供 cols/rows；空位（不在 cells 内）不绘制。
   */
  render(snapshot: BoardSnapshot, grid: BoardGridSize): void {
    const prevLen = this.#prevPathLen;
    const nextLen = snapshot.path.length;
    this.#snapshot = {
      cells: snapshot.cells.map((c) => [c[0], c[1]] as CellPos),
      start: [snapshot.start[0], snapshot.start[1]],
      end: null,
      path: snapshot.path.map((c) => [c[0], c[1]] as CellPos),
    };
    this.#grid = { cols: grid.cols, rows: grid.rows };
    this.#recomputeLayout();

    // 基础位移动画降级时仍保留；渐变/光环由 decor 控制
    if (nextLen === 1 && prevLen > 1) {
      this.#pathRetract = null;
      this.#anims = this.#snapshot.cells.map((c) => ({
        key: cellKey(c),
        kind: 'reset' as const,
        start: performance.now(),
        duration: THEME.motion.enterCellMs,
      }));
    } else if (nextLen > prevLen && nextLen > 1) {
      this.#pathRetract = null;
      const entered = this.#snapshot.path[nextLen - 1];
      this.#anims.push({
        key: cellKey(entered),
        kind: 'enter',
        start: performance.now(),
        duration: THEME.motion.enterCellMs,
      });
    } else if (nextLen < prevLen && this.#prevPathTail) {
      const now = performance.now();
      const removed = this.#prevPathTail;
      this.#anims.push({
        key: cellKey(removed),
        kind: 'undo',
        start: now,
        duration: THEME.motion.enterCellMs,
      });
      if (nextLen > 0) {
        const to = this.#snapshot.path[nextLen - 1];
        this.#pathRetract = {
          from: [removed[0], removed[1]],
          to: [to[0], to[1]],
          start: now,
          duration: THEME.motion.enterCellMs,
        };
      } else {
        this.#pathRetract = null;
      }
    }

    this.#prevPathLen = nextLen;
    this.#prevPathTail =
      nextLen > 0
        ? ([
            this.#snapshot.path[nextLen - 1][0],
            this.#snapshot.path[nextLen - 1][1],
          ] as CellPos)
        : null;
    this.#paint();
    this.#ensureTicker();
  }

  /** 过关：路径流光约 300ms + 格子依次点亮；可 skipClearance 跳过 */
  playClearance(onDone?: () => void): void {
    if (!this.#snapshot) {
      onDone?.();
      return;
    }
    this.#onClearanceDone = onDone ?? null;
    this.#clearanceToken += 1;
    const token = this.#clearanceToken;
    this.#clearClearanceTimer();

    if (this.#reducedMotion) {
      this.#pathFlow = null;
      this.#finishClearance(token);
      return;
    }

    const now = performance.now();
    const n = this.#snapshot.path.length;
    const flowMs = Math.max(
      THEME.motion.clearanceMs,
      Math.max(0, n - 1) * THEME.motion.clearanceStepMs,
    );
    this.#pathFlow = { start: now, duration: flowMs };
    this.#anims = this.#snapshot.path.map((pos, i) => ({
      key: cellKey(pos),
      kind: 'clear' as const,
      start: now + (n <= 1 ? 0 : (i / (n - 1)) * flowMs),
      duration: THEME.motion.durationStd,
    }));
    this.#ensureTicker();

    const total = flowMs + THEME.motion.durationStd;
    this.#clearanceTimer = window.setTimeout(
      () => this.#finishClearance(token),
      total,
    );
  }

  skipClearance(): void {
    this.#anims = this.#anims.filter((a) => a.kind !== 'clear');
    this.#pathFlow = null;
    this.#pathRetract = null;
    this.#clearClearanceTimer();
    this.#finishClearance(this.#clearanceToken);
    this.#paint();
  }

  /** 格子中心 → 容器坐标（css px） */
  cellToScreen(pos: CellPos): ScreenPoint {
    return this.#centers.get(cellKey(pos)) ?? { x: 0, y: 0 };
  }

  /**
   * 容器坐标 → 格子；未命中有效格返回 null。
   * @param minHitRadius 触控放大命中（默认 0；输入层传入 ≥22）
   */
  screenToCell(point: ScreenPoint, minHitRadius = 0): CellPos | null {
    if (!this.#layout || !this.#snapshot) {
      return null;
    }
    return hitTestCell(
      point,
      this.#snapshot.cells,
      this.#centers,
      this.#layout.cellSize,
      minHitRadius,
    );
  }

  /** 非法移动反馈：红描边 + 轻微抖动（不改棋盘状态） */
  flashInvalid(pos: CellPos): void {
    this.#invalid = {
      key: cellKey(pos),
      start: performance.now(),
      duration: THEME.motion.invalidFlashMs,
    };
    this.#ensureTicker();
    this.#paint();
  }

  /** 死路端点：双抖约 200ms + 持续慢呼吸（说明书 3.4 / U5） */
  setEndpointPulse(active: boolean): void {
    if (active && !this.#endpointPulse) {
      this.#deadEndShake = {
        start: performance.now(),
        duration: THEME.motion.deadEndShakeMs,
      };
    }
    if (!active) {
      this.#deadEndShake = null;
    }
    this.#endpointPulse = active;
    if (active) {
      this.#ensureTicker();
    }
    this.#paint();
  }

  /**
   * 提示高亮：呼吸描边，默认 4s 淡出（RULESET.hint.highlightMs）
   * 传 null 立即清除。
   */
  setHintHighlight(pos: CellPos | null, durationMs: number = RULESET.hint.highlightMs): void {
    if (!pos) {
      this.#hint = null;
      this.#paint();
      return;
    }
    this.#hint = {
      key: cellKey(pos),
      start: performance.now(),
      duration: durationMs,
    };
    this.#ensureTicker();
    this.#paint();
  }

  clearHintHighlight(): void {
    this.setHintHighlight(null);
  }

  /** 按下态（拖拽端点 / 点按格） */
  setPressedCell(pos: CellPos | null): void {
    const next = pos ? cellKey(pos) : null;
    if (next === this.#pressedKey) return;
    this.#pressedKey = next;
    this.#paint();
    if (next) this.#ensureTicker();
  }

  /** 鼠标悬停（触控不启用；降级时忽略） */
  setHoverCell(pos: CellPos | null): void {
    if (this.#reducedMotion) {
      if (this.#hoverKey) {
        this.#hoverKey = null;
        this.#paint();
      }
      return;
    }
    const next = pos ? cellKey(pos) : null;
    if (next === this.#hoverKey) return;
    this.#hoverKey = next;
    this.#paint();
  }

  resize(): void {
    const rect = this.container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, this.#reducedMotion ? 1.5 : 3);
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.#ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.#recomputeLayout();
    this.#paint();
  }

  destroy(): void {
    this.#ro.disconnect();
    document.removeEventListener('visibilitychange', this.#onVisibility);
    this.#clearClearanceTimer();
    if (this.#raf) {
      cancelAnimationFrame(this.#raf);
      this.#raf = 0;
    }
    this.container.replaceChildren();
  }

  #handleVisibility(): void {
    if (document.visibilityState === 'hidden') {
      // 切后台：清瞬态、跳过过关演出，避免回来补帧堆积
      this.#invalid = null;
      this.#deadEndShake = null;
      this.#pathFlow = null;
      this.#pathRetract = null;
      this.#anims = [];
      this.#clearClearanceTimer();
      if (this.#onClearanceDone) {
        this.#finishClearance(this.#clearanceToken);
      }
      if (this.#raf) {
        cancelAnimationFrame(this.#raf);
        this.#raf = 0;
      }
      return;
    }
    this.#paint();
    this.#ensureTicker();
  }

  #clearClearanceTimer(): void {
    if (this.#clearanceTimer) {
      window.clearTimeout(this.#clearanceTimer);
      this.#clearanceTimer = 0;
    }
  }

  #finishClearance(token: number): void {
    if (token !== this.#clearanceToken) return;
    this.#pathFlow = null;
    this.#clearClearanceTimer();
    const cb = this.#onClearanceDone;
    this.#onClearanceDone = null;
    cb?.();
  }

  #recomputeLayout(): void {
    const rect = this.container.getBoundingClientRect();
    this.#layout = computeBoardLayout({
      containerWidth: rect.width,
      containerHeight: rect.height,
      cols: this.#grid.cols,
      rows: this.#grid.rows,
      cells: this.#snapshot?.cells,
    });
    this.#centers = this.#snapshot
      ? buildCellCenters(this.#snapshot.cells, this.#layout)
      : new Map();
  }

  #ensureTicker(): void {
    if (this.#raf) return;
    const tick = () => {
      const now = performance.now();
      this.#anims = this.#anims.filter((a) => now < a.start + a.duration);
      if (
        this.#invalid &&
        now >= this.#invalid.start + this.#invalid.duration
      ) {
        this.#invalid = null;
      }
      if (
        this.#deadEndShake &&
        now >= this.#deadEndShake.start + this.#deadEndShake.duration
      ) {
        this.#deadEndShake = null;
      }
      if (
        this.#pathFlow &&
        now >= this.#pathFlow.start + this.#pathFlow.duration
      ) {
        // 流光结束后保持满路径，直至 clearance 回调清掉
      }
      if (
        this.#pathRetract &&
        now >= this.#pathRetract.start + this.#pathRetract.duration
      ) {
        this.#pathRetract = null;
      }
      if (this.#hint && now >= this.#hint.start + this.#hint.duration) {
        this.#hint = null;
      }
      this.#paint();
      const breath =
        !this.#reducedMotion && (this.#snapshot?.path.length ?? 0) > 0;
      const need =
        breath ||
        this.#anims.length > 0 ||
        this.#endpointPulse ||
        this.#pathFlow !== null ||
        this.#pathRetract !== null ||
        this.#pressedKey !== null ||
        (this.#invalid !== null &&
          now < this.#invalid.start + this.#invalid.duration) ||
        (this.#deadEndShake !== null &&
          now < this.#deadEndShake.start + this.#deadEndShake.duration) ||
        (this.#hint !== null && now < this.#hint.start + this.#hint.duration);
      if (need) {
        this.#raf = requestAnimationFrame(tick);
      } else {
        this.#raf = 0;
      }
    };
    this.#raf = requestAnimationFrame(tick);
  }

  #animFactor(
    key: string,
    now: number,
  ): { scale: number; glow: number; enterT: number } {
    let scale = 1;
    let glow = 0;
    let enterT = 1;
    const from = THEME.motion.enterFromScale;
    for (const a of this.#anims) {
      if (a.key !== key) continue;
      const t = (now - a.start) / a.duration;
      if (t < 0 || t > 1) continue;
      if (a.kind === 'enter') {
        const e = 1 - Math.pow(1 - t, 3);
        scale = from + (1 - from) * e;
        enterT = e;
      } else if (a.kind === 'undo' || a.kind === 'reset') {
        scale = 1 - 0.12 * t;
        enterT = 1 - t;
      } else if (a.kind === 'clear') {
        glow = Math.sin(t * Math.PI) * THEME.motion.clearanceGlowPeak;
        scale = 1 + 0.06 * glow;
      }
    }
    return { scale, glow, enterT };
  }

  #paint(): void {
    const ctx = this.#ctx;
    const rect = this.container.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);

    paintAtmosphere(ctx, rect.width, rect.height, {
      reducedMotion: this.#reducedMotion,
    });

    if (!this.#snapshot || !this.#layout) return;

    const now = performance.now();
    const { cellSize } = this.#layout;
    const path = this.#snapshot.path;
    const start = this.#snapshot.start;
    const endpoint = path[path.length - 1];
    const visited = new Set(path.map(cellKey));
    const decor = allowDecorFx(this.#reducedMotion);
    const baseRadius = resolveCellRadius(cellSize);

    // 当前端点外发光（画在格子下方）
    if (decor && endpoint) {
      const ec = this.#centers.get(cellKey(endpoint));
      if (ec) {
        this.#paintCurrentGlow(ctx, ec.x, ec.y, cellSize);
      }
    }

    // 先画格子，路径后画压在中心上
    for (const cell of this.#snapshot.cells) {
      const center = this.#centers.get(cellKey(cell));
      if (!center) continue;
      const key = cellKey(cell);
      const isStart = posEquals(cell, start);
      const isCurrent = posEquals(cell, endpoint);
      const isVisited = visited.has(key);
      const isPressed = this.#pressedKey === key;
      const isHover = this.#hoverKey === key && !isPressed;
      const { scale, glow, enterT } = this.#animFactor(key, now);

      let endScale = isCurrent ? THEME.board.endpointScale : 1;
      if (isCurrent && decor) {
        const period = THEME.motion.pulsePeriodMs;
        const amp = this.#endpointPulse
          ? THEME.motion.breathAmplitude * 2.2
          : THEME.motion.breathAmplitude;
        endScale *= 1 + amp * (0.5 + 0.5 * Math.sin((now / period) * Math.PI * 2));
      }
      if (isPressed) {
        endScale *= THEME.board.pressScale;
      } else if (isHover && decor) {
        endScale *= THEME.board.hoverScale;
      }
      const size = cellSize * scale * endScale;

      let shakeX = 0;
      const invalidActive =
        this.#invalid &&
        this.#invalid.key === key &&
        now < this.#invalid.start + this.#invalid.duration;
      if (invalidActive && this.#invalid) {
        const t = (now - this.#invalid.start) / this.#invalid.duration;
        const px = THEME.motion.invalidShakePx;
        shakeX = Math.sin(t * Math.PI * 4) * px * (1 - t);
      } else if (
        isCurrent &&
        this.#deadEndShake &&
        now < this.#deadEndShake.start + this.#deadEndShake.duration
      ) {
        const t =
          (now - this.#deadEndShake.start) / this.#deadEndShake.duration;
        const waves = THEME.motion.deadEndShakeWaves;
        shakeX =
          Math.sin(t * Math.PI * 2 * waves) *
          THEME.motion.invalidShakePx *
          (1 - t);
      }

      const cx = center.x + shakeX;
      const cy = center.y;
      const x = cx - size / 2;
      const y = cy - size / 2;
      const r = Math.min(baseRadius * scale * endScale, size / 2);

      ctx.save();
      const undoLeaving = !isVisited && enterT < 1 && enterT > 0;
      this.#paintCellBody(ctx, {
        x,
        y,
        size,
        r,
        isStart,
        isCurrent,
        isVisited,
        isPressed,
        isHover,
        decor,
        enterT,
        undoLeaving,
      });

      this.#roundRect(ctx, x, y, size, r);
      if (invalidActive) {
        ctx.strokeStyle = THEME.cell.invalid;
        ctx.lineWidth = Math.max(2.5, cellSize * 0.08);
        ctx.stroke();
      } else if (isCurrent) {
        ctx.strokeStyle = THEME.cell.endpointStroke;
        ctx.lineWidth = Math.max(1.5, cellSize * THEME.board.endpointStrokeRatio);
        ctx.stroke();
      } else if (isHover && decor) {
        ctx.strokeStyle = THEME.cell.strokeHover;
        ctx.lineWidth = Math.max(1.5, cellSize * 0.06);
        ctx.stroke();
      } else if (!isVisited && !undoLeaving) {
        ctx.strokeStyle = THEME.cell.strokeMuted;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      if (glow > 0) {
        ctx.strokeStyle = THEME.path.clearanceGlowStrong;
        ctx.lineWidth = 2 + 4 * glow;
        ctx.stroke();
      }

      // 起点：绿色小圆点
      if (isStart) {
        const mr = size * THEME.board.markerRatio;
        ctx.beginPath();
        ctx.fillStyle = THEME.cell.startMarker;
        ctx.arc(cx, cy, mr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 通关后终格：金色中心圆点（与格子中心对齐）
      if (this.#pathFlow && isCurrent && path.length >= this.#snapshot.cells.length) {
        const mr = size * THEME.board.markerRatio * 0.85;
        ctx.beginPath();
        ctx.fillStyle = THEME.cell.goalMarker;
        ctx.arc(cx, cy, mr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      const hintActive =
        this.#hint &&
        this.#hint.key === key &&
        now < this.#hint.start + this.#hint.duration;
      if (hintActive && this.#hint) {
        const t = (now - this.#hint.start) / this.#hint.duration;
        const period = THEME.motion.hintPeriodMs;
        const breath = decor
          ? 0.45 + 0.55 * Math.abs(Math.sin((now / period) * Math.PI * 2))
          : 0.85;
        const fade = 1 - t;
        const a = 0.35 + 0.55 * breath * fade;
        ctx.strokeStyle = `rgba(${THEME.color.hintRgb}, ${a})`;
        ctx.lineWidth = Math.max(3, cellSize * 0.1) * (0.85 + 0.25 * breath);
        this.#roundRect(ctx, x, y, size, r);
        ctx.stroke();
      }

      ctx.restore();
    }

    this.#paintPath(ctx, path, cellSize, decor, now);

    if (!this.#reducedMotion && path.length > 0 && !this.#raf) {
      this.#ensureTicker();
    }
  }

  #paintCurrentGlow(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    cellSize: number,
  ): void {
    const pad = cellSize * THEME.board.startGlowPadRatio;
    const size = cellSize + pad * 2;
    const r = resolveCellRadius(cellSize) + pad * 0.5;
    ctx.save();
    ctx.shadowColor = THEME.cell.currentGlow;
    ctx.shadowBlur = cellSize * THEME.board.startGlowBlurRatio;
    ctx.fillStyle = THEME.cell.currentGlow;
    this.#roundRect(ctx, cx - size / 2, cy - size / 2, size, r);
    ctx.globalAlpha = 0.5;
    ctx.fill();
    ctx.restore();
  }

  #paintCellBody(
    ctx: CanvasRenderingContext2D,
    input: {
      x: number;
      y: number;
      size: number;
      r: number;
      isStart: boolean;
      isCurrent: boolean;
      isVisited: boolean;
      isPressed: boolean;
      isHover: boolean;
      decor: boolean;
      enterT: number;
      undoLeaving?: boolean;
    },
  ): void {
    const {
      x,
      y,
      size,
      r,
      isCurrent,
      isVisited,
      isPressed,
      isHover,
      decor,
      enterT,
      undoLeaving = false,
    } = input;

    if (decor && (isVisited || undoLeaving)) {
      const sh = THEME.shadow.cell;
      ctx.shadowColor = `rgba(0,0,0,${sh.alpha})`;
      ctx.shadowBlur = sh.blur;
      ctx.shadowOffsetY = sh.offsetY;
    } else if (decor && !isVisited) {
      const sh = THEME.shadow.cell;
      ctx.shadowColor = `rgba(0,0,0,${sh.alpha * 0.85})`;
      ctx.shadowBlur = sh.blur;
      ctx.shadowOffsetY = sh.offsetY;
    }

    if (undoLeaving) {
      ctx.fillStyle = this.#lerpHex(
        THEME.cell.unvisited,
        THEME.cell.visitedLight,
        enterT,
      );
    } else if (isCurrent) {
      ctx.fillStyle = isPressed ? THEME.cell.visitedPressed : THEME.cell.current;
    } else if (isVisited) {
      if (isPressed) {
        ctx.fillStyle = THEME.cell.visitedPressed;
      } else if (decor && enterT < 1) {
        ctx.fillStyle = this.#lerpHex(
          THEME.cell.unvisited,
          THEME.cell.visitedLight,
          enterT,
        );
      } else if (decor) {
        const grad = ctx.createLinearGradient(x, y, x + size, y + size);
        grad.addColorStop(0, THEME.cell.visited);
        grad.addColorStop(1, THEME.cell.visitedDeep);
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = THEME.cell.visited;
      }
    } else if (isPressed) {
      ctx.fillStyle = THEME.cell.pressed;
    } else if (isHover && decor) {
      ctx.fillStyle = THEME.cell.unvisitedHover;
    } else {
      ctx.fillStyle = THEME.cell.unvisited;
    }

    this.#roundRect(ctx, x, y, size, r);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // 未访问：轻微立体层次
    if (!isVisited && !undoLeaving && decor) {
      ctx.save();
      this.#roundRect(ctx, x, y, size, r);
      ctx.clip();
      const hi = ctx.createLinearGradient(x, y, x, y + size * 0.42);
      hi.addColorStop(0, THEME.cell.unvisitedHighlight);
      hi.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hi;
      ctx.fillRect(x, y, size, size * 0.42);

      const inset = ctx.createLinearGradient(x, y + size * 0.55, x, y + size);
      inset.addColorStop(0, 'rgba(0,0,0,0)');
      inset.addColorStop(1, THEME.cell.unvisitedInset);
      ctx.fillStyle = inset;
      ctx.fillRect(x, y + size * 0.55, size, size * 0.45);
      ctx.restore();
    }
  }

  /**
   * 日常对局不画连接线；仅过关演出时，沿格子中心从起点扫到终点。
   */
  #paintPath(
    ctx: CanvasRenderingContext2D,
    path: readonly CellPos[],
    cellSize: number,
    decor: boolean,
    now: number,
  ): void {
    if (!this.#pathFlow || path.length < 2) return;

    const flowT = Math.min(
      1,
      Math.max(0, (now - this.#pathFlow.start) / this.#pathFlow.duration),
    );
    const lw = cellSize * THEME.board.pathWidthRatio;

    const strokeUpTo = (upto: number) => {
      const maxI = Math.max(1, Math.floor((path.length - 1) * upto));
      ctx.beginPath();
      for (let i = 0; i <= maxI; i += 1) {
        const c = this.#centers.get(cellKey(path[i]));
        if (!c) continue;
        if (i === 0) ctx.moveTo(c.x, c.y);
        else ctx.lineTo(c.x, c.y);
      }
      if (maxI < path.length - 1 && upto < 1) {
        const segT = (path.length - 1) * upto - maxI;
        const a = this.#centers.get(cellKey(path[maxI]));
        const b = this.#centers.get(cellKey(path[maxI + 1]));
        if (a && b) {
          ctx.lineTo(a.x + (b.x - a.x) * segT, a.y + (b.y - a.y) * segT);
        }
      }
      ctx.stroke();
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (decor) {
      ctx.strokeStyle = THEME.path.clearanceGlow;
      ctx.lineWidth = lw * 1.55;
      strokeUpTo(flowT);
    }

    ctx.strokeStyle = THEME.path.clearanceOutline;
    ctx.lineWidth = lw + Math.max(1.5, cellSize * 0.04);
    strokeUpTo(flowT);

    ctx.strokeStyle = THEME.path.clearance;
    ctx.lineWidth = lw;
    strokeUpTo(flowT);

    // 流光头
    if (decor && flowT < 1) {
      const headIdx = (path.length - 1) * flowT;
      const i0 = Math.floor(headIdx);
      const i1 = Math.min(path.length - 1, i0 + 1);
      const a = this.#centers.get(cellKey(path[i0]));
      const b = this.#centers.get(cellKey(path[i1]));
      if (a && b) {
        const t = headIdx - i0;
        ctx.beginPath();
        ctx.fillStyle = THEME.path.clearanceGlowStrong;
        ctx.arc(
          a.x + (b.x - a.x) * t,
          a.y + (b.y - a.y) * t,
          lw * 0.9,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }

    ctx.restore();
  }

  #lerpHex(a: string, b: string, t: number): string {
    const pa = this.#parseHex(a);
    const pb = this.#parseHex(b);
    if (!pa || !pb) return b;
    const m = (x: number, y: number) => Math.round(x + (y - x) * t);
    return `rgb(${m(pa[0], pb[0])},${m(pa[1], pb[1])},${m(pa[2], pb[2])})`;
  }

  #parseHex(hex: string): [number, number, number] | null {
    const h = hex.replace('#', '');
    if (h.length !== 6) return null;
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
  }

  #roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    r: number,
  ): void {
    const radius = Math.min(r, size / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + size, y, x + size, y + size, radius);
    ctx.arcTo(x + size, y + size, x, y + size, radius);
    ctx.arcTo(x, y + size, x, y, radius);
    ctx.arcTo(x, y, x + size, y, radius);
    ctx.closePath();
  }
}
