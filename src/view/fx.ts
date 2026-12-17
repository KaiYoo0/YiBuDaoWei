/**
 * 动效 / 低性能降级（说明书 7.3 / 7.4 · Prompt 10）
 * effects 关或系统「减少动态效果」→ 纯色切换，操作仍可用。
 */
import { getSettings } from '../platform/settingsBridge';

/**
 * @param override 显式指定时优先；否则读 settings.effects + prefers-reduced-motion
 */
export function resolveReducedMotion(override?: boolean): boolean {
  if (typeof override === 'boolean') {
    return override;
  }
  try {
    if (getSettings().effects === false) {
      return true;
    }
  } catch {
    // settings 未接线时忽略
  }
  if (
    typeof matchMedia === 'function' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return true;
  }
  return false;
}

/** 是否允许格子投影 / 路径光晕等装饰特效 */
export function allowDecorFx(reducedMotion: boolean): boolean {
  return !reducedMotion;
}
