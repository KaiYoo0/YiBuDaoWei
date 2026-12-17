/**
 * 激励广告 UI 桥（说明书第 5 章）
 * 玩法层只调 PlatformAdapter.showRewardedAd；具体弹窗由 view 注册。
 * 玩法层只通过 PlatformAdapter.showRewardedAd 调用。
 */
import type { AdResult, AdScene } from './types';
import { AD_CONFIG } from '../config/ads';

export type AdUiPresenter = (
  scene: AdScene,
  unitId: string,
  cb: (result: AdResult) => void,
) => void;

let presenter: AdUiPresenter | null = null;

/** view 层挂载广告占位弹窗时注册；卸载时传 null */
export function registerAdUiPresenter(next: AdUiPresenter | null): void {
  presenter = next;
}

/** stub / 真机适配器内部调用 */
export function presentRewardedAd(
  scene: AdScene,
  cb: (result: AdResult) => void,
): void {
  const unitId = AD_CONFIG.rewardedUnitIds.web;
  if (!presenter) {
    // 无 UI 时不发奖，避免误发
    cb('failed');
    return;
  }
  presenter(scene, unitId, cb);
}
