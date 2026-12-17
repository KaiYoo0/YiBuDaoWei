/**
 * 浏览器 H5 平台实现（兜底）。
 * 不直接被玩法引用；经 adapter 注入。
 */
import type {
  RewardedAd,
  ShareOptions,
  SystemInfo,
  UnifiedPlatform,
} from './types';

const memoryStore = new Map<string, string>();

function safeLocalStorage(): Storage | null {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    // 隐私模式等
  }
  return null;
}

function createUnsupportedAd(): RewardedAd {
  const errorListeners: Array<(err?: unknown) => void> = [];
  const fail = (err?: unknown) => {
    for (const cb of errorListeners) {
      try {
        cb(err ?? new Error('[platform/h5] rewarded ad unsupported'));
      } catch {
        // ignore
      }
    }
  };
  return {
    async load() {
      fail();
    },
    async show() {
      fail();
    },
    onReward(_callback) {
      void _callback;
    },
    onError(callback) {
      errorListeners.push(callback);
    },
  };
}

const adCache = new Map<string, RewardedAd>();

export function createH5Platform(): UnifiedPlatform {
  return {
    id: 'h5',

    setStorage(key, value) {
      const ls = safeLocalStorage();
      if (ls) {
        try {
          ls.setItem(key, value);
          return;
        } catch {
          // fall through
        }
      }
      memoryStore.set(key, value);
    },

    getStorage(key) {
      const ls = safeLocalStorage();
      if (ls) {
        try {
          return ls.getItem(key);
        } catch {
          // fall through
        }
      }
      return memoryStore.get(key) ?? null;
    },

    removeStorage(key) {
      const ls = safeLocalStorage();
      if (ls) {
        try {
          ls.removeItem(key);
        } catch {
          // ignore
        }
      }
      memoryStore.delete(key);
    },

    vibrateShort() {
      try {
        if (
          typeof navigator !== 'undefined' &&
          typeof navigator.vibrate === 'function'
        ) {
          navigator.vibrate(15);
        }
      } catch {
        // 不支持则静默
      }
    },

    createRewardedAd(adId) {
      const cached = adCache.get(adId);
      if (cached) return cached;
      const ad = createUnsupportedAd();
      adCache.set(adId, ad);
      return ad;
    },

    shareGame(_options?: ShareOptions) {
      void _options;
      // H5 无系统分享：空实现
    },

    onHide(cb) {
      if (typeof document === 'undefined') return;
      const onVis = () => {
        if (document.visibilityState === 'hidden') cb();
      };
      document.addEventListener('visibilitychange', onVis);
      if (typeof window !== 'undefined') {
        window.addEventListener('pagehide', cb);
      }
    },

    onShow(cb) {
      if (typeof document === 'undefined') return;
      const onVis = () => {
        if (document.visibilityState === 'visible') cb();
      };
      document.addEventListener('visibilitychange', onVis);
      if (typeof window !== 'undefined') {
        window.addEventListener('pageshow', cb);
      }
    },

    getSystemInfo(): SystemInfo {
      const w =
        typeof window !== 'undefined'
          ? window.innerWidth || document.documentElement?.clientWidth || 375
          : 375;
      const h =
        typeof window !== 'undefined'
          ? window.innerHeight || document.documentElement?.clientHeight || 667
          : 667;
      const dpr =
        typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
      return {
        platform: 'h5',
        windowWidth: w,
        windowHeight: h,
        pixelRatio: dpr,
        brand: '',
        system:
          typeof navigator !== 'undefined' ? navigator.userAgent || '' : '',
      };
    },

    normalizeTouch(clientX, clientY) {
      return { x: clientX, y: clientY };
    },
  };
}
