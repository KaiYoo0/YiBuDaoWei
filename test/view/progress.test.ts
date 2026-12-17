/**
 * 进度与解锁
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { LEVELS } from '../../src/config/levels';
import {
  initSaveStore,
  resetSaveStoreForTest,
} from '../../src/platform/save/SaveStore';
import {
  createProgressStore,
  TUTORIAL_LEVEL_COUNT,
} from '../../src/view/progress/ProgressStore';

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

describe('ProgressStore', () => {
  beforeEach(() => {
    resetSaveStoreForTest();
    initSaveStore(memoryStorage());
  });

  it('首关默认解锁；通关后解锁下一关', () => {
    const store = createProgressStore();
    expect(store.isUnlocked(LEVELS[0].id)).toBe(true);
    expect(store.isUnlocked(LEVELS[1].id)).toBe(false);
    store.setStars(LEVELS[0].id, 1);
    expect(store.isUnlocked(LEVELS[1].id)).toBe(true);
    expect(store.isUnlocked(LEVELS[2].id)).toBe(false);
  });

  it('星级只升不降', () => {
    const store = createProgressStore();
    store.setStars('1', 2);
    store.setStars('1', 1);
    expect(store.getStars('1')).toBe(2);
    store.setStars('1', 3);
    expect(store.getStars('1')).toBe(3);
  });

  it('前 N 关为新手关', () => {
    const store = createProgressStore();
    for (let i = 0; i < TUTORIAL_LEVEL_COUNT; i += 1) {
      expect(store.isTutorialLevel(LEVELS[i].id)).toBe(true);
    }
    expect(store.isTutorialLevel(LEVELS[TUTORIAL_LEVEL_COUNT].id)).toBe(false);
  });

  it('引导文案只出现一次', () => {
    const store = createProgressStore();
    expect(store.guideText('1')).toBeTruthy();
    store.markGuideDone('1');
    expect(store.guideText('1')).toBeNull();
  });
});
