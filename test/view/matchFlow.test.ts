/**
 * 对局流程关键规则：星级与撤销/重置统计一致
 */
import { describe, expect, it } from 'vitest';
import { createBoard } from '../../src/core/board';
import { rateLevel } from '../../src/core/rating';
import { getNextLevel } from '../../src/config/levels';

describe('对局结算星级（说明书 6.1）', () => {
  it('无撤销无提示 3 星；撤销后 2 星；提示后 1 星', () => {
    const board = createBoard({
      cells: [
        [0, 0],
        [0, 1],
        [0, 2],
      ],
      start: [0, 0],
    });
    board.move([0, 1]);
    board.move([0, 2]);
    expect(board.isWin()).toBe(true);
    expect(rateLevel(board.stats)).toBe(3);

    board.reset();
    board.move([0, 1]);
    board.undo();
    board.move([0, 1]);
    board.move([0, 2]);
    expect(rateLevel(board.stats)).toBe(2);

    board.reset();
    board.markHintUsed();
    board.move([0, 1]);
    board.move([0, 2]);
    expect(rateLevel(board.stats)).toBe(1);
  });

  it('重置清零统计，可刷新星级', () => {
    const board = createBoard({
      cells: [
        [0, 0],
        [0, 1],
      ],
      start: [0, 0],
    });
    board.move([0, 1]);
    board.undo();
    board.markHintUsed();
    board.reset();
    expect(board.stats).toEqual({ usedUndo: 0, usedHint: false });
    board.move([0, 1]);
    expect(rateLevel(board.stats)).toBe(3);
  });

  it('getNextLevel 顺序推进，末关无下一关', () => {
    expect(getNextLevel('1')?.id).toBe('2');
    expect(getNextLevel('55')).toBeUndefined();
  });
});
