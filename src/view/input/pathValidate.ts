/**
 * 拖拽松手后的路径校验
 */
import { posEquals } from '../../core/geometry';
import type { CellPos } from '../../core/types';

/** 当前 path 是否为 solution 的前缀（允许探索未完成的正确走法） */
export function isPathPrefixOfSolution(
  path: readonly CellPos[],
  solution: readonly CellPos[],
): boolean {
  if (path.length > solution.length) {
    return false;
  }
  for (let i = 0; i < path.length; i += 1) {
    if (!posEquals(path[i], solution[i])) {
      return false;
    }
  }
  return true;
}
