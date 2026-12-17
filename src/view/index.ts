/**
 * 渲染输入层出口
 * 负责棋盘绘制、路径线、动画、pointer、页面导航。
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
  paintAtmosphere,
  isAtmosphereEnabled,
} from './themeSystem';
export type { Theme, AtmosphereOptions } from './themeSystem';
export { BoardView } from './BoardView';
export type { BoardViewOptions, ScreenPoint, BoardGridSize } from './BoardView';
export {
  computeBoardLayout,
  buildCellCenters,
  hitTestCell,
  resolveBoardPadding,
} from './boardLayout';
export type { BoardLayout } from './boardLayout';
export { resolveReducedMotion, allowDecorFx } from './fx';
export { contrastRatio, relativeLuminance } from './a11y/contrast';
export {
  pageShellCss,
  touchButtonCss,
  safeBottomPad,
  panelCss,
  matchActionButtonCss,
  bindPressFeedback,
} from './ui/chrome';
export { mountPortraitHint } from './ui/PortraitHint';
export { PointerInput } from './input/PointerInput';
export type { PointerHandlers, CellResolver } from './input/PointerInput';
export { BoardPlayInput } from './input/BoardPlayInput';
export { orthogonalSteps } from './input/pathExtend';
export { ResultModal } from './ui/ResultModal';
export type { ResultModalData, ResultModalHandlers } from './ui/ResultModal';
export { AdPlaceholderModal } from './ui/AdPlaceholderModal';
export { GuideBanner } from './ui/GuideBanner';
export { HintStock } from './hint/HintStock';
export { getNextHintCell } from './hint/nextHintCell';
export {
  ProgressStore,
  createProgressStore,
  TUTORIAL_LEVEL_COUNT,
} from './progress/ProgressStore';
export { Navigator } from './pages/Navigator';
export { BootPage } from './pages/BootPage';
export type { BootPageOptions } from './pages/BootPage';
export { HomePage, resolveContinueLevelId } from './pages/HomePage';
export type { HomePageOptions } from './pages/HomePage';
export { MapPage } from './pages/MapPage';
export type { MapPageOptions } from './pages/MapPage';
export { MatchPage } from './pages/MatchPage';
export type { MatchPageOptions } from './pages/MatchPage';
export { ThemePreviewPage } from './pages/ThemePreviewPage';
export type { ThemePreviewPageOptions } from './pages/ThemePreviewPage';
export type { Page, PageId } from './pages/types';
