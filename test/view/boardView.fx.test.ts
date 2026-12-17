/**
 * @vitest-environment happy-dom
 * BoardView 交互态 / 降级 API（Prompt 10）
 * happy-dom 无真实 Canvas，此处注入空 2D 上下文。
 */
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { createBoard } from '../../src/core/board';
import { BoardView } from '../../src/view/BoardView';

function installFakeCanvas2d(): () => void {
  const proto = HTMLCanvasElement.prototype;
  const original = proto.getContext;
  proto.getContext = function getContext(this: HTMLCanvasElement, type: string) {
    if (type !== '2d') return null;
    const noop = () => {};
    const fakeGrad = () => ({ addColorStop: noop });
    return new Proxy(
      {},
      {
        get(_t, prop) {
          if (
            prop === 'createLinearGradient' ||
            prop === 'createRadialGradient'
          ) {
            return fakeGrad;
          }
          if (prop === 'setTransform') return noop;
          return typeof prop === 'string' ? noop : undefined;
        },
        set() {
          return true;
        },
      },
    ) as unknown as CanvasRenderingContext2D;
  } as typeof proto.getContext;
  return () => {
    proto.getContext = original;
  };
}

describe('BoardView Prompt 10 状态', () => {
  let host: HTMLElement;
  let view: BoardView;
  let restore: () => void;

  beforeEach(() => {
    restore = installFakeCanvas2d();
    host = document.createElement('div');
    host.style.width = '320px';
    host.style.height = '480px';
    document.body.appendChild(host);
    view = new BoardView({ container: host, reducedMotion: false });
  });

  afterEach(() => {
    view?.destroy();
    host?.remove();
    restore?.();
  });

  it('按下 / 悬停 / 提示 / 降级可调用且不抛', () => {
    const board = createBoard({
      cells: [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ],
      start: [0, 0],
      end: null,
    });
    view.render(board.snapshot, { cols: 2, rows: 2 });
    expect(() => {
      view.setPressedCell([0, 0]);
      view.setHoverCell([0, 1]);
      view.setHintHighlight([1, 0], 500);
      view.setEndpointPulse(true);
      view.setReducedMotion(true);
      view.setHoverCell([1, 1]);
      view.setPressedCell(null);
      view.clearHintHighlight();
      view.setEndpointPulse(false);
    }).not.toThrow();
    expect(view.reducedMotion).toBe(true);
  });

  it('降级过关演出立即完成', () => {
    const board = createBoard({
      cells: [
        [0, 0],
        [0, 1],
      ],
      start: [0, 0],
      end: null,
    });
    board.move([0, 1]);
    view.setReducedMotion(true);
    view.render(board.snapshot, { cols: 2, rows: 1 });
    let done = false;
    view.playClearance(() => {
      done = true;
    });
    expect(done).toBe(true);
  });

  it('skipClearance 可跳过过关演出', () => {
    const board = createBoard({
      cells: [
        [0, 0],
        [0, 1],
        [1, 1],
      ],
      start: [0, 0],
      end: null,
    });
    board.move([0, 1]);
    board.move([1, 1]);
    view.render(board.snapshot, { cols: 2, rows: 2 });
    let done = 0;
    view.playClearance(() => {
      done += 1;
    });
    expect(done).toBe(0);
    view.skipClearance();
    expect(done).toBe(1);
    view.skipClearance();
    expect(done).toBe(1);
  });

  it('切后台清理瞬态动画不抛', () => {
    const board = createBoard({
      cells: [
        [0, 0],
        [0, 1],
      ],
      start: [0, 0],
      end: null,
    });
    board.move([0, 1]);
    view.render(board.snapshot, { cols: 2, rows: 1 });
    view.flashInvalid([0, 1]);
    view.setEndpointPulse(true);
    view.setHintHighlight([0, 1], 4000);
    let cleared = false;
    view.playClearance(() => {
      cleared = true;
    });
    expect(() => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => 'hidden',
      });
      document.dispatchEvent(new Event('visibilitychange'));
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => 'visible',
      });
      document.dispatchEvent(new Event('visibilitychange'));
    }).not.toThrow();
    expect(cleared).toBe(true);
  });
});
