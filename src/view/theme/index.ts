/**
 * 主题模块出口
 */
export {
  THEME,
  resolveCellRadius,
  titleFontCss,
  bodyFontCss,
  captionFontCss,
  brandFontCss,
} from './tokens';
export type { Theme } from './tokens';
export {
  atmosphereCssBackground,
  atmosphereBackgroundSize,
  paintAtmosphere,
  isAtmosphereEnabled,
} from './atmosphere';
export type { AtmosphereOptions } from './atmosphere';

/** 上线前改为 false 可隐藏地图「主题」入口 */
export const THEME_PREVIEW_ENABLED = true;
