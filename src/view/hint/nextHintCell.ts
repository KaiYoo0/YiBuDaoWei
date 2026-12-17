/**
 * 根据当前路径与官方解法，计算应提示的下一格（说明书第 5 章）
 */
import { posEquals } from '../../core/geometry';
import type { CellPos } from '../../core/types';

/**
 * 取 path 与 solution 的最长公共前缀长度，返回 solution 上的下一格。
 * 已走完 / 无解法时返回 null。
 */
export function getNextHintCell(
  path: readonly CellPos[],
  solution: readonly CellPos[],
): CellPos | null {
  if (solution.length === 0) {
    return null;
  }

  let matched = 0;
  const limit = Math.min(path.length, solution.length);
  while (matched < limit && posEquals(path[matched], solution[matched])) {
    matched += 1;
  }

  if (matched >= solution.length) {
    return null;
  }

  return [solution[matched][0], solution[matched][1]];
}
