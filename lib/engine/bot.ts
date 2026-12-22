import { mod } from "./modifiers";
import { getLevel } from "./levels";
import { getPanelSpec } from "./panels/registry";
import { urgency } from "./panels/runner";
import type { PanelCtx } from "./panels/spec";
import { isOrderOnTheWay, isPartying, priceOf } from "./selectors";
import type { Command, GameState, OrderItem, PanelAction, PanelId } from "./types";

/**
 * A "decent player": reacts at human speed, works on the most urgent panel, eats when tired,
 * takes breaks, goes to parties when nothing is burning. Bot tests use it to prove every level
 * can be won. It only sends Commands, exactly like the keyboard does.
 */
function panelCtxFor(s: GameState, id: PanelId): PanelCtx {
  const ps = s.panels[id]!;
  return { level: getLevel(s.levelId), rng: () => 0.5, mod: (k) => mod(s, k, id), elapsedMs: ps.elapsedMs, take: () => undefined };
}

function nextAction(s: GameState, id: PanelId): PanelAction | null {
  const ps = s.panels[id];
  if (!ps || ps.task === null) return null;
  return getPanelSpec(id).bot(ps.task, panelCtxFor(s, id));
}

const FOOD_PREFERENCE: OrderItem[] = ["maggi", "chai", "water"];

export function botDecide(s: GameState): Command[] {
  if (s.phase === "intro") return [{ type: "start" }];
  if (s.phase !== "playing" || isPartying(s)) return [];

  const maxUrgency = Math.max(0, ...s.panelOrder.map((id) => urgency(s.panels[id]!)));

  if (s.enjoy.stage === "invite") return [{ type: "invite", accept: maxUrgency < 0.5 }];

  if (s.breakDown) {
    return s.energy >= 70 || maxUrgency > 0.85 ? [{ type: "break", down: false }] : [];
  }

  if (s.energy < 45) {
    const level = getLevel(s.levelId);
    const item = FOOD_PREFERENCE.find(
      (i) => level.items.includes(i) && !isOrderOnTheWay(s, i) && s.coins >= priceOf(s, i),
    );
    if (item) return [{ type: "order", item }];
    if (s.energy < 25 && maxUrgency < 0.6) return [{ type: "break", down: true }];
  }

  // Most urgent panel that has something to do right now.
  const target = [...s.panelOrder]
    .sort((a, b) => urgency(s.panels[b]!) - urgency(s.panels[a]!))
    .find((id) => nextAction(s, id) !== null);
  if (!target) return [];
  if (target !== s.focus) return [{ type: "focus", panel: target }];
  if (s.refocusMs > 0) return [];
  const action = nextAction(s, target);
  return action ? [{ type: "panel", action }] : [];
}
