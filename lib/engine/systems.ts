import { BREAK, ENJOY, ORDERS } from "./balance";
import type { Ctx } from "./context";
import { addBuff, addEnergy } from "./mutations";
import { tickPanel } from "./panels/runner";
import { pick } from "./rng";
import { isPartying } from "./selectors";
import type { GameState } from "./types";

/**
 * A system advances one part of the game by dt while playing. Systems run in the order of SYSTEMS.
 * They mutate the step's working copy (see step() in game.ts) and report what happened with ctx.emit.
 * New mechanic that runs over time = write a system and add it to the list.
 */
export type System = (s: GameState, dt: number, ctx: Ctx) => void;

const clock: System = (s, dt) => {
  if (!s.practice) { // the tutorial tour doesn't use up the level
    s.elapsedMs += dt;
    s.timeLeftMs = Math.max(0, s.timeLeftMs - dt);
  }
  s.refocusMs = Math.max(0, s.refocusMs - dt);
};

const breakSystem: System = (s, dt, ctx) => {
  if (s.breakDown && !isPartying(s)) {
    s.breakHeldMs += dt;
    if (!s.onBreak && s.breakHeldMs >= BREAK.holdMs) {
      s.onBreak = true;
      ctx.emit({ type: "breakStart" });
    }
  } else if (s.onBreak || s.breakHeldMs > 0) {
    if (s.onBreak) ctx.emit({ type: "breakEnd" });
    s.onBreak = false;
    s.breakHeldMs = 0;
  }
  if (s.onBreak) {
    s.stats.breakMs += dt;
    addEnergy(s, (BREAK.energyPerSec * dt) / 1000);
  }
};

const energySystem: System = (s, dt, ctx) => {
  if (s.onBreak || s.practice) return;
  const drain = ctx.level.energyDrain * s.panelOrder.length * ctx.mod("energyDrain");
  addEnergy(s, (-drain * dt) / 1000);
};

const enjoySystem: System = (s, dt, ctx) => {
  const e = s.enjoy;
  if (e.stage === "none") {
    const next = e.schedule[0];
    if (next === undefined || s.elapsedMs < next) return;
    if (s.timeLeftMs < ENJOY.noSpawnEndMs) {
      e.schedule.shift(); // too late in the level: skip it
      return;
    }
    if (s.orders.length > 0) return; // wait until deliveries are done
    e.schedule.shift();
    e.stage = "invite";
    e.kind = pick(ctx.rng, ENJOY.kinds);
    e.msLeft = ENJOY.inviteMs;
    ctx.emit({ type: "invite", kind: e.kind });
    return;
  }
  e.msLeft -= dt;
  if (e.msLeft > 0 || e.kind === null) return;
  if (e.stage === "invite") {
    declineInvite(s, ctx);
  } else if (e.stage === "prep") {
    e.stage = "active";
    e.msLeft = ENJOY.activeMs;
    s.onBreak = false;
    s.breakDown = false;
    s.breakHeldMs = 0;
    ctx.emit({ type: "enjoyStart", kind: e.kind });
  } else if (e.stage === "active") {
    addEnergy(s, ENJOY.energyGain);
    addBuff(s, "afterglow");
    s.stats.enjoyed++;
    ctx.emit({ type: "enjoyEnd", kind: e.kind, energy: ENJOY.energyGain });
    e.stage = "none";
    e.kind = null;
  }
};

export function declineInvite(s: GameState, ctx: Ctx): void {
  const kind = s.enjoy.kind;
  if (kind === null) return;
  addEnergy(s, -ENJOY.declineEnergy);
  s.stats.declined++;
  ctx.emit({ type: "declined", kind });
  s.enjoy.stage = "none";
  s.enjoy.kind = null;
}

const ordersSystem: System = (s, dt, ctx) => {
  for (const o of s.orders) o.arrivesInMs -= dt;
  const arrived = s.orders.filter((o) => o.arrivesInMs <= 0);
  s.orders = s.orders.filter((o) => o.arrivesInMs > 0);
  for (const o of arrived) deliver(s, o.item, ctx);
};

export function deliver(s: GameState, item: keyof typeof ORDERS, ctx: Ctx): void {
  addEnergy(s, ORDERS[item].energy);
  ctx.emit({ type: "orderArrived", item, energy: ORDERS[item].energy });
}

const buffsSystem: System = (s, dt) => {
  for (const b of s.buffs) b.msLeft -= dt;
  s.buffs = s.buffs.filter((b) => b.msLeft > 0);
};

const panelsSystem: System = (s, dt, ctx) => {
  for (const id of s.panelOrder) {
    const ps = s.panels[id];
    if (ps) tickPanel(id, ps, dt, ctx);
  }
};

export const SYSTEMS: System[] = [
  clock,
  breakSystem,
  enjoySystem,
  ordersSystem,
  buffsSystem,
  panelsSystem,
  energySystem,
];
