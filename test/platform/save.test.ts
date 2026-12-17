/**
 * 存档 T8：恢复、损坏回退、迁移
 */
import { describe, expect, it, beforeEach } from 'vitest';
import {
  SAVE_STORAGE_KEY,
  createDefaultSave,
  initSaveStore,
  parseSavePayload,
  resetSaveStoreForTest,
} from '../../src/platform/save/SaveStore';
import { createProgressStore } from '../../src/view/progress/ProgressStore';
import { HintStock } from '../../src/view/hint/HintStock';
import { RULESET } from '../../src/config/ruleset';

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get: (k: string) => map.get(k) ?? null,
    set: (k: string, v: string) => {
      map.set(k, v);
    },
    remove: (k: string) => {
      map.delete(k);
    },
    _map: map,
  };
}

describe('parseSavePayload', () => {
  it('损坏存档重置进度并尽量保留 settings', () => {
    const raw = '{"settings":{"sfx":false,"vibrate":true},"levelStars":';
    const { data, corrupted } = parseSavePayload(raw);
    expect(corrupted).toBe(true);
    expect(data.settings.sfx).toBe(false);
    expect(data.settings.vibrate).toBe(true);
    expect(data.levelStars).toEqual({});
    expect(data.hintStock).toBe(RULESET.hint.initialStock);
  });

  it('合法存档完整读出', () => {
    const base = createDefaultSave();
    base.levelStars['1'] = 3;
    base.hintStock = 5;
    base.currentLevelId = '2';
    const { data, corrupted } = parseSavePayload(JSON.stringify(base));
    expect(corrupted).toBe(false);
    expect(data.levelStars['1']).toBe(3);
    expect(data.hintStock).toBe(5);
    expect(data.currentLevelId).toBe('2');
  });

  it('旧版 ch*-** id 迁到扁平编号', () => {
    const raw = JSON.stringify({
      version: 1,
      currentLevelId: 'ch1-02',
      levelStars: { 'ch1-01': 3, 'ch1-02': 2 },
      hintStock: 3,
      settings: { sfx: true, vibrate: true, effects: true },
      guidesDone: { 'ch1-01': true },
      privacyAccepted: false,
    });
    const { data } = parseSavePayload(raw);
    expect(data.currentLevelId).toBe('2');
    expect(data.levelStars['1']).toBe(3);
    expect(data.levelStars['2']).toBe(2);
    expect(data.levelStars['ch1-01']).toBeUndefined();
    expect(data.guidesDone['1']).toBe(true);
  });

  it('旧存档缺 effects 时默认开启', () => {
    const raw = JSON.stringify({
      version: 1,
      currentLevelId: '1',
      levelStars: {},
      hintStock: 3,
      settings: { sfx: true, vibrate: false },
      guidesDone: {},
      privacyAccepted: false,
    });
    const { data } = parseSavePayload(raw);
    expect(data.settings.effects).toBe(true);
    expect(data.settings.vibrate).toBe(false);
  });
});

describe('SaveStore T8 恢复', () => {
  beforeEach(() => {
    resetSaveStoreForTest();
  });

  it('过关与提示消耗后重载一致', () => {
    const storage = memoryStorage();
    const save = initSaveStore(storage);
    const progress = createProgressStore(save);
    const hints = new HintStock(save);

    progress.setStars('1', 3);
    hints.consume(1);
    save.setCurrentLevelId('1');

    resetSaveStoreForTest();
    const again = initSaveStore(storage);
    expect(again.getStars('1')).toBe(3);
    expect(again.hintStock).toBe(RULESET.hint.initialStock - 1);
    expect(again.data.currentLevelId).toBe('1');
    expect(storage.get(SAVE_STORAGE_KEY)).toBeTruthy();
  });

  it('从旧版分散键迁移并改写为扁平 id', () => {
    const storage = memoryStorage({
      'yibilian:progress': JSON.stringify({
        levelStars: { 'ch1-01': 2 },
        guidesDone: { 'ch1-01': true },
      }),
      'yibilian:hintStock': '7',
    });
    const save = initSaveStore(storage);
    expect(save.getStars('1')).toBe(2);
    expect(save.hintStock).toBe(7);
    expect(save.isGuideDone('1')).toBe(true);
  });
});
