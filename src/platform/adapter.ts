/**
 * 平台适配器入口（H5）。
 * 游戏业务请从此模块（或 `@platform` 再导出）取平台能力。
 */
import { presentRewardedAd } from './adUi';
import { createH5Platform } from './impl-h5';
import { getSettings } from './settingsBridge';
import { createStubAudio } from './audio';
import type {
  AdResult,
  AdScene,
  PlatformAdapter,
  PlatformId,
  PlatformStorage,
  ShareOptions,
  UnifiedPlatform,
} from './types';

export function detectPlatform(): PlatformId {
  return 'h5';
}

export function createUnifiedPlatform(_id: PlatformId = 'h5'): UnifiedPlatform {
  void _id;
  return createH5Platform();
}

let runtimeSingleton: UnifiedPlatform | null = null;
let loggedPlatform = false;

/** 获取统一平台能力（单例） */
export function getPlatformRuntime(): UnifiedPlatform {
  if (!runtimeSingleton) {
    runtimeSingleton = createH5Platform();
    if (!loggedPlatform) {
      loggedPlatform = true;
      console.log(`[platform] 当前运行平台: ${runtimeSingleton.id}`);
    }
  }
  return runtimeSingleton;
}

/** 测试：重置统一平台单例 */
export function resetPlatformRuntimeForTest(): void {
  runtimeSingleton = null;
  loggedPlatform = false;
}

function storageFromRuntime(runtime: UnifiedPlatform): PlatformStorage {
  return {
    get: (key) => runtime.getStorage(key),
    set: (key, value) => runtime.setStorage(key, value),
    remove: (key) => runtime.removeStorage(key),
  };
}

function showRewardedViaRuntime(
  _runtime: UnifiedPlatform,
  scene: AdScene,
  cb: (result: AdResult) => void,
): void {
  void _runtime;
  presentRewardedAd(scene, cb);
}

function readLaunchQuery(): Record<string, string> {
  if (typeof location === 'undefined') return {};
  const params = new URLSearchParams(location.search);
  const query: Record<string, string> = {};
  params.forEach((value, key) => {
    query[key] = value;
  });
  return query;
}

/**
 * 将统一平台能力桥接为游戏侧 PlatformAdapter（存档 / 震动 / 广告 / 音效）。
 */
export function createGameAdapter(
  runtime: UnifiedPlatform = getPlatformRuntime(),
): PlatformAdapter {
  return {
    storage: storageFromRuntime(runtime),
    showRewardedAd(scene, cb) {
      showRewardedViaRuntime(runtime, scene, cb);
    },
    share(options?: ShareOptions) {
      runtime.shareGame(options);
      return Promise.resolve(false);
    },
    vibrate(_pattern?: number | number[]) {
      void _pattern;
      if (!getSettings().vibrate) return;
      runtime.vibrateShort();
    },
    audio: createStubAudio(),
    getLaunchQuery() {
      return readLaunchQuery();
    },
  };
}

/** 创建游戏侧适配器（H5） */
export function createDetectedPlatform(): PlatformAdapter {
  return createGameAdapter(getPlatformRuntime());
}

export type { UnifiedPlatform, PlatformId };
