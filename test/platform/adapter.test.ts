/**
 * H5 平台识别与统一能力
 */
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import {
  createGameAdapter,
  createUnifiedPlatform,
  detectPlatform,
  resetPlatformRuntimeForTest,
} from '../../src/platform/adapter';

describe('detectPlatform', () => {
  beforeEach(() => {
    resetPlatformRuntimeForTest();
  });

  afterEach(() => {
    resetPlatformRuntimeForTest();
  });

  it('固定为 H5', () => {
    expect(detectPlatform()).toBe('h5');
  });
});

describe('UnifiedPlatform H5', () => {
  it('存储读写与广告不支持不抛错', async () => {
    const p = createUnifiedPlatform('h5');
    p.setStorage('k', 'v');
    expect(p.getStorage('k')).toBe('v');
    p.removeStorage('k');
    expect(p.getStorage('k')).toBeNull();

    const ad = p.createRewardedAd('x');
    let failed = false;
    ad.onError(() => {
      failed = true;
    });
    await ad.show();
    expect(failed).toBe(true);

    expect(() => p.vibrateShort()).not.toThrow();
    expect(() => p.shareGame()).not.toThrow();
    const info = p.getSystemInfo();
    expect(info.platform).toBe('h5');
    expect(info.windowWidth).toBeGreaterThan(0);
  });
});

describe('createGameAdapter', () => {
  it('桥接 storage 签名供 SaveStore 使用', () => {
    const adapter = createGameAdapter(createUnifiedPlatform('h5'));
    adapter.storage.set('a', '1');
    expect(adapter.storage.get('a')).toBe('1');
    adapter.storage.remove('a');
    expect(adapter.storage.get('a')).toBeNull();
  });
});
