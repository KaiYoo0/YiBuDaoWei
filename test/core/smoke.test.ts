/**
 * core 层冒烟：确保规则集与星级可独立于引擎运行。
 * 棋盘算法单测见 Prompt 1。
 */
import { describe, expect, it } from 'vitest';
import { RULESET } from '../../src/config/ruleset';
import { rateLevel } from '../../src/core/rating';

describe('ruleset', () => {
  it('暴露稳定的 ruleset_id 与提示边界', () => {
    expect(RULESET.ruleset_id).toBeTruthy();
    expect(RULESET.hint.initialStock).toBe(3);
    expect(RULESET.hint.maxStock).toBe(99);
  });
});

describe('rateLevel', () => {
  it('按说明书 6.1 映射星级', () => {
    expect(rateLevel({ usedUndo: 0, usedHint: false })).toBe(3);
    expect(rateLevel({ usedUndo: 2, usedHint: false })).toBe(2);
    expect(rateLevel({ usedUndo: 0, usedHint: true })).toBe(1);
  });
});
