import { COINS, GOOD_REPLY_ENERGY, MISS, WRONG } from "./balance";
import type { Ctx } from "./context";
import { addEnergy, addHearts } from "./mutations";
import { comboTier } from "./selectors";
import type { GameEvent, GameState } from "./types";

/**
 * Reactors respond to events: "a task was done" -> economy pays coins, "a task was missed" -> health
 * takes a heart. Systems don't know about coins or hearts; they only emit events.
 * New consequence of something = a new reactor (or a few lines in one), no system changes.
 */
export type Reactor = (s: GameState, e: GameEvent, ctx: Ctx) => void;

function breakCombo(s: GameState, ctx: Ctx): void {
  if (s.combo > 0) ctx.emit({ type: "comboLost", count: s.combo });
  s.combo = 0;
}

const economy: Reactor = (s, e, ctx) => {
  if (e.type === "taskDone") {
    s.combo++;
    s.bestCombo = Math.max(s.bestCombo, s.combo);
    s.stats.done++;
    const tier = comboTier(s.combo);
    const coins = Math.round(
      (COINS.base + COINS.early * e.timeLeftFrac) * (tier?.mult ?? 1) * ctx.mod("coinMult", e.panel),
    );
    s.coins += coins;
    s.aura += coins;
    ctx.emit({ type: "coins", amount: coins, panel: e.panel });
    if (tier && s.combo === tier.at) ctx.emit({ type: "combo", count: s.combo, label: tier.label });
  }
  if (e.type === "taskMissed") {
    s.stats.missed++;
    breakCombo(s, ctx);
  }
  if (e.type === "wrongInput" && WRONG[e.panel].breaksCombo) breakCombo(s, ctx);
};

const health: Reactor = (s, e, ctx) => {
  if (s.practice && (e.type === "taskMissed" || e.type === "wrongInput")) return; // tutorial: mistakes are free
  if (e.type === "taskMissed") {
    if (MISS.cost[e.panel] === "heart") {
      addHearts(s, -1);
      addEnergy(s, -MISS.energyOnHeartMiss);
      ctx.emit({ type: "heartLost" });
    } else {
      addEnergy(s, -MISS.energyOnSocialMiss);
    }
  }
  if (e.type === "wrongInput") addEnergy(s, -WRONG[e.panel].energy);
  if (e.type === "taskDone" && e.quality === "good") addEnergy(s, GOOD_REPLY_ENERGY);
};

export const REACTORS: Reactor[] = [economy, health];
