/**
 * 关卡配置校验与查询（扁平连续编号）
 */
import { describe, expect, it } from 'vitest';
import {
  LEVELS,
  assertLevelsValid,
  getLevel,
  getNextLevel,
  listLevels,
  validateLevel,
  validateLevels,
} from '../../src/config/levels';
import { isValidHamiltonPath, solve } from '../../src/core/solve';
import type { LevelConfig } from '../../src/core/types';
import { RULESET } from '../../src/config/ruleset';

describe('关卡数据（55 关）', () => {
  it('恰好 55 关且 id 连续为 1…55', () => {
    expect(LEVELS).toHaveLength(55);
    expect(LEVELS.map((l) => l.id)).toEqual(
      Array.from({ length: 55 }, (_, i) => String(i + 1)),
    );
  });

  it('全表通过 assertLevelsValid', () => {
    expect(() => assertLevelsValid(LEVELS)).not.toThrow();
  });

  it('每关 solution 合法且求解器有解', () => {
    for (const level of LEVELS) {
      expect(level.end).toBeNull();
      expect(level.hintCost).toBe(RULESET.hint.defaultCost);
      expect(isValidHamiltonPath(level.cells, level.solution)).toBe(true);
      expect(solve({ cells: level.cells, start: level.start })).not.toBeNull();
    }
  });
});

describe('查询接口', () => {
  it('listLevels / getLevel / getNextLevel 按编号顺序推进', () => {
    expect(listLevels()).toBe(LEVELS);
    expect(getLevel('1')?.id).toBe('1');
    expect(getLevel('6')?.id).toBe('6');
    expect(getNextLevel('1')?.id).toBe('2');
    expect(getNextLevel('30')?.id).toBe('31');
    expect(getNextLevel('54')?.id).toBe('55');
    expect(getNextLevel('55')).toBeUndefined();
    expect(getNextLevel('missing')).toBeUndefined();
  });
});

describe('无解关卡拦截', () => {
  it('求解器无解时 validate 报错并带上 id', () => {
    const unsolvable: LevelConfig = {
      id: '999',
      name: '无解',
      cols: 2,
      rows: 1,
      cells: [
        [0, 0],
        [0, 2],
      ],
      start: [0, 0],
      end: null,
      hintCost: 1,
      solution: [
        [0, 0],
        [0, 2],
      ],
    };

    const messages = validateLevel(unsolvable);
    expect(messages.some((m) => m.includes('无解'))).toBe(true);

    const result = validateLevels([...LEVELS, unsolvable]);
    expect(result.ok).toBe(false);
    expect(result.issues.map((i) => i.id)).toContain('999');
    expect(() => assertLevelsValid([...LEVELS, unsolvable])).toThrow(/999/);
  });
});
