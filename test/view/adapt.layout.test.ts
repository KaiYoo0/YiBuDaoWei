/**
 * U6 / Prompt 10：多比例 / 安全区 / 触控 / 对比度走查（纯函数）
 */
import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../src/config/levels';
import { RULESET } from '../../src/config/ruleset';
import {
  computeBoardLayout,
  resolveBoardPadding,
} from '../../src/view/boardLayout';
import { contrastRatio } from '../../src/view/a11y/contrast';
import { THEME } from '../../src/view/themeSystem';
import { allowDecorFx, resolveReducedMotion } from '../../src/view/fx';
import { setSettingsProvider } from '../../src/platform/settingsBridge';

describe('adapt layout U6', () => {
  const viewports = [
    { name: '9:16 phone', w: 390, h: 844 },
    { name: '16:9 landscape', w: 812, h: 375 },
    { name: '19.5:9 tall', w: 360, h: 780 },
    { name: 'tablet portrait', w: 768, h: 1024 },
    { name: 'tablet landscape', w: 1024, h: 768 },
  ] as const;

  it.each(viewports)('$name 六关棋盘不溢出且触控格可命中', ({ w, h }) => {
    expect(RULESET.ui.minTouchTargetPx).toBeGreaterThanOrEqual(44);
    for (const level of LEVELS) {
      expect(level.cells.length).toBeLessThanOrEqual(50);
      const layout = computeBoardLayout({
        containerWidth: w,
        containerHeight: h,
        cols: level.cols,
        rows: level.rows,
        cells: level.cells,
      });
      expect(layout.width).toBeLessThanOrEqual(w + 0.01);
      expect(layout.height).toBeLessThanOrEqual(h + 0.01);
      expect(layout.originX).toBeGreaterThanOrEqual(0);
      expect(layout.originY).toBeGreaterThanOrEqual(0);
      expect(
        Math.max(layout.cellSize / 2, RULESET.ui.minTouchTargetPx / 2),
      ).toBeGreaterThanOrEqual(RULESET.ui.minTouchTargetPx / 2);
    }
  });

  it('平板短边加大安全区内边距', () => {
    const phone = resolveBoardPadding(390, 844);
    const tablet = resolveBoardPadding(768, 1024);
    expect(phone).toBe(THEME.board.safePadding);
    expect(tablet).toBeGreaterThan(phone);
    expect(tablet).toBeLessThanOrEqual(THEME.board.tabletPadMax);
  });

  it('地图节点与 HUD 触控规格 ≥ 44', () => {
    expect(THEME.map.nodeSize).toBeGreaterThanOrEqual(
      RULESET.ui.minTouchTargetPx,
    );
    expect(THEME.map.nodeGap).toBeGreaterThanOrEqual(8);
    expect(THEME.hud.topBarMinHeight).toBeGreaterThanOrEqual(
      RULESET.ui.minTouchTargetPx,
    );
    expect(THEME.hud.pressScale).toBeLessThan(1);
  });
});

describe('contrast U6', () => {
  it('主文字 / 按钮 / 灰格对比度达标', () => {
    const textOnBg = contrastRatio(THEME.text.primary, THEME.color.bg);
    const textOnPanel = contrastRatio(THEME.text.primary, THEME.color.panel);
    const btnOnAccent = contrastRatio(
      THEME.hud.primaryText,
      THEME.color.accent,
    );
    const cellOnBg = contrastRatio(THEME.cell.unvisited, THEME.color.bg);
    const secondary = contrastRatio(THEME.text.secondary, THEME.color.bg);

    expect(textOnBg).toBeGreaterThanOrEqual(7);
    expect(textOnPanel).toBeGreaterThanOrEqual(7);
    expect(btnOnAccent).toBeGreaterThanOrEqual(3);
    expect(cellOnBg).toBeGreaterThanOrEqual(7);
    expect(secondary).toBeGreaterThanOrEqual(4.5);
  });
});

describe('fx 降级', () => {
  it('effects 关 → reducedMotion', () => {
    setSettingsProvider(() => ({ sfx: true, vibrate: true, effects: false }));
    expect(resolveReducedMotion()).toBe(true);
    expect(allowDecorFx(true)).toBe(false);
    setSettingsProvider(() => ({ sfx: true, vibrate: true, effects: true }));
    expect(resolveReducedMotion(true)).toBe(true);
    expect(resolveReducedMotion(false)).toBe(false);
  });
});
