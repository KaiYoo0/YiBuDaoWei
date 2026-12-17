/**
 * 对局输入编排（说明书 3.2）
 * 拖拽：过程中不报错，松手再判定；错则清空本笔连线（不计撤销次数）。
 * 沿原路径拖回上一格：逐步回退（计入撤销，替代撤销按钮）。
 * 点按：单格仍即时校验；非法可提示。
 */
import { posEquals } from '../../core/geometry';
import type { Board } from '../../core/board';
import type { CellPos } from '../../core/types';
import type { PlatformAdapter } from '../../platform/types';
import type { BoardView } from '../BoardView';
import { RULESET } from '../../config/ruleset';
import { orthogonalSteps } from './pathExtend';
import { isPathPrefixOfSolution } from './pathValidate';
import { PointerInput } from './PointerInput';

export type BoardChangeMeta = {
  /** 拖拽进行中的临时更新，松手前不展示死路文案 */
  provisional?: boolean;
  /** 本笔因错误被清空 */
  strokeReverted?: boolean;
};

export class BoardPlayInput {
  readonly board: Board;
  readonly view: BoardView;
  readonly platform: PlatformAdapter;
  readonly onChanged: (meta?: BoardChangeMeta) => void;
  /** 官方解法；用于松手判定本笔是否走错 */
  solution: readonly CellPos[];

  #pointer: PointerInput;
  #dragging = false;
  #enabled = true;
  /** 本笔按下时的路径长度 */
  #strokeStartLen = 1;

  constructor(input: {
    board: Board;
    view: BoardView;
    platform: PlatformAdapter;
    target: HTMLElement;
    onChanged: (meta?: BoardChangeMeta) => void;
    solution?: readonly CellPos[];
  }) {
    this.board = input.board;
    this.view = input.view;
    this.platform = input.platform;
    this.onChanged = input.onChanged;
    this.solution = input.solution ?? [];

    this.#pointer = new PointerInput(
      input.target,
      (point) => {
        // 拖拽时放大命中，滑过更快接上相邻格
        const base = RULESET.ui.minTouchTargetPx / 2;
        const radius = this.#dragging ? Math.max(base * 1.75, 28) : base;
        return this.view.screenToCell(point, radius);
      },
      {
        onCellDown: (pos) => this.#onCellDown(pos),
        onCellEnter: (pos) => this.#onCellEnter(pos),
        onPointerUp: () => this.#onPointerUp(),
        onPointerCancel: () => this.#onPointerCancel(),
        onHover: (pos) => this.view.setHoverCell(pos),
      },
    );
  }

  attach(): void {
    this.#pointer.attach();
  }

  detach(): void {
    this.#pointer.detach();
    this.#dragging = false;
  }

  setEnabled(enabled: boolean): void {
    this.#enabled = enabled;
    if (!enabled) {
      this.#dragging = false;
    }
  }

  setSolution(solution: readonly CellPos[]): void {
    this.solution = solution;
  }

  get isDragging(): boolean {
    return this.#dragging;
  }

  #endpoint(): CellPos {
    const path = this.board.snapshot.path;
    return path[path.length - 1];
  }

  #beginStroke(): void {
    this.#strokeStartLen = this.board.snapshot.path.length;
    this.#dragging = true;
    this.view.setPressedCell(this.#endpoint());
  }

  #endStrokeVisual(): void {
    this.view.setPressedCell(null);
    this.view.setHoverCell(null);
  }

  #onCellDown(pos: CellPos): void {
    if (!this.#enabled || this.board.isWin()) return;

    const endpoint = this.#endpoint();

    // 从端点按下 → 开始一笔拖拽
    if (posEquals(pos, endpoint)) {
      this.#beginStroke();
      return;
    }

    // 点按相邻格：先落子，并开启本笔（可继续拖）
    this.#beginStroke();
    this.#extendToward(pos, { silent: false });
  }

  #onCellEnter(pos: CellPos): void {
    if (!this.#enabled || this.board.isWin()) return;
    if (!this.#dragging) return;
    // 拖拽过程：非法不提示，能连则继续连
    this.#extendToward(pos, { silent: true });
  }

  #onPointerUp(): void {
    this.#finalizeStroke();
  }

  #onPointerCancel(): void {
    // 打断：本笔未确认，直接撤回本笔连线
    if (this.#dragging && this.board.snapshot.path.length > this.#strokeStartLen) {
      this.board.revertToLength(this.#strokeStartLen);
      this.onChanged({ strokeReverted: true });
    }
    this.#dragging = false;
    this.#endStrokeVisual();
  }

  /**
   * 松手判定：相对解法走错或走入死路 → 清空本笔连线；否则保留。
   */
  #finalizeStroke(): void {
    if (!this.#dragging) return;

    const startLen = this.#strokeStartLen;
    const path = this.board.snapshot.path;
    const extended = path.length > startLen;

    let wrong = false;
    if (extended) {
      if (this.board.isDeadEnd()) {
        wrong = true;
      } else if (
        this.solution.length > 0 &&
        !isPathPrefixOfSolution(path, this.solution)
      ) {
        wrong = true;
      }
    }

    this.#dragging = false;
    this.#endStrokeVisual();

    if (wrong) {
      this.board.revertToLength(startLen);
      this.platform.vibrate(10);
      this.platform.audio.play('invalid');
      this.onChanged({ strokeReverted: true });
      return;
    }

    if (extended) {
      this.onChanged();
    }
  }

  #extendToward(target: CellPos, options: { silent: boolean }): void {
    const from = this.#endpoint();
    if (posEquals(from, target)) return;

    // 沿原路线拖回：目标为路径上上一格（或回溯路径上的格）则逐步复原
    if (this.#backtrackToward(target)) {
      this.view.setPressedCell(this.#endpoint());
      this.onChanged({ provisional: true });
      if (options.silent) {
        this.platform.vibrate(8);
      }
      return;
    }

    const steps = orthogonalSteps(from, target);
    if (!steps) {
      // 斜向：拖拽中静默忽略，点按仍提示
      if (!options.silent) {
        this.#reject(target);
      }
      return;
    }

    if (steps.length === 0) return;

    let moved = 0;
    for (const step of steps) {
      // 前进途中若踩到路径上一格，改为回退
      if (this.#isImmediatePrev(step)) {
        if (this.board.undo()) {
          moved += 1;
          this.platform.audio.play('undo');
        }
        break;
      }
      const result = this.board.move(step);
      if (!result.ok) {
        if (!options.silent) {
          this.#reject(step);
        }
        // 拖拽：停在此格，手指滑到其它合法邻格仍可继续
        break;
      }
      moved += 1;
      this.platform.audio.play('cell');
    }

    if (moved > 0) {
      this.view.setPressedCell(this.#endpoint());
      this.onChanged({ provisional: true });
      if (options.silent) {
        this.platform.vibrate(8);
      }
    }
  }

  /** 路径上紧邻端点的上一格 */
  #isImmediatePrev(pos: CellPos): boolean {
    const path = this.board.snapshot.path;
    if (path.length < 2) return false;
    return posEquals(path[path.length - 2], pos);
  }

  /** 拖到路径上一格时回退一步；连续拖回由多次 enter 叠加 */
  #backtrackToward(target: CellPos): boolean {
    if (!this.#isImmediatePrev(target)) return false;
    const ok = this.board.undo();
    if (ok) {
      this.platform.audio.play('undo');
    }
    return ok;
  }

  #reject(pos: CellPos): void {
    this.view.flashInvalid(pos);
    this.platform.vibrate(12);
    this.platform.audio.play('invalid');
  }
}
