/**
 * 坐标与邻接工具（说明书第 3 章）
 * 邻接关系用集合/哈希表查表，避免主路径 O(n) 扫描。
 */
import type { CellPos } from './types';

/** 四方向：上、下、左、右（说明书：仅正交） */
export const ORTHOGONAL_DELTAS: readonly CellPos[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

/** 坐标键，供 Set / Map 使用 */
export function cellKey(pos: CellPos): string {
  return `${pos[0]},${pos[1]}`;
}

export function posEquals(a: CellPos, b: CellPos): boolean {
  return a[0] === b[0] && a[1] === b[1];
}

/** 解析键回坐标 */
export function parseCellKey(key: string): CellPos {
  const [row, col] = key.split(',').map(Number);
  return [row, col];
}

/**
 * 构建「坐标 → 正交相邻有效格」查表。
 * 仅包含 cells 内的格子；空位不入表。
 */
export function buildNeighborMap(
  cells: readonly CellPos[],
): Map<string, readonly CellPos[]> {
  const cellSet = new Set(cells.map(cellKey));
  const map = new Map<string, readonly CellPos[]>();

  for (const [row, col] of cells) {
    const key = cellKey([row, col]);
    const neighbors: CellPos[] = [];
    for (const [dr, dc] of ORTHOGONAL_DELTAS) {
      const next: CellPos = [row + dr, col + dc];
      if (cellSet.has(cellKey(next))) {
        neighbors.push(next);
      }
    }
    map.set(key, neighbors);
  }

  return map;
}

export function buildCellSet(cells: readonly CellPos[]): Set<string> {
  return new Set(cells.map(cellKey));
}
