/**
 * 云存档接口预留（说明书 6.2 · P1）
 * 本期不实现网络同步。
 */
import type { SaveData } from '../core/types';

export interface CloudSaveAdapter {
  /** 上传本地存档 */
  upload(data: SaveData): Promise<void>;
  /** 拉取云端存档；无则 null */
  download(): Promise<SaveData | null>;
}

/** 空实现：始终失败/空，不抛错 */
export function createNoopCloudSave(): CloudSaveAdapter {
  return {
    async upload(_data) {
      void _data;
      // P1：接入各平台云存储
    },
    async download() {
      return null;
    },
  };
}
