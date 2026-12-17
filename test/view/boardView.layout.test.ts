/**
 * 棋盘布局与命中检测纯函数单测（不依赖 Canvas）
 */
import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../src/config/levels';
import {
  buildCellCenters,
  computeBoardLayout,
  hitTestCell,
} from '../../src/view/boardLayout';

describe('boardLayout', () => {
  it('六关在竖屏容器内完整居中且无溢出', () => {
    const W = 390;
    const H = 720;
    for (const level of LEVELS) {
      const layout = computeBoardLayout({
        containerWidth: W,
        containerHeight: H,
        cols: level.cols,
        rows: level.rows,
        cells: level.cells,
      });
      expect(layout.width).toBeLessThanOrEqual(W);
      expect(layout.height).toBeLessThanOrEqual(H);
      expect(layout.originX).toBeGreaterThanOrEqual(0);
      expect(layout.originY).toBeGreaterThanOrEqual(0);
      expect(layout.originX + layout.width).toBeLessThanOrEqual(W + 0.01);
      expect(layout.originY + layout.height).toBeLessThanOrEqual(H + 0.01);

      const centers = buildCellCenters(level.cells, layout);
      expect(centers.size).toBe(level.cells.length);

      for (const cell of level.cells) {
        const screen = centers.get(`${cell[0]},${cell[1]}`)!;
        expect(hitTestCell(screen, level.cells, centers, layout.cellSize)).toEqual(
          cell,
        );
      }
      expect(
        hitTestCell({ x: -20, y: -20 }, level.cells, centers, layout.cellSize),
      ).toBeNull();
    }
  });

  it('空位不生成中心点', () => {
    const cells = [
      [0, 0],
      [0, 2],
    ] as const;
    const layout = computeBoardLayout({
      containerWidth: 300,
      containerHeight: 300,
      cols: 3,
      rows: 3,
      cells,
    });
    const centers = buildCellCenters(cells, layout);
    expect(centers.has('0,1')).toBe(false);
    expect(centers.size).toBe(2);
  });

  it('按实际 cells 包围盒放大，比满网格更大', () => {
    const cells = [
      [1, 1],
      [1, 2],
      [2, 1],
    ] as const;
    const tight = computeBoardLayout({
      containerWidth: 390,
      containerHeight: 600,
      cols: 5,
      rows: 5,
      cells,
    });
    const full = computeBoardLayout({
      containerWidth: 390,
      containerHeight: 600,
      cols: 5,
      rows: 5,
    });
    expect(tight.cellSize).toBeGreaterThan(full.cellSize);
  });
});
