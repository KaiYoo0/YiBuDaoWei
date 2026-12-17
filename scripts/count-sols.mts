import { LEVEL_DATA } from '../src/config/levels/data.ts';
import { buildNeighborMap, cellKey } from '../src/core/geometry.ts';
import type { CellPos } from '../src/core/types.ts';

function countPaths(cells: CellPos[], start: CellPos, limit = 500) {
  const neighbors = buildNeighborMap(cells);
  const total = cells.length;
  const visited = new Set([cellKey(start)]);
  const path: CellPos[] = [start];
  let count = 0;
  function dfs() {
    if (count >= limit) return;
    if (path.length === total) {
      count++;
      return;
    }
    const cur = path[path.length - 1];
    for (const n of neighbors.get(cellKey(cur)) ?? []) {
      const k = cellKey(n);
      if (visited.has(k)) continue;
      visited.add(k);
      path.push(n);
      dfs();
      path.pop();
      visited.delete(k);
      if (count >= limit) return;
    }
  }
  dfs();
  return count;
}

for (const id of [
  '26',
  '27',
  '28',
  '29',
  '30',
  '31',
  '32',
  '33',
  '34',
  '35',
  '51',
  '52',
  '53',
  '54',
  '55',
]) {
  const L = LEVEL_DATA.find((l) => l.id === id)!;
  const n = countPaths(L.cells as CellPos[], L.start as CellPos, 300);
  console.log(
    id,
    L.name,
    'cells=' + L.cells.length,
    'sols=' + (n >= 300 ? '>=300' : n),
  );
}
