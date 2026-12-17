/**
 * 拖拽跨格延伸辅助（说明书 3.2）
 * 快速划过时按正交逐步校验；斜向不插值。
 */
import { posEquals } from '../../core/geometry';
import type { CellPos } from '../../core/types';

/**
 * 若 from→to 同行或同列，返回从 from 下一步起直到 to 的逐步坐标（含 to）。
 * 斜向或不在直线上返回 null。
 */
export function orthogonalSteps(
  from: CellPos,
  to: CellPos,
): CellPos[] | null {
  if (posEquals(from, to)) {
    return [];
  }

  if (from[0] === to[0]) {
    const row = from[0];
    const step = to[1] > from[1] ? 1 : -1;
    const out: CellPos[] = [];
    for (let col = from[1] + step; ; col += step) {
      out.push([row, col]);
      if (col === to[1]) break;
    }
    return out;
  }

  if (from[1] === to[1]) {
    const col = from[1];
    const step = to[0] > from[0] ? 1 : -1;
    const out: CellPos[] = [];
    for (let row = from[0] + step; ; row += step) {
      out.push([row, col]);
      if (row === to[0]) break;
    }
    return out;
  }

  return null;
}
