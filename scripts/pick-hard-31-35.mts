/**
 * 为 31–35 挑选：唯一解、高岔口、尺寸递增、形状不雷同
 */
import { buildNeighborMap, cellKey } from '../src/core/geometry.ts';
import type { CellPos } from '../src/core/types.ts';
import { isValidHamiltonPath, solve } from '../src/core/solve.ts';

function countPaths(cells: CellPos[], start: CellPos, limit = 12) {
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
    if ((neighbors.get(cellKey(c)) ?? []).length >= 3) j++;
  }
  return j;
}

/** 错误首步后立刻死路的比例 — 越高越“一开始就诱骗” */
function trapScore(cells: CellPos[], start: CellPos): number {
  const neighbors = buildNeighborMap(cells);
  const firsts = neighbors.get(cellKey(start)) ?? [];
  if (firsts.length <= 1) return 0;
  let traps = 0;
  for (const first of firsts) {
    const { count } = countPaths(cells, start, 3);
    // 从 start→first 强制走：临时换起点法不行，手写两步
    const visited = new Set([cellKey(start), cellKey(first)]);
    const path: CellPos[] = [start, first];
    let ok = 0;
    const dfs = (): void => {
      if (ok > 0) return;
      if (path.length === cells.length) {
        ok = 1;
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
        if (ok > 0) return;
      }
    };
    dfs();
    if (ok === 0) traps++;
  }
  return traps / firsts.length;
}

function keyOf(cells: CellPos[]): string {
  return [...cells]
    .map((c) => `${c[0]},${c[1]}`)
    .sort()
    .join('|');
}

function growPolyomino(n: number, seed: number): CellPos[] {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  const set = new Set<string>(['0,0']);
  const cells: CellPos[] = [[0, 0]];
  const dirs: CellPos[] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  let guard = 0;
  while (cells.length < n && guard++ < 20000) {
    const base = cells[Math.floor(rand() * cells.length)];
    const d = dirs[Math.floor(rand() * 4)];
    const next: CellPos = [base[0] + d[0], base[1] + d[1]];
    const k = `${next[0]},${next[1]}`;
    if (set.has(k)) continue;
    if (next[0] < 0 || next[1] < 0 || next[0] > 6 || next[1] > 6) continue;
    set.add(k);
    cells.push(next);
  }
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
  traps: number;
  size: number;
  cols: number;
  rows: number;
  shape: string;
};

const found: Found[] = [];
const seen = new Set<string>();

for (let size = 22; size <= 28; size++) {
  for (let seed = 1; seed <= 8000; seed++) {
    const cells = growPolyomino(size, seed * 7919 + size * 104729);
    if (cells.length !== size) continue;
    const k = keyOf(cells);
    if (seen.has(k)) continue;
    seen.add(k);
    const j = junctionScore(cells);
    if (j < 8) continue;

    const neighbors = buildNeighborMap(cells);
    const starts = [...cells].sort((a, b) => {
      const da = (neighbors.get(cellKey(a)) ?? []).length;
      const db = (neighbors.get(cellKey(b)) ?? []).length;
      return da - db;
    });

    for (const start of starts.slice(0, 10)) {
      const { count, first } = countPaths(cells, start, 4);
      if (count !== 1 || !first) continue;
      const s = solve({ cells, start });
      if (!s || !isValidHamiltonPath(cells, first)) continue;
      const traps = trapScore(cells, start);
      const cols = Math.max(...cells.map((c) => c[1])) + 1;
      const rows = Math.max(...cells.map((c) => c[0])) + 1;
      found.push({
        cells,
        start,
        solution: first,
        sols: 1,
        junctions: j,
        traps,
        size,
        cols,
        rows,
        shape: k,
      });
      break;
    }
  }
}

found.sort(
  (a, b) =>
    b.traps - a.traps ||
    b.junctions - a.junctions ||
    a.size - b.size,
);

/** 按尺寸段各取最佳，形状汉明距离拉开 */
function hamming(a: string, b: string): number {
  const A = new Set(a.split('|'));
  const B = new Set(b.split('|'));
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return 1 - inter / Math.max(A.size, B.size);
}

const picks: Found[] = [];
const targets = [22, 24, 25, 26, 28];
for (const t of targets) {
  const pool = found
    .filter((f) => f.size === t || f.size === t - 1 || f.size === t + 1)
    .sort(
      (a, b) =>
        b.traps - a.traps ||
        b.junctions - a.junctions ||
        Math.abs(a.size - t) - Math.abs(b.size - t),
    );
  for (const cand of pool) {
    if (picks.every((p) => hamming(p.shape, cand.shape) > 0.35)) {
      picks.push(cand);
      break;
    }
  }
}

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

console.log('pool unique', found.length, 'picks', picks.length);
for (const [i, f] of picks.entries()) {
  console.log(
    `\n// ${31 + i} size=${f.size} junc=${f.junctions} traps=${f.traps.toFixed(2)} ${f.cols}x${f.rows} start=[${f.start}]`,
  );
  console.log(`makeLevel('${31 + i}', 'NAME', ${f.cols}, ${f.rows}, [`);
  console.log(fmt(f.solution));
  console.log(']),');
}
