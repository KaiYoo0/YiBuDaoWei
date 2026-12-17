/**
 * T7 广告占位发奖规则：仅 completed 发放；skipped / failed 不发。
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { RULESET } from '../../src/config/ruleset';
import type { AdResult } from '../../src/platform/types';
import {
  initSaveStore,
  resetSaveStoreForTest,
} from '../../src/platform/save/SaveStore';
import { HintStock } from '../../src/view/hint/HintStock';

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

/** 与 MatchPage 广告回调一致的发奖逻辑（抽测，避免误发） */
function applyAdResult(stock: HintStock, result: AdResult): void {
  if (result === 'completed') {
    stock.grant(1);
  }
}

describe('T7 广告占位发奖', () => {
  beforeEach(() => {
    resetSaveStoreForTest();
  });

  it('completed 发放 1 次；skipped/failed 不发放', () => {
    const save = initSaveStore(memoryStorage());
    const stock = new HintStock(save);
    stock.set(0);

    applyAdResult(stock, 'skipped');
    expect(stock.value).toBe(0);

    applyAdResult(stock, 'failed');
    expect(stock.value).toBe(0);

    applyAdResult(stock, 'completed');
    expect(stock.value).toBe(1);
  });

  it('发放受 hint 上限约束', () => {
    const save = initSaveStore(memoryStorage());
    const stock = new HintStock(save);
    stock.set(RULESET.hint.maxStock);
    applyAdResult(stock, 'completed');
    expect(stock.value).toBe(RULESET.hint.maxStock);
  });
});
