/**
 * 提示系统单测（说明书第 5 章 · T6 / T7）
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { RULESET } from '../../src/config/ruleset';
import { createBoard } from '../../src/core/board';
import { rateLevel } from '../../src/core/rating';
import {
  initSaveStore,
  resetSaveStoreForTest,
} from '../../src/platform/save/SaveStore';
import { HintStock } from '../../src/view/hint/HintStock';
import { getNextHintCell } from '../../src/view/hint/nextHintCell';

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    get: (k: string) => map.get(k) ?? null,
    set: (k: string, v: string) => {
      map.set(k, v);
    },
    remove: (k: string) => {
      map.delete(k);
    },
  };
}

describe('getNextHintCell', () => {
  const solution = [
    [0, 0],
    [0, 1],
    [0, 2],
  ] as const;

  it('起点局面提示第一段下一格', () => {
    expect(getNextHintCell([[0, 0]], solution)).toEqual([0, 1]);
  });

  it('走对后提示再下一格', () => {
    expect(
      getNextHintCell(
        [
          [0, 0],
          [0, 1],
        ],
        solution,
      ),
    ).toEqual([0, 2]);
  });

  it('走完返回 null', () => {
    expect(getNextHintCell([...solution], solution)).toBeNull();
  });

  it('走错后仍指向应走的正确下一格（需撤销对齐）', () => {
    expect(
      getNextHintCell(
        [
          [0, 0],
          [1, 0],
        ],
        [
          [0, 0],
          [0, 1],
          [1, 1],
        ],
      ),
    ).toEqual([0, 1]);
  });
});

describe('HintStock', () => {
  beforeEach(() => {
    resetSaveStoreForTest();
  });

  it('初始为 RULESET.hint.initialStock，消耗与上限正确', () => {
    const save = initSaveStore(memoryStorage());
    const stock = new HintStock(save);
    expect(stock.value).toBe(RULESET.hint.initialStock);
    expect(stock.consume(1)).toBe(true);
    expect(stock.value).toBe(RULESET.hint.initialStock - 1);
  });

  it('库存不足不扣减；grant 钳制上限', () => {
    const save = initSaveStore(memoryStorage());
    const stock = new HintStock(save);
    stock.set(0);
    expect(stock.canAfford(1)).toBe(false);
    expect(stock.consume(1)).toBe(false);
    expect(stock.value).toBe(0);

    stock.grant(1);
    expect(stock.value).toBe(1);
    stock.grant(999);
    expect(stock.value).toBe(RULESET.hint.maxStock);
  });
});

describe('提示影响星级', () => {
  it('用过提示最高 1 星', () => {
    const board = createBoard({
      cells: [
        [0, 0],
        [0, 1],
      ],
      start: [0, 0],
    });
    board.markHintUsed();
    board.move([0, 1]);
    expect(rateLevel(board.stats)).toBe(1);
  });
});
