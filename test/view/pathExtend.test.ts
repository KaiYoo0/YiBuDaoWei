import { describe, expect, it } from 'vitest';
import { createBoard } from '../../src/core/board';
import { orthogonalSteps } from '../../src/view/input/pathExtend';

describe('orthogonalSteps', () => {
  it('同行逐步展开（含目标）', () => {
    expect(orthogonalSteps([0, 0], [0, 2])).toEqual([
      [0, 1],
      [0, 2],
    ]);
    expect(orthogonalSteps([0, 2], [0, 0])).toEqual([
      [0, 1],
      [0, 0],
    ]);
  });

  it('同列逐步展开', () => {
    expect(orthogonalSteps([0, 1], [2, 1])).toEqual([
      [1, 1],
      [2, 1],
    ]);
  });

  it('斜向返回 null', () => {
    expect(orthogonalSteps([0, 0], [1, 1])).toBeNull();
  });

  it('同格返回空数组', () => {
    expect(orthogonalSteps([1, 1], [1, 1])).toEqual([]);
  });
});

describe('快速划过逐格校验（接入 Board.move）', () => {
  it('直线合法则一路走通；遇已访问则停且状态不继续改', () => {
    const board = createBoard({
      cells: [
        [0, 0],
        [0, 1],
        [0, 2],
      ],
      start: [0, 0],
    });

    const steps = orthogonalSteps([0, 0], [0, 2])!;
    for (const step of steps) {
      expect(board.move(step).ok).toBe(true);
    }
    expect(board.isWin()).toBe(true);

    // 再从端点试图划回已访问 → 非法，状态不变
    const before = [...board.snapshot.path];
    const back = orthogonalSteps([0, 2], [0, 0])!;
    const first = board.move(back[0]);
    expect(first.ok).toBe(false);
    expect(board.snapshot.path).toEqual(before);
  });
});
