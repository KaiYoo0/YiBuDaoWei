/**
 * 选关页长按：展示该关官方过关路径（小棋盘预览）
 */
import { cellKey } from '../../core/geometry';
import type { LevelConfig } from '../../core/types';
import {
  buildCellCenters,
  computeBoardLayout,
} from '../boardLayout';
import {
  bodyFontCss,
  resolveCellRadius,
  THEME,
  titleFontCss,
} from '../themeSystem';
import {
  bindPressFeedback,
  matchActionButtonCss,
  panelCss,
  safeBottomPad,
} from './chrome';

export function showSolutionPathModal(level: LevelConfig): void {
  const existing = document.querySelector('[data-ui="solution-path-modal"]');
  existing?.remove();

  const overlay = document.createElement('div');
  overlay.dataset.ui = 'solution-path-modal';
  overlay.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:60',
    'display:flex',
    'align-items:center',
    'justify-content:center',
    `padding:${THEME.space.md}px`,
    `padding-bottom:${safeBottomPad(THEME.space.md)}`,
    'box-sizing:border-box',
    `background:${THEME.color.overlay}`,
  ].join(';');

  const panel = document.createElement('div');
  panel.style.cssText = panelCss([
    'width:min(360px,100%)',
    `padding:${THEME.space.md}px`,
    'text-align:center',
  ]);

  const title = document.createElement('div');
  title.textContent = `第 ${level.id} 关 · ${level.name}`;
  title.style.cssText = `${titleFontCss()};letter-spacing:0.04em;`;

  const sub = document.createElement('div');
  sub.textContent = '官方过关路径';
  sub.style.cssText = `margin:${THEME.space.xs}px 0 ${THEME.space.sm}px;${bodyFontCss()};color:${THEME.text.secondary};`;

  const canvasWrap = document.createElement('div');
  canvasWrap.style.cssText = [
    'width:100%',
    'aspect-ratio:1/1',
    'max-height:min(56vh,320px)',
    `background:${THEME.color.fill}`,
    `border-radius:${THEME.radius.md}px`,
    'overflow:hidden',
    'position:relative',
  ].join(';');

  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:100%;height:100%;display:block;';
  canvasWrap.appendChild(canvas);

  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '关闭';
  close.dataset.variant = 'primary';
  close.style.cssText = [
    matchActionButtonCss({ primary: true, block: true }),
    `margin-top:${THEME.space.md}px`,
  ].join(';');

  const dismiss = () => overlay.remove();
  close.addEventListener('click', dismiss);
  bindPressFeedback(close);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) dismiss();
  });

  panel.append(title, sub, canvasWrap, close);
  overlay.appendChild(panel);
  document.body.appendChild(overlay);

  const paint = () => {
    const rect = canvasWrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const layout = computeBoardLayout({
      containerWidth: w,
      containerHeight: h,
      cols: level.cols,
      rows: level.rows,
      cells: level.cells,
      padding: 12,
    });
    const centers = buildCellCenters(level.cells, layout);
    const r = resolveCellRadius(layout.cellSize);

    for (const cell of level.cells) {
      const c = centers.get(cellKey(cell));
      if (!c) continue;
      const x = c.x - layout.cellSize / 2;
      const y = c.y - layout.cellSize / 2;
      ctx.fillStyle = THEME.cell.unvisited;
      roundRect(ctx, x, y, layout.cellSize, layout.cellSize, r);
      ctx.fill();
    }

    const path = level.solution;
    if (path.length >= 2) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = THEME.path.outline;
      ctx.lineWidth = layout.cellSize * THEME.board.pathWidthRatio + 2;
      ctx.beginPath();
      for (let i = 0; i < path.length; i++) {
        const p = centers.get(cellKey(path[i]));
        if (!p) continue;
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();

      ctx.strokeStyle = THEME.path.stroke;
      ctx.lineWidth = layout.cellSize * THEME.board.pathWidthRatio;
      ctx.beginPath();
      for (let i = 0; i < path.length; i++) {
        const p = centers.get(cellKey(path[i]));
        if (!p) continue;
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }

    const start = centers.get(cellKey(level.start));
    if (start) {
      const dot = layout.cellSize * 0.22;
      ctx.fillStyle = THEME.cell.startMarker;
      ctx.beginPath();
      ctx.arc(start.x, start.y, dot, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = THEME.cell.endpointStroke;
      ctx.lineWidth = Math.max(1.5, layout.cellSize * 0.06);
      ctx.stroke();
    }

    if (path.length > 0) {
      const end = centers.get(cellKey(path[path.length - 1]));
      if (end) {
        const dot = layout.cellSize * 0.18;
        ctx.fillStyle = THEME.cell.goalMarker;
        ctx.beginPath();
        ctx.arc(end.x, end.y, dot, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  requestAnimationFrame(paint);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
