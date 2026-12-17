/**
 * 品牌 Logo（public/logo.jpg）
 */

export const LOGO_SRC = '/logo.jpg';

export function createBrandLogo(options?: {
  size?: number;
  rounded?: boolean;
}): HTMLImageElement {
  const size = options?.size ?? 120;
  const rounded = options?.rounded !== false;
  const img = document.createElement('img');
  img.src = LOGO_SRC;
  img.alt = '一步到位';
  img.draggable = false;
  img.style.cssText = [
    `width:${size}px`,
    `height:${size}px`,
    'object-fit:cover',
    'display:block',
    'flex-shrink:0',
    rounded ? 'border-radius:22%' : '',
    'user-select:none',
    '-webkit-user-drag:none',
  ]
    .filter(Boolean)
    .join(';');
  return img;
}
