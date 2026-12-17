/**
 * 规则核心层出口
 * 约束：不得 import view / platform / DOM / 引擎 API。
 */
export type {
  CellPos,
  CellVisitState,
  MoveRejectReason,
  MoveResult,
  BoardSnapshot,
  LevelStats,
  StarRating,
  MatchPhase,
  LevelConfig,
  SaveData,
} from './types';

export type { Board, CreateBoardInput } from './board';
export { createBoard } from './board';
export { rateLevel } from './rating';
export { solve, isValidHamiltonPath } from './solve';
export {
  cellKey,
  posEquals,
  buildNeighborMap,
  ORTHOGONAL_DELTAS,
} from './geometry';
