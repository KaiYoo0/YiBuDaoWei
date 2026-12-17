import { describe, expect, it } from 'vitest';
import { createBoard } from '../../src/core/board';
import { isPathPrefixOfSolution } from '../../src/view/input/pathValidate';

describe('isPathPrefixOfSolution', () => {
  const solution = [
    [0, 0],
    [0, 1],
    [0, 2],
  ] as const;

  it('正确前缀通过', () => {
    expect(isPathPrefixOfSolution([[0, 0]], solution)).toBe(true);
    expect(
      isPathPrefixOfSolution(
        [
          [0, 0],
          [0, 1],
        ],
        solution,
      ),
    ).toBe(true);
  });

  it('偏离解法失败', () => {
    expect(
      isPathPrefixOfSolution(
        [
          [0, 0],
          [1, 0],
        ],
        solution,
      ),
    ).toBe(false);
  });
});

describe('revertToLength', () => {
  it('清空本笔不增加 usedUndo', () => {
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
    board.revertToLength(1);
    expect(board.snapshot.path).toEqual([[0, 0]]);
    expect(board.stats.usedUndo).toBe(0);
  });
});
