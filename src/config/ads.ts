/**
 * 广告位配置预留（说明书第 5 章 / 8.x）
 * 仅存 ID 与场景映射，禁止在玩法层硬编码广告位。
 * 本期 H5 使用占位流程，不接入真实 SDK。
 */
export const AD_CONFIG = {
  rewardedUnitIds: {
    /** Web / 开发占位 */
    web: 'placeholder',
  },
  /** 已预留的激励场景；level_complete 为 P1，本期不展示 */
  scenes: {
    hint: 'hint',
    level_complete: 'level_complete',
  },
} as const;

export type AdSceneId = keyof typeof AD_CONFIG.scenes;
