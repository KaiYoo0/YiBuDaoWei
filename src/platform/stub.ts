/**
 * 浏览器 / 开发占位适配器（说明书 8.2）
 * 测试与简单场景可用；正式 H5 入口优先 createDetectedPlatform()。
 */
import { presentRewardedAd } from './adUi';
import { getSettings } from './settingsBridge';
import type {
  AdResult,
  AdScene,
  PlatformAdapter,
  PlatformAudio,
  PlatformStorage,
  ShareOptions,
} from './types';

const memoryStore = new Map<string, string>();

export function createWebStorage(): PlatformStorage {
  return {
    get(key) {
      try {
        if (typeof localStorage !== 'undefined') {
          return localStorage.getItem(key);
        }
      } catch {
        // 隐私模式等：回退内存
      }
      return memoryStore.get(key) ?? null;
    },
    set(key, value) {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(key, value);
          return;
        }
      } catch {
        // ignore
      }
      memoryStore.set(key, value);
    },
    remove(key) {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem(key);
        }
      } catch {
        // ignore
      }
      memoryStore.delete(key);
    },
  };
}

/** 复用 AudioContext，降低连续入格时的起音延迟 */
let sharedAudioCtx: AudioContext | null = null;

function getSharedAudioCtx(): AudioContext | null {
  try {
    const AC =
      typeof window !== 'undefined'
        ? window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext
        : undefined;
    if (!AC) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AC();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/** 轻量 WebAudio 提示音；无资源文件，关音效则完全静默 */
function playSoftBeep(kind: string): void {
  try {
    const ctx = getSharedAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const map: Record<string, number> = {
      click: 780,
      cell: 660,
      hint: 920,
      undo: 440,
      reset: 380,
      invalid: 240,
      /** 通关亮星：一星 / 二星 / 三星递升高音 */
      star1: 660,
      star2: 880,
      star3: 1175,
      star: 880,
    };
    const freq = map[kind] ?? 540;
    osc.frequency.value = freq;
    const isStar = kind.startsWith('star');
    osc.type =
      kind === 'invalid' ? 'square' : isStar || kind === 'click' ? 'sine' : 'triangle';
    const peak =
      kind === 'invalid'
        ? 0.72
        : kind === 'click'
          ? 0.28
          : kind === 'cell'
            ? 0.58
            : isStar
              ? 0.55
              : 0.5;
    const dur =
      kind === 'click' ? 0.05 : kind === 'cell' ? 0.09 : isStar ? 0.22 : 0.14;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const t = ctx.currentTime;
    if (isStar) {
      // 短促上扬，像叮一声亮星
      osc.frequency.setValueAtTime(freq * 0.85, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.06);
    }
    gain.gain.setValueAtTime(peak, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // 自动播放策略 / 不支持：静默
  }
}

function createStubAudio(): PlatformAudio {
  return {
    play(id) {
      if (!getSettings().sfx) return;
      playSoftBeep(String(id));
    },
    stop(id) {
      void id;
    },
  };
}

/**
 * 创建 Web 占位平台适配器。
 * 激励广告：走 adUi 占位弹窗。
 */
export function createStubPlatform(): PlatformAdapter {
  return {
    storage: createWebStorage(),
    showRewardedAd(scene: AdScene, cb: (result: AdResult) => void) {
      presentRewardedAd(scene, cb);
    },
    share(options?: ShareOptions) {
      void options;
      // Web 无系统分享：静默失败
      return Promise.resolve(false);
    },
    vibrate(pattern?: number | number[]) {
      if (!getSettings().vibrate) return;
      try {
        if (
          typeof navigator !== 'undefined' &&
          typeof navigator.vibrate === 'function'
        ) {
          navigator.vibrate(pattern ?? 20);
        }
      } catch {
        // 不支持则静默
      }
    },
    audio: createStubAudio(),
    getLaunchQuery() {
      if (typeof location === 'undefined') {
        return {};
      }
      const params = new URLSearchParams(location.search);
      const query: Record<string, string> = {};
      params.forEach((value, key) => {
        query[key] = value;
      });
      return query;
    },
  };
}
