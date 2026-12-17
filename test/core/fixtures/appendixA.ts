/**
 * 附录 A 测试夹具：与正式关卡表同源，避免双份维护。
 */
import { LEVELS } from '../../../src/config/levels';
import type { CellPos } from '../../../src/core/types';

export interface SampleLevel {
  id: string;
  cells: readonly CellPos[];
  start: CellPos;
  knownSolution: readonly CellPos[];
}

export const APPENDIX_A: readonly SampleLevel[] = LEVELS.map((level) => ({
  id: level.id,
  cells: level.cells,
  start: level.start,
  knownSolution: level.solution,
}));
