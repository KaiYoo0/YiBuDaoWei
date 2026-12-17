/**
 * 关卡配置入口（说明书 4.2）
 * 扁平连续编号；查询接口按 LEVELS 顺序推进。
 */
import type { LevelConfig } from '../../core/types';
import { LEVEL_DATA } from './data';
import { assertLevelsValid } from './validate';

export { LEVEL_DATA } from './data';
export {
  validateLevel,
  validateLevels,
  assertLevelsValid,
} from './validate';
export type { LevelValidationIssue, LevelValidationResult } from './validate';

/** 全关卡表（地图顺序 = 编号顺序） */
export const LEVELS: readonly LevelConfig[] = LEVEL_DATA;

/** 按编号顺序返回全部关卡 */
export function listLevels(): readonly LevelConfig[] {
  return LEVELS;
}

/** 按 id 取关 */
export function getLevel(id: string): LevelConfig | undefined {
  return LEVELS.find((level) => level.id === id);
}

/** 按表顺序取下一关；无下一关返回 undefined */
export function getNextLevel(id: string): LevelConfig | undefined {
  const index = LEVELS.findIndex((level) => level.id === id);
  if (index < 0 || index >= LEVELS.length - 1) {
    return undefined;
  }
  return LEVELS[index + 1];
}

/** 首关 */
export function getFirstLevel(): LevelConfig | undefined {
  return LEVELS[0];
}

/**
 * 启动 / 构建时调用：全表校验，失败抛错并列出 id。
 * 数据合法时无副作用。
 */
export function ensureLevelsReady(): void {
  assertLevelsValid(LEVELS);
}
