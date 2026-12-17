/**
 * 星级计算（说明书 6.1）
 * 全量阈值只读 RULESET.star，禁止魔法数字。
 */
import { RULESET } from '../config/ruleset';
import type { LevelStats, StarRating } from './types';

/**
 * 按本局统计计算星级。
 * - 无撤销无提示 → 3
 * - 有撤销无提示 → 2
 * - 用过提示 → 1
 */
export function rateLevel(stats: LevelStats): StarRating {
  if (stats.usedHint) {
    return RULESET.star.one.min;
  }
  if (stats.usedUndo <= RULESET.star.three.maxUndo) {
    return 3;
  }
  return 2;
}
