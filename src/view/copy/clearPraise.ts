/**
 * 通关夸奖文案：按星级分层，每次随机一条。
 */
import type { StarRating } from '../../core/types';

const PRAISE_BY_STARS: Record<StarRating, readonly string[]> = {
  1: [
    '过是过了……提示用得挺勤的哈。',
    '勉强通关，解法看着有点狼狈。',
    '到终点了，但过程不太敢恭维。',
    '能过关是好事，再少点外援会更帅。',
    '嗯，过了。下次争取少走点弯路？',
    '通关成功——主要靠提示那味儿有点冲。',
  ],
  2: [
    '还行，思路基本在线。',
    '不错，已经摸到门道了。',
    '稳稳过关，再细一点能更漂亮。',
    '发挥正常，继续保持就好。',
    '过得干净，下一关可以更冲一点。',
    '可以的，节奏感有了。',
  ],
  3: [
    '完美！这波操作太丝滑了！',
    '三星通关，你就是路径大师！',
    '零失误零提示，简直离谱地强！',
    '漂亮！这局可以直接写进教材。',
    '神之一手！格子都被你拿捏了！',
    '满分！再来一关也稳成这样吧？',
  ],
};

export function pickClearPraise(stars: StarRating): string {
  const list = PRAISE_BY_STARS[stars];
  const i = Math.floor(Math.random() * list.length);
  return list[i] ?? list[0];
}
