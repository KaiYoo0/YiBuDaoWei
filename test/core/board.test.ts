/**
 * 棋盘规则单测（说明书 T1–T6 规则分支）
 */
import { describe, expect, it } from 'vitest';
import { createBoard } from '../../src/core/board';
import { rateLevel } from '../../src/core/rating';
import type { CellPos } from '../../src/core/types';

/** 3 格直道：便于走通 / 死路构造 */
const LINE3 = {
  cells: [
    [0, 0],
    [0, 1],
    [0, 2],
  ] as const satisfies readonly CellPos[],
  start: [0, 0] as CellPos,
};

/** 2×2 方块 */
const SQUARE = {
  cells: [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ] as const satisfies readonly CellPos[],
  start: [0, 0] as CellPos,
};

function pathOf(board: ReturnType<typeof createBoard>): CellPos[] {
  return [...board.snapshot.path];
}

describe('createBoard 初始态', () => {
  it('起点已访问且为端点；end 恒为 null', () => {
    const board = createBoard(LINE3);
    expect(board.getCellState([0, 0])).toBe('endpoint');
    expect(board.getCellState([0, 1])).toBe('unvisited');
    expect(board.snapshot.end).toBeNull();
    expect(board.snapshot.path).toEqual([[0, 0]]);
    expect(board.phase).toBe('idle');
  });

  it('cells.length <= 1 直接判胜利', () => {
    const board = createBoard({ cells: [[2, 3]], start: [2, 3] });
    expect(board.isWin()).toBe(true);
    expect(board.isDeadEnd()).toBe(false);
    expect(board.phase).toBe('cleared');
  });
});

describe('canMove / move（T1 正常 / T2 斜向 / T3 重复）', () => {
  it('T1：正交进入未访问格成功，路径延伸', () => {
    const board = createBoard(LINE3);
    expect(board.canMove([0, 0], [0, 1])).toEqual({ ok: true });
    expect(board.move([0, 1])).toEqual({ ok: true });
    expect(pathOf(board)).toEqual([
      [0, 0],
      [0, 1],
    ]);
    expect(board.getCellState([0, 0])).toBe('visited');
    expect(board.getCellState([0, 1])).toBe('endpoint');
  });

  it('T2：斜向非法，状态不变', () => {
    const board = createBoard(SQUARE);
    const before = pathOf(board);
    const result = board.move([1, 1]);
    expect(result).toEqual({ ok: false, reason: 'invalid-direction' });
    expect(pathOf(board)).toEqual(before);
    expect(board.stats.usedUndo).toBe(0);
  });

  it('隔空非法 → invalid-direction，不改状态', () => {
    const board = createBoard(LINE3);
    const before = pathOf(board);
    expect(board.move([0, 2])).toEqual({
      ok: false,
      reason: 'invalid-direction',
    });
    expect(pathOf(board)).toEqual(before);
  });

  it('空位 → empty，不改状态', () => {
    const board = createBoard(LINE3);
    const before = pathOf(board);
    expect(board.canMove([0, 0], [9, 9])).toEqual({
      ok: false,
      reason: 'empty',
    });
    expect(board.move([9, 9])).toEqual({ ok: false, reason: 'empty' });
    expect(pathOf(board)).toEqual(before);
  });

  it('T3：重复进入已访问格 → visited，不改状态', () => {
    const board = createBoard(SQUARE);
    expect(board.move([0, 1]).ok).toBe(true);
    expect(board.move([1, 1]).ok).toBe(true);
    const before = pathOf(board);
    expect(board.move([0, 1])).toEqual({ ok: false, reason: 'visited' });
    expect(pathOf(board)).toEqual(before);
  });
});

describe('win / deadEnd（T1 / T4）', () => {
  it('T1：走完全部格子判定胜利', () => {
    const board = createBoard(LINE3);
    expect(board.move([0, 1]).ok).toBe(true);
    expect(board.isWin()).toBe(false);
    expect(board.move([0, 2]).ok).toBe(true);
    expect(board.isWin()).toBe(true);
    expect(board.isDeadEnd()).toBe(false);
    expect(board.phase).toBe('cleared');
  });

  it('T4：死路可判定，撤销后可继续', () => {
    // 形如 0,0—0,1—0,2，且 0,1 下挂 1,1；走入 1,1 后堵死，0,2 未访问
    const dead = createBoard({
      cells: [
        [0, 0],
        [0, 1],
        [0, 2],
        [1, 1],
      ],
      start: [0, 0],
    });
    expect(dead.move([0, 1]).ok).toBe(true);
    expect(dead.move([1, 1]).ok).toBe(true);
    expect(dead.isDeadEnd()).toBe(true);
    expect(dead.isWin()).toBe(false);
    expect(dead.phase).toBe('deadEnd');

    expect(dead.undo()).toBe(true);
    expect(dead.isDeadEnd()).toBe(false);
    expect(dead.stats.usedUndo).toBe(1);
    expect(dead.move([0, 2]).ok).toBe(true);
    expect(dead.isWin()).toBe(false);
  });
});

describe('undo / reset（T4 / T5）', () => {
  it('undo 回退一格并恢复未访问；起点不可撤销', () => {
    const board = createBoard(LINE3);
    expect(board.undo()).toBe(false);
    expect(board.move([0, 1]).ok).toBe(true);
    expect(board.move([0, 2]).ok).toBe(true);
    expect(board.undo()).toBe(true);
    expect(pathOf(board)).toEqual([
      [0, 0],
      [0, 1],
    ]);
    expect(board.getCellState([0, 2])).toBe('unvisited');
    expect(board.stats.usedUndo).toBe(1);
  });

  it('T5：reset 回到初始并清零本局统计', () => {
    const board = createBoard(LINE3);
    board.move([0, 1]);
    board.undo();
    board.markHintUsed();
    board.reset();
    expect(pathOf(board)).toEqual([[0, 0]]);
    expect(board.stats).toEqual({ usedUndo: 0, usedHint: false });
    expect(board.getCellState([0, 1])).toBe('unvisited');
    expect(board.phase).toBe('idle');
  });
});

describe('星级 rateLevel（说明书 6.1 / T6 提示影响）', () => {
  it('与 Board 统计联动', () => {
    const board = createBoard(LINE3);
    expect(rateLevel(board.stats)).toBe(3);
    board.move([0, 1]);
    board.undo();
    expect(rateLevel(board.stats)).toBe(2);
    board.markHintUsed();
    expect(rateLevel(board.stats)).toBe(1);
  });
});
