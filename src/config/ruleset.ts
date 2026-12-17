/**
 * 全局规则集配置（说明书 3 / 5 / 6.1）
 * 全工程只从此处读取规则常量，禁止散落魔法数字。
 *
 * 说明：配套《需求说明书》文件若尚未放入仓库，数值以开发提示词中
 * 引用的说明书条款为准；说明书到位后以此文件与说明书对齐。
 */
export const RULESET = {
  /** 规则集版本标识，存档/校验用 */
  ruleset_id: 'yibilian-p0-v1',

  /** 提示系统（说明书第 5 章） */
  hint: {
    /** 新档初始提示次数 */
    initialStock: 3,
    /** 提示库存上限 */
    maxStock: 99,
    /** 单次提示默认消耗（关卡可覆盖 hintCost） */
    defaultCost: 1,
    /** 提示高亮持续时长（毫秒） */
    highlightMs: 4000,
  },

  /** 星级结算（说明书 6.1） */
  star: {
    /** 无撤销且无提示 → 3 星 */
    three: { maxUndo: 0, allowHint: false },
    /** 有撤销、无提示 → 2 星 */
    two: { allowHint: false },
    /** 用过提示 → 1 星（最低） */
    one: { min: 1 as const },
  },

  /** 棋盘移动（说明书第 3 章） */
  board: {
    /** 仅四方向正交相邻 */
    orthogonalOnly: true,
    /** 本期终点字段恒为 null */
    endAlwaysNull: true,
  },

  /** 存档 schema 版本 */
  save: {
    version: 1,
  },

  /** 触控与动效（说明书 7 / 8.4 · Prompt 10） */
  ui: {
    /** 最小触控目标边长（px） */
    minTouchTargetPx: 44,
    /** 入格动画时长（ms） */
    enterCellMs: 120,
    /** 页面淡入（ms） */
    pageFadeMs: 180,
    /** 非法反馈时长（ms） */
    invalidFlashMs: 280,
  },
} as const;

export type Ruleset = typeof RULESET;
