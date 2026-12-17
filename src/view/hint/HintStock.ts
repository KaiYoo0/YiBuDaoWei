/**
 * 提示库存（说明书第 5 章）
 * 读写经统一 SaveStore，禁止另开存储键。
 */
import { RULESET } from '../../config/ruleset';
import { getSaveStore, type SaveStore } from '../../platform/save/SaveStore';

export class HintStock {
  readonly #save: SaveStore;

  constructor(save: SaveStore = getSaveStore()) {
    this.#save = save;
  }

  get value(): number {
    return this.#save.hintStock;
  }

  canAfford(cost: number = RULESET.hint.defaultCost): boolean {
    return this.#save.hintStock >= cost;
  }

  consume(cost: number = RULESET.hint.defaultCost): boolean {
    return this.#save.consumeHint(cost);
  }

  grant(amount: number = 1): number {
    return this.#save.grantHint(amount);
  }

  set(value: number): void {
    this.#save.setHintStock(value);
  }
}
