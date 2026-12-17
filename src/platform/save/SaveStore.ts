/**
 * 统一本地存档（说明书 6.2）
 * 版本兼容、损坏回退（重置进度，尽量保留 settings）。
 * 云存档见 cloud.ts（P1 预留）。
 */
import { LEVELS } from '../../config/levels';
import { RULESET } from '../../config/ruleset';
import type { SaveData, StarRating } from '../../core/types';
import type { PlatformStorage } from '../types';

export const SAVE_STORAGE_KEY = 'yibilian:save';
const LEGACY_PROGRESS_KEY = 'yibilian:progress';
const LEGACY_HINT_KEY = 'yibilian:hintStock';

/** 旧版关卡 id（ch*-**）→ 扁平连续编号（仅迁移用） */
const LEGACY_LEVEL_ID_MAP: Record<string, string> = {
  'ch1-01': '1',
  'ch1-02': '2',
  'ch1-03': '3',
  'ch1-04': '4',
  'ch2-01': '5',
  'ch2-02': '6',
};

export function createDefaultSave(): SaveData {
  return {
    version: RULESET.save.version,
    currentLevelId: LEVELS[0]?.id ?? '1',
    levelStars: {},
    hintStock: RULESET.hint.initialStock,
    settings: {
      sfx: true,
      vibrate: true,
      effects: true,
    },
    guidesDone: {},
    privacyAccepted: false,
    winStreak: 0,
  };
}

function migrateLevelId(id: string): string {
  return LEGACY_LEVEL_ID_MAP[id] ?? id;
}

function migrateIdKeyedRecord<T>(
  raw: Record<string, T>,
): { map: Record<string, T>; changed: boolean } {
  const map: Record<string, T> = {};
  let changed = false;
  for (const [id, value] of Object.entries(raw)) {
    const next = migrateLevelId(id);
    if (next !== id) changed = true;
    // 同目标键取后者覆盖（迁移后不应冲突）
    map[next] = value;
  }
  return { map, changed };
}

/** 将存档内旧关卡 id 迁到扁平编号；返回是否发生迁移 */
export function migrateSaveLevelIds(data: SaveData): boolean {
  let changed = false;
  const nextCurrent = migrateLevelId(data.currentLevelId);
  if (nextCurrent !== data.currentLevelId) {
    data.currentLevelId = nextCurrent;
    changed = true;
  }
  const stars = migrateIdKeyedRecord(data.levelStars);
  data.levelStars = stars.map;
  changed = changed || stars.changed;
  const guides = migrateIdKeyedRecord(data.guidesDone);
  data.guidesDone = guides.map;
  changed = changed || guides.changed;
  return changed;
}

function clampHint(n: number): number {
  if (!Number.isFinite(n)) return RULESET.hint.initialStock;
  return Math.max(0, Math.min(RULESET.hint.maxStock, Math.floor(n)));
}

function sanitizeStars(
  raw: unknown,
): Record<string, StarRating> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, StarRating> = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v === 1 || v === 2 || v === 3) {
      out[id] = v;
    }
  }
  return out;
}

/**
 * 解析存档；损坏时重置进度，若能抠出 settings 则保留。
 */
export function parseSavePayload(raw: string | null): {
  data: SaveData;
  corrupted: boolean;
} {
  if (raw === null || raw === '') {
    return { data: createDefaultSave(), corrupted: false };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('invalid root');
    }

    const settings =
      parsed.settings && typeof parsed.settings === 'object'
        ? {
            sfx: parsed.settings.sfx !== false,
            vibrate: parsed.settings.vibrate !== false,
            effects: parsed.settings.effects !== false,
          }
        : createDefaultSave().settings;

    const data: SaveData = {
      version: Number(parsed.version) || RULESET.save.version,
      currentLevelId:
        typeof parsed.currentLevelId === 'string' && parsed.currentLevelId
          ? parsed.currentLevelId
          : createDefaultSave().currentLevelId,
      levelStars: sanitizeStars(parsed.levelStars),
      hintStock: clampHint(Number(parsed.hintStock)),
      settings,
      guidesDone:
        parsed.guidesDone && typeof parsed.guidesDone === 'object'
          ? { ...(parsed.guidesDone as Record<string, boolean>) }
          : {},
      privacyAccepted: Boolean(parsed.privacyAccepted),
      winStreak: Math.max(
        0,
        Math.floor(Number((parsed as { winStreak?: number }).winStreak) || 0),
      ),
    };
    migrateSaveLevelIds(data);

    return { data, corrupted: false };
  } catch {
    // 损坏：尽量从残片抠出 settings
    return {
      data: { ...createDefaultSave(), settings: extractSettingsLoose(raw) },
      corrupted: true,
    };
  }
}

/** 存档损坏时用宽松匹配保留音效/震动/特效开关 */
function extractSettingsLoose(raw: string): SaveData['settings'] {
  const defaults = createDefaultSave().settings;
  const block = raw.match(/"settings"\s*:\s*\{[^}]*\}/);
  if (!block) return defaults;
  try {
    const obj = JSON.parse(`{${block[0]}}`) as {
      settings?: { sfx?: boolean; vibrate?: boolean; effects?: boolean };
    };
    if (!obj.settings || typeof obj.settings !== 'object') return defaults;
    return {
      sfx: obj.settings.sfx !== false,
      vibrate: obj.settings.vibrate !== false,
      effects: obj.settings.effects !== false,
    };
  } catch {
    return defaults;
  }
}

export class SaveStore {
  readonly #storage: PlatformStorage;
  #data: SaveData;
  #corruptedOnLoad = false;

  constructor(storage: PlatformStorage) {
    this.#storage = storage;
    const loaded = this.#load();
    this.#data = loaded.data;
    this.#corruptedOnLoad = loaded.corrupted;
    if (loaded.corrupted || loaded.migrated) {
      this.persist();
    }
  }

  get data(): SaveData {
    return {
      ...this.#data,
      levelStars: { ...this.#data.levelStars },
      guidesDone: { ...this.#data.guidesDone },
      settings: { ...this.#data.settings },
    };
  }

  get corruptedOnLoad(): boolean {
    return this.#corruptedOnLoad;
  }

  persist(): void {
    this.#storage.set(SAVE_STORAGE_KEY, JSON.stringify(this.#data));
  }

  setCurrentLevelId(id: string): void {
    this.#data.currentLevelId = id;
    this.persist();
  }

  setStars(levelId: string, stars: StarRating): void {
    const prev = this.#data.levelStars[levelId] ?? 0;
    if (stars > prev) {
      this.#data.levelStars[levelId] = stars;
      this.persist();
    }
  }

  getStars(levelId: string): StarRating | 0 {
    return this.#data.levelStars[levelId] ?? 0;
  }

  get hintStock(): number {
    return this.#data.hintStock;
  }

  setHintStock(value: number): void {
    this.#data.hintStock = clampHint(value);
    this.persist();
  }

  consumeHint(cost: number = RULESET.hint.defaultCost): boolean {
    if (this.#data.hintStock < cost) return false;
    this.#data.hintStock -= cost;
    this.persist();
    return true;
  }

  grantHint(amount: number = 1): number {
    this.#data.hintStock = clampHint(this.#data.hintStock + Math.max(0, amount));
    this.persist();
    return this.#data.hintStock;
  }

  setSettings(partial: Partial<SaveData['settings']>): void {
    this.#data.settings = { ...this.#data.settings, ...partial };
    this.persist();
  }

  markGuideDone(levelId: string): void {
    this.#data.guidesDone[levelId] = true;
    this.persist();
  }

  isGuideDone(levelId: string): boolean {
    return Boolean(this.#data.guidesDone[levelId]);
  }

  acceptPrivacy(): void {
    this.#data.privacyAccepted = true;
    this.persist();
  }

  get winStreak(): number {
    return this.#data.winStreak ?? 0;
  }

  /** 通关成功：连胜 +1；失败/中断可传 reset */
  bumpWinStreak(): number {
    this.#data.winStreak = (this.#data.winStreak ?? 0) + 1;
    this.persist();
    return this.#data.winStreak;
  }

  resetWinStreak(): void {
    if ((this.#data.winStreak ?? 0) === 0) return;
    this.#data.winStreak = 0;
    this.persist();
  }

  #load(): { data: SaveData; corrupted: boolean; migrated: boolean } {
    const raw = this.#storage.get(SAVE_STORAGE_KEY);
    if (raw) {
      const parsed = parseSavePayload(raw);
      // parse 内已迁 id；再检测是否仍含旧键以决定是否重写盘
      const needsRewrite = /"ch[12]-\d+"/.test(raw);
      return { ...parsed, migrated: needsRewrite };
    }

    // 迁移旧版分散键
    const legacyProgress = this.#storage.get(LEGACY_PROGRESS_KEY);
    const legacyHint = this.#storage.get(LEGACY_HINT_KEY);
    if (legacyProgress || legacyHint) {
      const data = createDefaultSave();
      if (legacyProgress) {
        try {
          const p = JSON.parse(legacyProgress) as {
            levelStars?: Record<string, StarRating>;
            guidesDone?: Record<string, boolean>;
            privacyAccepted?: boolean;
          };
          data.levelStars = sanitizeStars(p.levelStars);
          data.guidesDone = p.guidesDone ?? {};
          data.privacyAccepted = Boolean(p.privacyAccepted);
        } catch {
          // ignore progress migrate failure
        }
      }
      if (legacyHint !== null && legacyHint !== '') {
        data.hintStock = clampHint(Number(legacyHint));
      }
      migrateSaveLevelIds(data);
      return { data, corrupted: false, migrated: true };
    }

    return { data: createDefaultSave(), corrupted: false, migrated: false };
  }
}

let singleton: SaveStore | null = null;

export function initSaveStore(storage: PlatformStorage): SaveStore {
  singleton = new SaveStore(storage);
  return singleton;
}

export function getSaveStore(): SaveStore {
  if (!singleton) {
    throw new Error('[platform/save] SaveStore 未 init，请先在入口调用 initSaveStore');
  }
  return singleton;
}

/** 测试用：清空单例 */
export function resetSaveStoreForTest(): void {
  singleton = null;
}
