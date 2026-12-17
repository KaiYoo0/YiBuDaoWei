/**
 * 设计系统 Token / 氛围层
 */
import { describe, expect, it } from 'vitest';
import {
  atmosphereCssBackground,
  isAtmosphereEnabled,
  resolveCellRadius,
  THEME,
} from '../../src/view/themeSystem';
import { setSettingsProvider } from '../../src/platform/settingsBridge';

describe('THEME tokens', () => {
  it('色板与规格命中验收值', () => {
    expect(THEME.color.bg).toBe('#1D2431');
    expect(THEME.color.bgDeep).toBe('#171C26');
    expect(THEME.color.panel).toBe('#293241');
    expect(THEME.color.accent).toBe('#F1842C');
    expect(THEME.color.bright).toBe('#FFA34D');
    expect(THEME.color.success).toBe('#54C98A');
    expect(THEME.color.goal).toBe('#FFD166');
    expect(THEME.color.text).toBe('#F5F7FA');
    expect(THEME.color.textSecondary).toBe('#A5AFBF');
    expect(THEME.radius.button).toBe(12);
    expect(THEME.radius.panel).toBe(20);
    expect(THEME.radius.cellMin).toBe(12);
    expect(THEME.radius.cellMax).toBe(16);
    expect(THEME.space.xs % 4).toBe(0);
    expect(THEME.motion.enterCellMs).toBe(120);
    expect(THEME.motion.enterFromScale).toBe(0.92);
    expect(THEME.motion.pageFadeMs).toBe(180);
    expect(THEME.motion.clearanceMs).toBe(900);
    expect(THEME.motion.clearanceStepMs).toBe(70);
    expect(THEME.motion.deadEndShakeMs).toBe(200);
    expect(THEME.motion.pressMs).toBe(100);
    expect(THEME.motion.starStaggerMs).toBe(280);
    expect(THEME.hud.pressScale).toBe(0.96);
    expect(THEME.board.pathWidthRatio).toBeGreaterThan(0);
    expect(THEME.board.endpointScale).toBe(1.08);
    expect(THEME.motion.invalidFlashMs).toBe(200);
    expect(THEME.cell.startMarker).toBe('#54C98A');
    expect(THEME.cell.goalMarker).toBe('#FFD166');
    expect(THEME.shadow.cell.offsetY).toBe(2);
    expect(THEME.shadow.panel.offsetY).toBe(4);
  });

  it('格子圆角 clamp 在 12–16', () => {
    expect(resolveCellRadius(20)).toBe(12);
    expect(resolveCellRadius(80)).toBe(16);
    expect(resolveCellRadius(56)).toBeGreaterThanOrEqual(12);
    expect(resolveCellRadius(56)).toBeLessThanOrEqual(16);
  });

  it('降级关闭氛围且不抛错', () => {
    setSettingsProvider(() => ({ sfx: true, vibrate: true, effects: false }));
    expect(isAtmosphereEnabled()).toBe(false);
    const css = atmosphereCssBackground();
    expect(css).toContain(THEME.color.bg);
    expect(css).not.toContain('radial-gradient');
    expect(() =>
      atmosphereCssBackground({ forcePlain: true }),
    ).not.toThrow();
    setSettingsProvider(() => ({ sfx: true, vibrate: true, effects: true }));
    expect(isAtmosphereEnabled({ reducedMotion: false })).toBe(true);
  });
});
