/**
 * 统一线框图标（按产品给定 SVG 路径）
 * stroke 用 currentColor，随按钮文字色变化。
 */

export type UiIconId = 'back' | 'undo' | 'reset' | 'hint' | 'ad' | 'replay' | 'next';

const STROKE = 2.2;
const VIEW = 24;

type IconParts = readonly string[];

const ICONS: Record<UiIconId, IconParts> = {
  // 顶栏返回：简洁 chevron（未单独给稿时与套系同描边）
  back: ['M15 6 L9 12 L15 18'],
  next: ['M9 6 L15 12 L9 18'],

  // 撤销（用户稿「返回」语义：回退一笔）
  undo: ['M9 14 4 9l5-5', 'M4 9h10a6 6 0 0 1 0 12h-2'],

  // 重置
  reset: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5'],
  replay: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5'],

  // 提示
  hint: [
    'M9 18h6',
    'M10 22h4',
    'M8.5 14.5a7 7 0 1 1 7 0c-.8.6-1.2 1.4-1.3 2.5h-4.4c-.1-1.1-.5-1.9-1.3-2.5Z',
    'M12 2v2',
  ],

  ad: [
    'M9 18h6',
    'M10 22h4',
    'M8.5 14.5a7 7 0 1 1 7 0c-.8.6-1.2 1.4-1.3 2.5h-4.4c-.1-1.1-.5-1.9-1.3-2.5Z',
    'M12 2v2',
  ],
};

const SIZE = {
  row: 18,
  stack: 20,
} as const;

export function createUiIcon(id: UiIconId, size: number = SIZE.row): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${VIEW} ${VIEW}`);
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.style.cssText = 'display:block;flex-shrink:0;overflow:visible;';

  for (const d of ICONS[id]) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', String(STROKE));
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(path);
  }
  return svg;
}

/** 图标 + 文案，写入按钮（会清空原内容） */
export function setIconLabel(
  btn: HTMLElement,
  icon: UiIconId,
  label: string,
  options?: { iconSize?: number; layout?: 'row' | 'stack' },
): void {
  const layout = options?.layout ?? 'row';
  const iconSize = options?.iconSize ?? SIZE[layout];
  btn.replaceChildren();
  btn.append(createUiIcon(icon, iconSize));
  const span = document.createElement('span');
  span.textContent = label;
  btn.appendChild(span);
}
