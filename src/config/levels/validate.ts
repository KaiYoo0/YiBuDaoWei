/**
 * 关卡校验（说明书 4.2）
 * 构建前 / 启动时可调用；非法关卡汇总 id 后抛错。
 */
import { cellKey } from '../../core/geometry';
import { isValidHamiltonPath, solve } from '../../core/solve';
import type { LevelConfig } from '../../core/types';

export interface LevelValidationIssue {
  id: string;
  messages: string[];
}

export interface LevelValidationResult {
  ok: boolean;
  issues: LevelValidationIssue[];
}

/** 校验单个关卡，返回问题列表（空表示通过） */
export function validateLevel(level: LevelConfig): string[] {
  const messages: string[] = [];

  if (!level.id) {
    messages.push('缺少 id');
  } else if (!/^[1-9]\d*$/.test(level.id)) {
    messages.push('id 须为连续正整数字符串（如 "1"）');
  }
  if (level.cells.length === 0) {
    messages.push('cells 为空');
  }
  if (level.end !== null) {
    messages.push('本期 end 必须为 null');
  }
  if (level.hintCost < 1) {
    messages.push('hintCost 必须 >= 1');
  }

  const seen = new Set<string>();
  let maxRow = -1;
  let maxCol = -1;
  for (const cell of level.cells) {
    const key = cellKey(cell);
    if (seen.has(key)) {
      messages.push(`cells 含重复坐标 ${key}`);
    }
    seen.add(key);
    maxRow = Math.max(maxRow, cell[0]);
    maxCol = Math.max(maxCol, cell[1]);
  }

  if (level.rows < maxRow + 1) {
    messages.push(`rows=${level.rows} 不足以覆盖最大行 ${maxRow}`);
  }
  if (level.cols < maxCol + 1) {
    messages.push(`cols=${level.cols} 不足以覆盖最大列 ${maxCol}`);
  }

  if (!seen.has(cellKey(level.start))) {
    messages.push(`start ${cellKey(level.start)} 不在 cells 内`);
  }

  // 求解器必须有解（拦截无解关）
  const solved = solve({ cells: level.cells, start: level.start });
  if (!solved) {
    messages.push('求解器无解，关卡非法');
  }

  // 配置中的 solution 须为合法哈密顿路径
  if (!isValidHamiltonPath(level.cells, level.solution)) {
    messages.push('solution 非法（须逐步正交、不重复、覆盖全部格子）');
  } else if (
    level.solution.length > 0 &&
    (level.solution[0][0] !== level.start[0] ||
      level.solution[0][1] !== level.start[1])
  ) {
    messages.push('solution 起点与 start 不一致');
  }

  return messages;
}

/** 遍历关卡表，汇总全部问题 */
export function validateLevels(
  levels: readonly LevelConfig[],
): LevelValidationResult {
  const issues: LevelValidationIssue[] = [];
  const ids = new Set<string>();

  for (let i = 0; i < levels.length; i += 1) {
    const level = levels[i];
    const messages = validateLevel(level);
    if (ids.has(level.id)) {
      messages.push('id 重复');
    }
    ids.add(level.id);
    const expectedId = String(i + 1);
    if (level.id && level.id !== expectedId) {
      messages.push(`id 须按顺序为 "${expectedId}"（当前 "${level.id}"）`);
    }
    if (messages.length > 0) {
      issues.push({ id: level.id || '(missing-id)', messages });
    }
  }

  return { ok: issues.length === 0, issues };
}

/**
 * 校验失败则抛错，便于构建脚本 / 启动拦截。
 * @throws Error 含全部非法关卡 id 与原因
 */
export function assertLevelsValid(levels: readonly LevelConfig[]): void {
  const result = validateLevels(levels);
  if (result.ok) {
    return;
  }

  const detail = result.issues
    .map((issue) => `- ${issue.id}: ${issue.messages.join('；')}`)
    .join('\n');
  throw new Error(
    `[config/levels] 关卡校验失败（${result.issues.length} 关）:\n${detail}`,
  );
}
