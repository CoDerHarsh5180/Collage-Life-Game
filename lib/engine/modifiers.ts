import { BUFFS, ENJOY, PERKS } from "./balance";
import { endlessRamp } from "./custom";
import type { GameState } from "./types";

/**
 * Modifiers are how perks, buffs and events change the rules without touching the systems.
 * Systems ask `mod(state, key, scope)` and get the product of every matching modifier (1 if none).
 * A new perk or buff only declares modifiers in balance.ts.
 */
export type ModKey =
  | "panelSpeed"   // panel clock speed (lower = more time); scope: panel id
  | "coinMult"     // coins per task; scope: panel id
  | "energyDrain"  // passive energy drain
  | "price"        // shop price; scope: order item
  | "difficulty";  // task difficulty; scope: panel id

export interface Modifier {
  key: ModKey;
  value: number;
  scope?: string; // no scope = applies everywhere
}

export function activeModifiers(s: GameState): Modifier[] {
  const out: Modifier[] = [];
  for (const perk of s.perks) out.push(...(PERKS[perk].modifiers ?? []));
  for (const buff of s.buffs) out.push(...BUFFS[buff.id].modifiers);
  if (s.enjoy.stage === "active") out.push(...ENJOY.activeModifiers);
  const ramp = endlessRamp(s);
  if (ramp.speed !== 1) out.push({ key: "panelSpeed", value: ramp.speed });
  if (ramp.drain !== 1) out.push({ key: "energyDrain", value: ramp.drain });
  return out;
}

export function mod(s: GameState, key: ModKey, scope?: string): number {
  let value = 1;
  for (const m of activeModifiers(s)) {
    if (m.key === key && (m.scope === undefined || m.scope === scope)) value *= m.value;
  }
  return value;
}
