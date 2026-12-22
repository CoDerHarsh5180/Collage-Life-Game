import { COMBO, ORDERS } from "./balance";
import { mod } from "./modifiers";
import { levelOf } from "./custom";
import type { GameState, OrderItem, PanelId } from "./types";

// Read-only helpers shared by the engine, the UI and the bot. Never mutate here.

/** Partying: nothing can be done. */
export const isPartying = (s: GameState) => s.enjoy.stage === "active";

export function priceOf(s: GameState, item: OrderItem): number {
  return Math.round(ORDERS[item].cost * levelOf(s).priceScale * mod(s, "price", item));
}

export function isOrderOnTheWay(s: GameState, item: OrderItem): boolean {
  return s.orders.some((o) => o.item === item);
}

/** Highest combo tier reached by this count, or null below the first tier. */
export function comboTier(count: number): (typeof COMBO)[number] | null {
  return COMBO.find((t) => count >= t.at) ?? null;
}

/**
 * Panels with a task, closest deadline first (time left on the panel clock). Drives the Tab key
 * ("jump to what's urgent") and the warning marker on tiles.
 */
export function byUrgency(s: GameState): PanelId[] {
  const left = (id: PanelId) => {
    const ps = s.panels[id]!;
    return ps.deadlineMs - ps.elapsedMs;
  };
  return s.panelOrder.filter((id) => s.panels[id]?.task != null).sort((a, b) => left(a) - left(b));
}

/** Where Tab goes: the most urgent panel that isn't the one you're on. Null when nothing else has a task. */
export function nextUrgent(s: GameState): PanelId | null {
  return byUrgency(s).find((id) => id !== s.focus) ?? null;
}
