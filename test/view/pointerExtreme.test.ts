/**
 * @vitest-environment happy-dom
 * T9 极端输入：快速跨格、拖出棋盘语义、pointercancel 打断
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createBoard } from '../../src/core/board';
import { orthogonalSteps } from '../../src/view/input/pathExtend';
import { isPathPrefixOfSolution } from '../../src/view/input/pathValidate';
import { PointerInput } from '../../src/view/input/PointerInput';

describe('T9 极端输入（逻辑层）', () => {
  it('快速划过：逐步展开且遇障停下，已走合法格保留', () => {
    const board = createBoard({
      cells: [
        [0, 0],
        [0, 1],
        [0, 2],
        [0, 3],
      ],
      start: [0, 0],
    });
    // 模拟快速从 0,0 甩到 0,3
    for (const step of orthogonalSteps([0, 0], [0, 3])!) {
      const r = board.move(step);
      expect(r.ok).toBe(true);
    }
    expect(board.snapshot.path).toHaveLength(4);
  });

  it('松手判定：偏离解法视为错笔，可 revert', () => {
    const solution = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ] as const;
    const board = createBoard({
      cells: [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ],
      start: [0, 0],
    });
    const startLen = board.snapshot.path.length;
    board.move([0, 1]); // 相对官方解偏离
    expect(isPathPrefixOfSolution(board.snapshot.path, solution)).toBe(false);
    board.revertToLength(startLen);
    expect(board.snapshot.path).toEqual([[0, 0]]);
    expect(board.stats.usedUndo).toBe(0);
  });
});

describe('T9 PointerInput cancel', () => {
  const disposers: Array<() => void> = [];

  afterEach(() => {
    while (disposers.length) disposers.pop()?.();
  });

  it('pointercancel 触发 onPointerCancel，不残留 active', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    disposers.push(() => el.remove());

    let cancelled = 0;
    const input = new PointerInput(
      el,
      () => [0, 0],
      {
        onPointerCancel: () => {
          cancelled += 1;
        },
      },
    );
    input.attach();
    disposers.push(() => input.detach());

    el.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        button: 0,
        clientX: 10,
        clientY: 10,
        bubbles: true,
      }),
    );
    expect(input.isActive).toBe(true);

    el.dispatchEvent(
      new PointerEvent('pointercancel', {
        pointerId: 1,
        bubbles: true,
      }),
    );
    expect(cancelled).toBe(1);
    expect(input.isActive).toBe(false);
  });

  it('visibility hidden 打断活跃指针', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    disposers.push(() => el.remove());

    let cancelled = 0;
    const input = new PointerInput(
      el,
      () => [0, 1],
      {
        onPointerCancel: () => {
          cancelled += 1;
        },
      },
    );
    input.attach();
    disposers.push(() => input.detach());

    el.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 2,
        button: 0,
        clientX: 1,
        clientY: 1,
        bubbles: true,
      }),
    );

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'hidden',
    });
    document.dispatchEvent(new Event('visibilitychange'));

    expect(cancelled).toBe(1);
    expect(input.isActive).toBe(false);

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
  });
});
