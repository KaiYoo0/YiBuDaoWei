/**
 * 设置桥：适配器读取音效/震动开关，避免玩法层直接碰 storage。
 */
import type { SaveData } from '../core/types';

type Settings = SaveData['settings'];

let provider: (() => Settings) | null = null;

export function setSettingsProvider(fn: (() => Settings) | null): void {
  provider = fn;
}

export function getSettings(): Settings {
  return provider?.() ?? { sfx: true, vibrate: true, effects: true };
}
