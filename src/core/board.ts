/**
 * 棋盘规则核心（说明书第 3 章）
 * 纯类状态机：无 DOM / 引擎 / 平台副作用。
 */
import { RULESET } from '../config/ruleset';
import {
  buildCellSet,
  buildNeighborMap,
  cellKey,
  posEquals,
} from './geometry';
import type {
  BoardSnapshot,
  CellPos,
  CellVisitState,
  LevelStats,
  MatchPhase,
  MoveResult,
} from './types';

export interface Board {
  readonly snapshot: BoardSnapshot;
  readonly stats: LevelStats;
  readonly phase: MatchPhase;

  getCellState(pos: CellPos): CellVisitState | 'empty';
  /** 校验 from → to 是否合法（不改状态） */
  canMove(from: CellPos, to: CellPos): MoveResult;
  /** 从当前端点移向 to；非法不改状态 */
  move(to: CellPos): MoveResult;
  /** 路径尾回退一格；无法回退返回 false */
  undo(): boolean;
  /**
   * 将路径截断到指定长度（用于拖拽松手后撤销本笔错线）。
   * 不增加 usedUndo（非玩家主动撤销）。
   */
  revertToLength(length: number): void;
  /** 回到仅含起点的初始状态，并清零本局统计 */
  reset(): void;
  isWin(): boolean;
  isDeadEnd(): boolean;
  /** 标记本局已使用提示（说明书 5 / 6.1） */
  markHintUsed(): void;
}

export interface CreateBoardInput {
  cells: readonly CellPos[];
  start: CellPos;
  /** 本期恒为 null；传入非 null 将被忽略并按 RULESET 置空 */
  end?: CellPos | null;
}

class BoardImpl implements Board {
  readonly #cells: readonly CellPos[];
  readonly #start: CellPos;
  readonly #cellSet: Set<string>;
  readonly #neighbors: Map<string, readonly CellPos[]>;

  #path: CellPos[];
  #visited: Set<string>;
  #usedUndo = 0;
  #usedHint = false;

  constructor(input: CreateBoardInput) {
    if (input.cells.length === 0) {
      throw new Error('[core/board] cells 不能为空');
    }

    const cellSet = buildCellSet(input.cells);
    if (!cellSet.has(cellKey(input.start))) {
      throw new Error('[core/board] start 必须落在 cells 内');
    }

    this.#cells = input.cells.map((c) => [c[0], c[1]] as CellPos);
    this.#start = [input.start[0], input.start[1]];
    this.#cellSet = cellSet;
    this.#neighbors = buildNeighborMap(this.#cells);

    // 说明书：本期 end 恒为 null
    void RULESET.board.endAlwaysNull;
    void input.end;

    this.#path = [this.#start];
    this.#visited = new Set([cellKey(this.#start)]);
  }

  get snapshot(): BoardSnapshot {
    return {
      cells: this.#cells,
      start: this.#start,
      end: null,
      path: this.#path.slice(),
    };
  }

  get stats(): LevelStats {
    return {
      usedUndo: this.#usedUndo,
      usedHint: this.#usedHint,
    };
  }

  get phase(): MatchPhase {
    if (this.isWin()) {
      return 'cleared';
    }
    if (this.isDeadEnd()) {
      return 'deadEnd';
    }
    if (this.#path.length > 1) {
      return 'drawing';
    }
    return 'idle';
  }

  getCellState(pos: CellPos): CellVisitState | 'empty' {
    const key = cellKey(pos);
    if (!this.#cellSet.has(key)) {
      return 'empty';
    }
    if (!this.#visited.has(key)) {
      return 'unvisited';
    }
    const endpoint = this.#path[this.#path.length - 1];
    if (posEquals(pos, endpoint)) {
      return 'endpoint';
    }
    return 'visited';
  }

  canMove(from: CellPos, to: CellPos): MoveResult {
    const toKey = cellKey(to);
    if (!this.#cellSet.has(toKey)) {
      return { ok: false, reason: 'empty' };
    }

    const fromKey = cellKey(from);
    if (!this.#cellSet.has(fromKey)) {
      return { ok: false, reason: 'empty' };
    }

    const neighbors = this.#neighbors.get(fromKey) ?? [];
    const adjacent = neighbors.some((n) => posEquals(n, to));
    if (!adjacent) {
      // 斜向、隔空、同格等均属非法方向
      return { ok: false, reason: 'invalid-direction' };
    }

    if (this.#visited.has(toKey)) {
      return { ok: false, reason: 'visited' };
    }

    return { ok: true };
  }

  move(to: CellPos): MoveResult {
    const from = this.#path[this.#path.length - 1];
    const result = this.canMove(from, to);
    if (!result.ok) {
      return result;
    }

    this.#path.push([to[0], to[1]]);
    this.#visited.add(cellKey(to));
    return { ok: true };
  }

  undo(): boolean {
    if (this.#path.length <= 1) {
      return false;
    }

    const removed = this.#path.pop();
    if (!removed) {
      return false;
    }
    this.#visited.delete(cellKey(removed));
    this.#usedUndo += 1;
    return true;
  }

  revertToLength(length: number): void {
    const target = Math.max(1, Math.min(length, this.#path.length));
    while (this.#path.length > target) {
      const removed = this.#path.pop();
      if (!removed) break;
      this.#visited.delete(cellKey(removed));
    }
  }

  reset(): void {
    this.#path = [this.#start];
    this.#visited = new Set([cellKey(this.#start)]);
    this.#usedUndo = 0;
    this.#usedHint = false;
  }

  isWin(): boolean {
    // 边界：cells.length <= 1 直接判胜利（说明书第 3 章）
    if (this.#cells.length <= 1) {
      return true;
    }
    return this.#visited.size === this.#cells.length;
  }

  isDeadEnd(): boolean {
    if (this.isWin()) {
      return false;
    }

    const endpoint = this.#path[this.#path.length - 1];
    const neighbors = this.#neighbors.get(cellKey(endpoint)) ?? [];
    const hasOpen = neighbors.some((n) => !this.#visited.has(cellKey(n)));
    if (hasOpen) {
      return false;
    }

    // 端点无未访问邻格，且仍有未访问格
    return this.#visited.size < this.#cells.length;
  }

  markHintUsed(): void {
    this.#usedHint = true;
  }
}

/** 创建可对局棋盘实例 */
export function createBoard(input: CreateBoardInput): Board {
  return new BoardImpl(input);
}
