/**
 * 触摸坐标统一封装：处理小游戏画布偏移 / 像素比。
 * 玩法层如需归一化坐标，从此处或 adapter 取，勿直接读 wx/tt 触点字段。
 */
import { getPlatformRuntime } from './adapter';

export type TouchPoint = { x: number; y: number };

/** 将原始 client 坐标转为逻辑 CSS 像素 */
export function normalizeTouchPoint(
  clientX: number,
  clientY: number,
): TouchPoint {
  return getPlatformRuntime().normalizeTouch(clientX, clientY);
}

/**
 * 从类 Touch / Pointer 事件提取并归一化坐标。
 * 不支持的字段静默回退为 0。
 */
export function touchPointFromEvent(event: {
  clientX?: number;
  clientY?: number;
  x?: number;
  y?: number;
}): TouchPoint {
  const x = event.clientX ?? event.x ?? 0;
  const y = event.clientY ?? event.y ?? 0;
  return normalizeTouchPoint(x, y);
}
