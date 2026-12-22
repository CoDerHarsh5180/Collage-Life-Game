import { BUFFS, MAX_ENERGY, MAX_HEARTS } from "./balance";
import type { BuffId, GameState } from "./types";

// Small state changes shared by several systems, so clamping rules live in one place.

export function addEnergy(s: GameState, amount: number): void {
  s.energy = Math.max(0, Math.min(MAX_ENERGY, s.energy + amount));
}

export function addHearts(s: GameState, amount: number): void {
  s.hearts = Math.max(0, Math.min(MAX_HEARTS, s.hearts + amount));
}

/** Starts a buff, or restarts its timer if it is already running. */
export function addBuff(s: GameState, id: BuffId): void {
  const msLeft = BUFFS[id].durationMs;
  const existing = s.buffs.find((b) => b.id === id);
  if (existing) existing.msLeft = msLeft;
  else s.buffs.push({ id, msLeft });
}
