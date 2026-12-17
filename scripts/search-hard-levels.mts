/**
 * 搜索：多岔口 + 极少哈密顿解 的不规则地图
 */
import { buildNeighborMap, cellKey } from '../src/core/geometry.ts';
import type { CellPos } from '../src/core/types.ts';
import { solve } from '../src/core/solve.ts';

function countPaths(cells: CellPos[], start: CellPos, limit = 20) {
  const neighbors = buildNeighborMap(cells);
  const total = cells.length;
  const visited = new Set([cellKey(start)]);
  const path: CellPos[] = [start];
  let count = 0;
  let first: CellPos[] | null = null;
  function dfs() {
    if (count >= limit) return;
    if (path.length === total) {
      count++;
      if (!first) first = path.map((p) => [p[0], p[1]] as CellPos);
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
  return { count, first };
}

function junctionScore(cells: CellPos[]): number {
  const neighbors = buildNeighborMap(cells);
  let j = 0;
  for (const c of cells) {
    const deg = (neighbors.get(cellKey(c)) ?? []).length;
    if (deg >= 3) j++;
  }
  return j;
}

function keyOf(cells: CellPos[]): string {
  return [...cells]
    .map((c) => `${c[0]},${c[1]}`)
    .sort()
    .join('|');
}

/** 从种子生长不规则多联通块 */
function growPolyomino(n: number, seed: number): CellPos[] {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  const set = new Set<string>();
  const cells: CellPos[] = [[0, 0]];
  set.add('0,0');
  const dirs: CellPos[] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (cells.length < n) {
    // 偏好奇偶交错，避免太方正
    const base = cells[Math.floor(rand() * cells.length)];
    const d = dirs[Math.floor(rand() * 4)];
    const next: CellPos = [base[0] + d[0], base[1] + d[1]];
    const k = `${next[0]},${next[1]}`;
    if (set.has(k)) continue;
    // 限制在 0..6 框内
    if (next[0] < 0 || next[1] < 0 || next[0] > 6 || next[1] > 6) continue;
    set.add(k);
    cells.push(next);
  }
  // 归一化到原点
  const minR = Math.min(...cells.map((c) => c[0]));
  const minC = Math.min(...cells.map((c) => c[1]));
  return cells.map(([r, c]) => [r - minR, c - minC] as CellPos);
}

type Found = {
  cells: CellPos[];
  start: CellPos;
  solution: CellPos[];
  sols: number;
  junctions: number;
  size: number;
};

const found: Found[] = [];
const seen = new Set<string>();

for (let size = 22; size <= 30; size++) {
  for (let seed = 1; seed <= 4000; seed++) {
    const cells = growPolyomino(size, seed * 97 + size * 131);
    const k = keyOf(cells);
    if (seen.has(k)) continue;
    seen.add(k);
    const j = junctionScore(cells);
    if (j < 6) continue; // 要够多岔口

    // 试几个可能的起点：叶子优先
    const neighbors = buildNeighborMap(cells);
    const starts = [...cells].sort((a, b) => {
      const da = (neighbors.get(cellKey(a)) ?? []).length;
      const db = (neighbors.get(cellKey(b)) ?? []).length;
      return da - db;
    });

    for (const start of starts.slice(0, 8)) {
      const { count, first } = countPaths(cells, start, 8);
      if (count < 1 || count > 2 || !first) continue;
      // 再确认 solve 一致
      const s = solve({ cells, start });
      if (!s) continue;
      found.push({
        cells,
        start,
        solution: first,
        sols: count,
        junctions: j,
        size,
      });
      break;
    }
    if (found.length >= 40) break;
  }
  if (found.length >= 40) break;
}

found.sort((a, b) => b.junctions - a.junctions || a.sols - b.sols || a.size - b.size);

function fmt(sol: CellPos[]): string {
  const lines: string[] = [];
  for (let i = 0; i < sol.length; i += 5) {
    const chunk = sol
      .slice(i, i + 5)
      .map((p) => `[${p[0]}, ${p[1]}]`)
      .join(', ');
    lines.push('  ' + chunk + (i + 5 < sol.length ? ',' : ''));
  }
  return lines.join('\n');
}

console.log('found', found.length);
for (const f of found.slice(0, 12)) {
  const cols = Math.max(...f.cells.map((c) => c[1])) + 1;
  const rows = Math.max(...f.cells.map((c) => c[0])) + 1;
  console.log(
    `\n// size=${f.size} sols=${f.sols} junctions=${f.junctions} ${cols}x${rows} start=${f.start}`,
  );
  console.log(fmt(f.solution));
}
