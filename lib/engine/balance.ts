import type { Modifier } from "./modifiers";
import type { BuffId, EnjoyKind, MissCost, OrderItem, PanelId, PerkId } from "./types";

// Every tuning number in one place. Change numbers here, never inside systems or panels.
// See docs/PLAN.md section 1.

export const START_HEARTS = 4;
export const MAX_HEARTS = 4;
export const MAX_ENERGY = 100;
export const LEVEL_START_MIN_ENERGY = 50; // "weekend" top-up between levels
export const LOG_LIMIT = 600;
/** Most AI phone messages kept waiting in the pool. */
export const CONTENT_POOL_MAX = 20;

/** Longest frame step; protects against lag spikes and background tabs. */
export const MAX_DT_MS = 100;
export const REFOCUS_MS = 250;
export const TASK_GAP_MS = 3_500;
export const FIRST_TASK_GAP_MS = 1_000;
/** Panels get their first task one after another, this far apart, so a level never opens with everything at once. */
export const FIRST_TASK_STAGGER_MS = 2_500;

/** Some panels rest longer between tasks (texts don't arrive every 2 s). Default TASK_GAP_MS. */
export const PANEL_GAP_MS: Partial<Record<PanelId, number>> = {
  phone: 9_000,
  lab: 6_000,
  exam: 5_000,
};
export const gapAfterTask = (id: PanelId) => PANEL_GAP_MS[id] ?? TASK_GAP_MS;

/** A good phone reply gives this much energy on top of the coins. */
export const GOOD_REPLY_ENERGY = 6;

export const BREAK = { holdMs: 300, energyPerSec: 8 };

/** What missing a task costs, per panel. */
export const MISS: { cost: Record<PanelId, MissCost>; energyOnHeartMiss: number; energyOnSocialMiss: number } = {
  cost: { attendance: "heart", writing: "heart", math: "heart", lab: "heart", exam: "heart", phone: "energy" },
  energyOnHeartMiss: 5,
  energyOnSocialMiss: 10,
};

/** A wrong key (e.g. "Present!" for someone else's roll number). Costs stop button spamming. */
export const WRONG: Record<PanelId, { energy: number; breaksCombo: boolean }> = {
  attendance: { energy: 4, breaksCombo: true },
  writing: { energy: 0, breaksCombo: false },
  math: { energy: 2, breaksCombo: false },
  phone: { energy: 0, breaksCombo: false },
  lab: { energy: 3, breaksCombo: true },
  exam: { energy: 3, breaksCombo: true },
};

/**
 * Per-panel tuning. effortMs = how long a decent player needs to finish one task, including the
 * switch to the panel. Used by the attention-load test, not by the game.
 */
export const PANEL_TUNING = {
  attendance: { stepMs: 1_200, windowMs: 3_000, leadMin: 5, leadMax: 8, effortMs: 900 },
  writing: { words: 2, baseMs: 10_000, perCharMs: 900, effortMs: 3_200 },
  math: { deadlineMs: 18_000, effortMs: 2_600 },
  phone: { deadlineMs: 15_000, effortMs: 1_500 },
  lab: { deadlineMs: 22_000, effortMs: 3_000, hardFromLevel: 5 },
  exam: { deadlineMs: 18_000, effortMs: 2_500 },
} as const;

/** Coins = (base + early × fraction of deadline left) × combo × modifiers. */
export const COINS = { base: 5, early: 5 };
export const COMBO = [
  { at: 10, mult: 1.5, label: "ABSOLUTE CINEMA 🎬" },
  { at: 5, mult: 1.25, label: "LOCKED IN 🔒" },
] as const;

export const ORDERS: Record<OrderItem, { name: string; cost: number; energy: number; deliveryMs: number }> = {
  water: { name: "💧 Water", cost: 4, energy: 6, deliveryMs: 0 },
  chai: { name: "☕ Cutting chai", cost: 10, energy: 15, deliveryMs: 0 },
  maggi: { name: "🍜 Maggi", cost: 20, energy: 35, deliveryMs: 5_000 },
  pizza: { name: "🍕 Midnight pizza", cost: 40, energy: 70, deliveryMs: 8_000 },
};

export const ENJOY = {
  inviteMs: 6_000,
  prepMs: 3_000,
  activeMs: 7_000,
  energyGain: 45,
  declineEnergy: 5,
  noSpawnStartMs: 10_000,
  noSpawnEndMs: 15_000,
  minGapMs: 20_000,
  kinds: ["freshers", "djNight", "birthday", "cricket", "movie", "fest"] as EnjoyKind[],
  /** While partying: panel clocks at half speed, no energy drain. */
  activeModifiers: [
    { key: "panelSpeed", value: 0.5 },
    { key: "energyDrain", value: 0 },
  ] as Modifier[],
};

/** Timed effects. Add a buff = add an entry here (and an id in types.ts). */
export const BUFFS: Record<BuffId, { durationMs: number; modifiers: Modifier[] }> = {
  afterglow: { durationMs: 15_000, modifiers: [{ key: "coinMult", value: 1.5 }] },
};

/** Level-end shop. Add a perk = add an entry here (and an id in types.ts). */
export const PERKS: Record<
  PerkId,
  { name: string; cost: number; repeatable: boolean; modifiers?: Modifier[]; instant?: { hearts?: number } }
> = {
  medCert: { name: "😷 Medical certificate", cost: 120, repeatable: true, instant: { hearts: 1 } },
  planner: { name: "📅 Planner", cost: 80, repeatable: false, modifiers: [{ key: "panelSpeed", value: 1 / 1.15 }] },
  headphones: {
    name: "🎧 Noise-cancelling headphones", cost: 60, repeatable: false,
    modifiers: [{ key: "panelSpeed", value: 1 / 1.3, scope: "phone" }],
  },
  studyGroup: {
    name: "👥 Study group", cost: 60, repeatable: false,
    modifiers: [{ key: "difficulty", value: 0.7, scope: "math" }, { key: "difficulty", value: 0.7, scope: "lab" }],
  },
  chaiSub: { name: "🫖 Chai subscription", cost: 40, repeatable: false, modifiers: [{ key: "price", value: 0.5, scope: "chai" }] },
};

/** Level design rule: sum of effort / (deadline + gap) over open panels must stay at or under this. */
export const MAX_ATTENTION_LOAD = 0.5;
