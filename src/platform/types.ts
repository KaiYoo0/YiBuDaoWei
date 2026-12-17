/**
 * 平台适配器接口（说明书 5 / 6.2 / 8.2 / 8.3）
 * 玩法层只依赖本接口。
 */

/** 运行时平台标识（本期仅 H5） */
export type PlatformId = 'h5';

/** 激励广告场景；level_complete 为 P1 预留 */
export type AdScene = 'hint' | 'level_complete';

/** 激励广告回调结果 */
export type AdResult = 'completed' | 'skipped' | 'failed';

export interface ShareOptions {
  title?: string;
  imageUrl?: string;
  query?: string;
}

export interface PlatformStorage {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

export interface PlatformAudio {
  play(id: string): void;
  stop(id: string): void;
}

/**
 * 游戏侧平台适配器（存档 / 音效 / 广告占位等）。
 */
export interface PlatformAdapter {
  storage: PlatformStorage;
  /** 展示激励视频（H5 走占位弹窗） */
  showRewardedAd(scene: AdScene, cb: (result: AdResult) => void): void;
  share(options?: ShareOptions): void | Promise<boolean>;
  vibrate(pattern?: number | number[]): void;
  audio: PlatformAudio;
  /** 启动参数（URL query） */
  getLaunchQuery(): Record<string, string>;
}

/** 系统信息：屏幕与像素比，供触摸缩放适配 */
export interface SystemInfo {
  platform: PlatformId;
  windowWidth: number;
  windowHeight: number;
  pixelRatio: number;
  /** 品牌 / 系统等可选字段，缺失时为空串 */
  brand: string;
  system: string;
}

/**
 * 激励广告实例。
 * H5：不支持，load/show 静默失败并走 onError（占位流程走 presentRewardedAd）。
 */
export interface RewardedAd {
  load(): Promise<void>;
  show(): Promise<void>;
  onReward(callback: () => void): void;
  onError(callback: (err?: unknown) => void): void;
}

/**
 * 统一平台能力（H5）。
 * 不支持的能力静默降级，不抛异常。
 */
export interface UnifiedPlatform {
  readonly id: PlatformId;
  setStorage(key: string, value: string): void;
  getStorage(key: string): string | null;
  removeStorage(key: string): void;
  vibrateShort(): void;
  createRewardedAd(adId: string): RewardedAd;
  shareGame(options?: ShareOptions): void;
  onHide(cb: () => void): void;
  onShow(cb: () => void): void;
  getSystemInfo(): SystemInfo;
  /**
   * 触摸坐标归一化。
   * 输入为事件原始 client 坐标，输出为逻辑 CSS 像素。
   */
  normalizeTouch(clientX: number, clientY: number): { x: number; y: number };
}
