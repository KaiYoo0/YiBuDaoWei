/**
 * 进度与引导（说明书 4.4 / 7.1）
 * 数据源为统一 SaveStore（说明书 6.2）。
 */
import { LEVELS } from '../../config/levels';
import type { StarRating } from '../../core/types';
import { getSaveStore, type SaveStore } from '../../platform/save/SaveStore';

/** 前 N 关为新手关：不出现广告入口 */
export const TUTORIAL_LEVEL_COUNT = 3;

const GUIDE_COPY: Record<string, string> = {
  '1': '按住橙色起点，滑向旁边的格子',
  '2': '已走过的格子不能再进入',
  '3': '走进死角就沿原路拖回，或点「重置」',
};

export class ProgressStore {
  readonly #save: SaveStore;

  constructor(save: SaveStore = getSaveStore()) {
    this.#save = save;
  }

  getStars(levelId: string): StarRating | 0 {
    return this.#save.getStars(levelId);
  }

  setStars(levelId: string, stars: StarRating): void {
    this.#save.setStars(levelId, stars);
  }

  isUnlocked(levelId: string): boolean {
    const idx = LEVELS.findIndex((l) => l.id === levelId);
    if (idx <= 0) return true;
    if (idx < 0) return false;
    const prev = LEVELS[idx - 1];
    return Boolean(this.#save.getStars(prev.id));
  }

  isTutorialLevel(levelId: string): boolean {
    const idx = LEVELS.findIndex((l) => l.id === levelId);
    return idx >= 0 && idx < TUTORIAL_LEVEL_COUNT;
  }

  guideText(levelId: string): string | null {
    if (this.#save.isGuideDone(levelId)) return null;
    return GUIDE_COPY[levelId] ?? null;
  }

  markGuideDone(levelId: string): void {
    this.#save.markGuideDone(levelId);
  }

  get privacyAccepted(): boolean {
    return this.#save.data.privacyAccepted;
  }

  acceptPrivacy(): void {
    this.#save.acceptPrivacy();
  }

  get currentLevelId(): string {
    return this.#save.data.currentLevelId;
  }

  setCurrentLevelId(id: string): void {
    this.#save.setCurrentLevelId(id);
  }
}

export function createProgressStore(save?: SaveStore): ProgressStore {
  return new ProgressStore(save ?? getSaveStore());
}
