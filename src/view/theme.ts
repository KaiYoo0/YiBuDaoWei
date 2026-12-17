/**
 * 主题公共入口（文件形态，避免与目录同名导致 Vite 解析落到不存在的 theme.ts）
 */
export {
  THEME,
  THEME_PREVIEW_ENABLED,
  resolveCellRadius,
  titleFontCss,
  bodyFontCss,
  captionFontCss,
  brandFontCss,
  atmosphereCssBackground,
  atmosphereBackgroundSize,
  paintAtmosphere,
  isAtmosphereEnabled,
} from './themeSystem';
export type { Theme, AtmosphereOptions } from './themeSystem';
