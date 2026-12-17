/**
 * T1–T10 用例 ↔ 自动化覆盖映射（说明书第 9 章）
 * 本文件保证每条验收 ID 至少挂一条可执行断言；详细走查见 docs/acceptance-checklist.md
 */
import { describe, expect, it } from 'vitest';
import { LEVELS, assertLevelsValid } from '../../src/config/levels';
import { createBoard } from '../../src/core/board';
import { rateLevel } from '../../src/core/rating';
import { solve, isValidHamiltonPath } from '../../src/core/solve';
import { orthogonalSteps } from '../../src/view/input/pathExtend';

const COVERAGE = {
  T1: 'test/core/board.test.ts + 本文件通关',
  T2: 'test/core/board.test.ts 斜向',
  T3: 'test/core/board.test.ts 重复进入',
  T4: 'test/core/board.test.ts 死路撤销',
  T5: 'test/core/board.test.ts reset',
  T6: 'test/view/hint.test.ts',
  T7: 'test/view/adReward.test.ts',
  T8: 'test/platform/save.test.ts',
  T9: 'test/view/pointerExtreme.test.ts',
  T10: 'test/config/levels.test.ts + test/core/solve.test.ts',
} as const;

describe('验收映射 T1–T10', () => {
  it('映射表完整', () => {
    expect(Object.keys(COVERAGE)).toEqual([
      'T1',
      'T2',
      'T3',
      'T4',
      'T5',
      'T6',
      'T7',
      'T8',
      'T9',
      'T10',
    ]);
  });

  it('T1 核心：直线关可通关', () => {
    const board = createBoard({
      cells: LEVELS[0].cells,
      start: LEVELS[0].start,
    });
    for (let i = 1; i < LEVELS[0].solution.length; i += 1) {
      expect(board.move(LEVELS[0].solution[i]).ok).toBe(true);
    }
    expect(board.isWin()).toBe(true);
    expect(rateLevel(board.stats)).toBe(3);
  });

  it('T2/T3 核心：斜向与重复非法且不改状态', () => {
    const board = createBoard({
      cells: [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ],
      start: [0, 0],
    });
    const before = [...board.snapshot.path];
    expect(board.move([1, 1])).toEqual({
      ok: false,
      reason: 'invalid-direction',
    });
    expect(board.snapshot.path).toEqual(before);
    expect(board.move([0, 1]).ok).toBe(true);
    expect(board.move([0, 0])).toEqual({ ok: false, reason: 'visited' });
  });

  it('T9 快速跨格：orthogonalSteps 逐步可走', () => {
    const steps = orthogonalSteps([0, 0], [0, 2]);
    expect(steps).toEqual([
      [0, 1],
      [0, 2],
    ]);
  });

  it('T10 附录 A 全关有解且 solution 合法', () => {
    expect(() => assertLevelsValid(LEVELS)).not.toThrow();
    for (const level of LEVELS) {
      const path = solve({ cells: level.cells, start: level.start });
      expect(path).not.toBeNull();
      expect(isValidHamiltonPath(level.cells, level.solution)).toBe(true);
    }
  });
});
