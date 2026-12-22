import { COMBO, ORDERS } from "./balance";
import { mod } from "./modifiers";
import { getLevel } from "./levels";
import type { GameState, OrderItem } from "./types";

// Read-only helpers shared by the engine, the UI and the bot. Never mutate here.

/** Partying: nothing can be done. */
export const isPartying = (s: GameState) => s.enjoy.stage === "active";

export function priceOf(s: GameState, item: OrderItem): number {
  return Math.round(ORDERS[item].cost * getLevel(s.levelId).priceScale * mod(s, "price", item));
}

export function isOrderOnTheWay(s: GameState, item: OrderItem): boolean {
  return s.orders.some((o) => o.item === item);
}

/** Highest combo tier reached by this count, or null below the first tier. */
export function comboTier(count: number): (typeof COMBO)[number] | null {
  return COMBO.find((t) => count >= t.at) ?? null;
}
