/** 页面标识（说明书 7.1）；themePreview 为调试页，上线前可隐藏 */
export type PageId = 'boot' | 'home' | 'map' | 'match' | 'themePreview';

export interface Page {
  readonly id: PageId;
  mount(root: HTMLElement): void;
  unmount(): void;
}
