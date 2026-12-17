/**
 * 哈密顿路径求解器（说明书第 3 章 / 附录 A）
 * 回溯 + Warnsdorff 启发式（优先度数更小的未访问邻格）。
 */
import { buildCellSet, buildNeighborMap, cellKey } from './geometry';
import type { BoardSnapshot, CellPos } from './types';

/**
 * 判断是否存在从起点出发、覆盖全部有效格的哈密顿路径。
 * @returns 一条合法解法序列（含起点），或 null（无解）
 */
export function solve(
  board: Pick<BoardSnapshot, 'cells' | 'start'>,
): CellPos[] | null {
  const { cells, start } = board;
  if (cells.length === 0) {
    return null;
  }

  const cellSet = buildCellSet(cells);
  if (!cellSet.has(cellKey(start))) {
    return null;
  }

  if (cells.length === 1) {
    return [[start[0], start[1]]];
  }

  const neighbors = buildNeighborMap(cells);
  const total = cells.length;
  const path: CellPos[] = [[start[0], start[1]]];
  const visited = new Set<string>([cellKey(start)]);

  const dfs = (): boolean => {
    if (path.length === total) {
      return true;
    }

    const current = path[path.length - 1];
    const candidates = [...(neighbors.get(cellKey(current)) ?? [])].filter(
      (n) => !visited.has(cellKey(n)),
    );

    // Warnsdorff：按「未访问邻接度数」升序，尽早剪枝
    candidates.sort((a, b) => {
      const deg = (pos: CellPos) =>
        (neighbors.get(cellKey(pos)) ?? []).reduce(
          (count, n) => count + (visited.has(cellKey(n)) ? 0 : 1),
          0,
        );
      return deg(a) - deg(b);
    });

    for (const next of candidates) {
      const key = cellKey(next);
      visited.add(key);
      path.push([next[0], next[1]]);
      if (dfs()) {
        return true;
      }
      path.pop();
      visited.delete(key);
    }

    return false;
  };

  return dfs() ? path.map((p) => [p[0], p[1]] as CellPos) : null;
}

/** 校验解法：逐步正交、不重复、覆盖全部格子 */
export function isValidHamiltonPath(
  cells: readonly CellPos[],
  path: readonly CellPos[],
): boolean {
  if (path.length !== cells.length) {
    return false;
  }

  const cellSet = buildCellSet(cells);
  const neighbors = buildNeighborMap(cells);
  const seen = new Set<string>();

  for (let i = 0; i < path.length; i += 1) {
    const pos = path[i];
    const key = cellKey(pos);
    if (!cellSet.has(key) || seen.has(key)) {
      return false;
    }
    seen.add(key);

    if (i === 0) {
      continue;
    }
    const prev = path[i - 1];
    const ok = (neighbors.get(cellKey(prev)) ?? []).some(
      (n) => n[0] === pos[0] && n[1] === pos[1],
    );
    if (!ok) {
      return false;
    }
  }

  return seen.size === cells.length;
}
