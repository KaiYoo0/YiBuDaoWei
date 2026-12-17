/**
 * 规则核心类型（说明书第 3、4、6 章）
 * 纯数据与契约定义，不含引擎 / DOM / 平台依赖。
 */

/** 格子坐标：[行, 列] */
export type CellPos = readonly [row: number, col: number];

/** 格子访问状态 */
export type CellVisitState = 'unvisited' | 'visited' | 'endpoint';

/** 非法移动原因 */
export type MoveRejectReason = 'invalid-direction' | 'visited' | 'empty';

/** 移动结果 */
export type MoveResult =
  | { ok: true }
  | { ok: false; reason: MoveRejectReason };

/** 棋盘不可变快照（说明书 3.x） */
export interface BoardSnapshot {
  /** 有效格子列表（空位不在列表中） */
  cells: readonly CellPos[];
  /** 起点 */
  start: CellPos;
  /** 终点；本期恒为 null（说明书） */
  end: CellPos | null;
  /** 当前路径序列（含起点） */
  path: readonly CellPos[];
}

/** 本局统计（说明书 6.1） */
export interface LevelStats {
  /** 本局撤销次数 */
  usedUndo: number;
  /** 本局是否使用过提示 */
  usedHint: boolean;
}

/** 星级：1 | 2 | 3 */
export type StarRating = 1 | 2 | 3;

/** 对局状态机（说明书 3.4 / Prompt 5） */
export type MatchPhase = 'idle' | 'drawing' | 'cleared' | 'deadEnd';

/**
 * 关卡配置 schema（说明书 4.2）
 * 扁平连续编号 id："1"、"2"…；数据存放于 config/levels。
 */
export interface LevelConfig {
  /** 连续编号字符串，与地图顺序一致 */
  id: string;
  name: string;
  cols: number;
  rows: number;
  cells: readonly CellPos[];
  start: CellPos;
  /** 本期恒为 null */
  end: null;
  /** 单次提示消耗，默认取 RULESET.hint.defaultCost */
  hintCost: number;
  /** 求解器回填的解法序列；不对玩家明文展示 */
  solution: readonly CellPos[];
}

/** 本地存档结构（说明书 6.2）；读写由 platform.storage 完成 */
export interface SaveData {
  version: number;
  currentLevelId: string;
  levelStars: Record<string, StarRating>;
  hintStock: number;
  settings: {
    sfx: boolean;
    vibrate: boolean;
    /** 动效/装饰特效；关则走低性能降级（说明书 7.4） */
    effects: boolean;
  };
  /** 引导完成标记（非说明书必填，随存档一并持久化） */
  guidesDone: Record<string, boolean>;
  privacyAccepted: boolean;
  /** 连续通关次数（未破纪录则累加） */
  winStreak: number;
}
