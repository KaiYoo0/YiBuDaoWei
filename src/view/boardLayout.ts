/**
 * 棋盘布局纯函数（说明书第 7 章）
 * 按当前关卡实际 cells 的包围盒缩放居中，与 Canvas / 命中共用同一套坐标。
 */
import { cellKey } from '../core/geometry';
import type { CellPos } from '../core/types';
import { THEME } from './themeSystem';

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface BoardLayout {
  originX: number;
  originY: number;
  cellSize: number;
  gap: number;
  cols: number;
  rows: number;
  width: number;
  height: number;
  /** 有效区域最小行（含） */
  minRow: number;
  /** 有效区域最小列（含） */
  minCol: number;
}

/**
 * 安全区内边距：窄屏用基准；平板（短边 ≥ 600）略加大，避免格子过大顶边。
 */
export function resolveBoardPadding(
  containerWidth: number,
  containerHeight: number,
): number {
  const base = THEME.board.safePadding;
  const short = Math.min(containerWidth, containerHeight);
  if (short >= 600) {
    return Math.min(THEME.board.tabletPadMax, base + Math.floor(short * 0.02));
  }
  return base;
}

/** 由实际格子求包围盒；无格子时回退到完整 cols×rows */
export function resolveCellBounds(
  cells: readonly CellPos[] | undefined,
  cols: number,
  rows: number,
): { minRow: number; maxRow: number; minCol: number; maxCol: number } {
  if (!cells || cells.length === 0) {
    return {
      minRow: 0,
      maxRow: Math.max(0, rows - 1),
      minCol: 0,
      maxCol: Math.max(0, cols - 1),
    };
  }
  let minRow = Infinity;
  let maxRow = -Infinity;
  let minCol = Infinity;
  let maxCol = -Infinity;
  for (const [r, c] of cells) {
    minRow = Math.min(minRow, r);
    maxRow = Math.max(maxRow, r);
    minCol = Math.min(minCol, c);
    maxCol = Math.max(maxCol, c);
  }
  return { minRow, maxRow, minCol, maxCol };
}

/**
 * 按有效格子包围盒计算布局：放大填满可用区域并居中，保持相对位置与间距。
 */
export function computeBoardLayout(input: {
  containerWidth: number;
  containerHeight: number;
  cols: number;
  rows: number;
  /** 传入则按实际格子包围盒缩放（推荐） */
  cells?: readonly CellPos[];
  padding?: number;
}): BoardLayout {
  const pad =
    input.padding ??
    resolveBoardPadding(input.containerWidth, input.containerHeight);
  const availW = Math.max(0, input.containerWidth - pad * 2);
  const availH = Math.max(0, input.containerHeight - pad * 2);
  const gapRatio = THEME.board.gapRatio;

  const { minRow, maxRow, minCol, maxCol } = resolveCellBounds(
    input.cells,
    input.cols,
    input.rows,
  );
  const usedCols = Math.max(1, maxCol - minCol + 1);
  const usedRows = Math.max(1, maxRow - minRow + 1);

  const factorW = usedCols + gapRatio * Math.max(0, usedCols - 1);
  const factorH = usedRows + gapRatio * Math.max(0, usedRows - 1);
  const cellSize = Math.max(8, Math.min(availW / factorW, availH / factorH));
  const gap = cellSize * gapRatio;
  const width = cellSize * usedCols + gap * Math.max(0, usedCols - 1);
  const height = cellSize * usedRows + gap * Math.max(0, usedRows - 1);

  return {
    // 原点落在包围盒左上角格子的外接矩形左上
    originX: pad + (availW - width) / 2,
    originY: pad + (availH - height) / 2,
    cellSize,
    gap,
    cols: input.cols,
    rows: input.rows,
    width,
    height,
    minRow,
    minCol,
  };
}

export function buildCellCenters(
  cells: readonly CellPos[],
  layout: BoardLayout,
): Map<string, ScreenPoint> {
  const centers = new Map<string, ScreenPoint>();
  const stride = layout.cellSize + layout.gap;
  for (const [row, col] of cells) {
    const x =
      layout.originX +
      (col - layout.minCol) * stride +
      layout.cellSize / 2;
    const y =
      layout.originY +
      (row - layout.minRow) * stride +
      layout.cellSize / 2;
    centers.set(cellKey([row, col]), { x, y });
  }
  return centers;
}

/**
 * @param minHitRadius 命中半径下限（说明书触控 ≥ 44px → 半径 22）
 */
export function hitTestCell(
  point: ScreenPoint,
  cells: readonly CellPos[],
  centers: Map<string, ScreenPoint>,
  cellSize: number,
  minHitRadius = 0,
): CellPos | null {
  const radius = Math.max(cellSize / 2, minHitRadius);
  let best: CellPos | null = null;
  let bestDist = Infinity;
  for (const cell of cells) {
    const c = centers.get(cellKey(cell));
    if (!c) continue;
    const dist = Math.hypot(point.x - c.x, point.y - c.y);
    if (dist <= radius && dist < bestDist) {
      bestDist = dist;
      best = cell;
    }
  }
  return best;
}
