/**
 * 求解器单测：附录 A 六关均返回合法哈密顿路径
 */
import { describe, expect, it } from 'vitest';
import { createBoard } from '../../src/core/board';
import { isValidHamiltonPath, solve } from '../../src/core/solve';
import { APPENDIX_A } from './fixtures/appendixA';

describe('solve', () => {
  it('空盘 / 起点不在盘上 → null', () => {
    expect(solve({ cells: [], start: [0, 0] })).toBeNull();
    expect(
      solve({
        cells: [
          [0, 0],
          [0, 1],
        ],
        start: [9, 9],
      }),
    ).toBeNull();
  });

  it('单格 → 仅含起点的解', () => {
    expect(solve({ cells: [[1, 2]], start: [1, 2] })).toEqual([[1, 2]]);
  });

  for (const level of APPENDIX_A) {
    it(`附录 A ${level.id} 返回合法解`, () => {
      const path = solve({ cells: level.cells, start: level.start });
      expect(path).not.toBeNull();
      expect(isValidHamiltonPath(level.cells, path!)).toBe(true);
      expect(path![0]).toEqual(level.start);

      // 解法可在 Board 上逐步走通并胜利
      const board = createBoard({
        cells: level.cells,
        start: level.start,
      });
      for (let i = 1; i < path!.length; i += 1) {
        const result = board.move(path![i]);
        expect(result.ok, `step ${i} ${JSON.stringify(path![i])}`).toBe(true);
      }
      expect(board.isWin()).toBe(true);

      // 已知解法同样合法（对照）
      expect(isValidHamiltonPath(level.cells, level.knownSolution)).toBe(true);
    });
  }
});
