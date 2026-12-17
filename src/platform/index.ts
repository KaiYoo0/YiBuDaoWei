/**
 * 平台适配器层出口
 * 玩法 / 视图只从此处取适配器。
 */
export type {
  AdScene,
  AdResult,
  ShareOptions,
  PlatformStorage,
  PlatformAudio,
  PlatformAdapter,
  PlatformId,
  SystemInfo,
  RewardedAd,
  UnifiedPlatform,
} from './types';

export {
  detectPlatform,
  createUnifiedPlatform,
  getPlatformRuntime,
  resetPlatformRuntimeForTest,
  createGameAdapter,
  createDetectedPlatform,
} from './adapter';

export { createStubPlatform, createWebStorage } from './stub';
export { createStubAudio } from './audio';
export { registerAdUiPresenter, presentRewardedAd } from './adUi';
export type { AdUiPresenter } from './adUi';
export {
  SaveStore,
  initSaveStore,
  getSaveStore,
  resetSaveStoreForTest,
  createDefaultSave,
  parseSavePayload,
  SAVE_STORAGE_KEY,
} from './save/SaveStore';
export { setSettingsProvider, getSettings } from './settingsBridge';
export { createNoopCloudSave } from './cloud';
export type { CloudSaveAdapter } from './cloud';
export { createNoopAuth } from './auth';
export type { AuthAdapter, AuthSession } from './auth';

import { createDetectedPlatform } from './adapter';
import type { PlatformAdapter } from './types';

let current: PlatformAdapter | null = null;

/** 注入或替换平台实现（测试切换） */
export function setPlatform(adapter: PlatformAdapter): void {
  current = adapter;
}

/** 获取当前平台适配器；未注入时使用 H5 适配器 */
export function getPlatform(): PlatformAdapter {
  if (!current) {
    current = createDetectedPlatform();
  }
  return current;
}
