// Engine types. Pure TypeScript: no React, DOM, pixels or colors anywhere in lib/engine/.
import type { PhoneMessage } from "../content/phone";

export type PanelId = "attendance" | "writing" | "math" | "phone" | "lab" | "exam";

/** What a missed task costs: academics cost a heart, social misses cost energy. */
export type MissCost = "heart" | "energy";

/** Custom game (menu "Custom game"): the player picks the tasks, length and difficulty. */
export type Difficulty = "easy" | "medium" | "hard";
export interface CustomSettings {
  panels: PanelId[];        // 2..6, in slot order
  minutes: number | null;   // null = endless (gets harder every minute)
  difficulty: Difficulty;
  parties: boolean;
  /** Started from "Play ranked" (only allowed online). Custom games never set it, whatever their settings. */
  ranked?: boolean;
}

export type Phase = "intro" | "playing" | "paused" | "shop" | "over" | "won";

export type OverReason = "hearts" | "energy";

export type PerkId = "medCert" | "planner" | "headphones" | "studyGroup" | "chaiSub";

export type OrderItem = "water" | "chai" | "maggi" | "pizza";

export type EnjoyKind = "freshers" | "djNight" | "birthday" | "cricket" | "movie" | "fest";

export type BuffId = "afterglow";

export type Dir = "up" | "down" | "left" | "right";

/** How good a choice was (phone replies). A good one gives bonus energy. */
export type AnswerQuality = "good" | "ok" | "cringe";

export interface LevelConfig {
  id: number;
  name: string;          // shown on the level intro, e.g. "Orientation"
  durationMs: number;
  panels: PanelId[];     // open in this level, in slot order (max 5)
  speed: number;         // multiplies every panel clock
  gapScale: number;      // multiplies the rest between tasks (more panels open = each one comes less often)
  energyDrain: number;   // energy lost per second per open panel (0 = tutorial)
  enjoyEvents: number;   // how many invites spawn in this level
  priceScale: number;    // shop prices multiplier ("inflation")
  items: OrderItem[];    // what the hub shop sells in this level
}

// ---------------------------------------------------------------------------
// Commands: the ONLY way the outside world changes the game (keyboard, mouse, bot, tests).
// ---------------------------------------------------------------------------

/** A key or on-screen button pressed while a panel is focused. */
export type PanelAction = { type: "key"; key: string } | { type: "button"; id: string };

export type Command =
  | { type: "start" }                          // intro -> playing
  | { type: "pause" }
  | { type: "resume" }
  | { type: "focus"; panel: PanelId }          // click on a tile
  | { type: "focusMove"; dir: Dir }            // arrow keys
  | { type: "panel"; action: PanelAction }     // goes to the focused panel only
  | { type: "break"; down: boolean }           // Space / Break button pressed or released
  | { type: "order"; item: OrderItem }
  | { type: "invite"; accept: boolean }
  | { type: "buyPerk"; perk: PerkId }          // level-end shop
  | { type: "continue" }                        // shop -> next level intro
  | { type: "addContent"; phone: PhoneMessage[] } // fresh AI-written content (any phase)
  | { type: "practice"; on: boolean };         // tutorial tour on / off

// ---------------------------------------------------------------------------
// Events: what happened. Reactors (economy, health, ...) and the UI (popups, sounds) listen to these.
// ---------------------------------------------------------------------------

export type GameEvent =
  | { type: "taskSpawned"; panel: PanelId }
  | { type: "taskDone"; panel: PanelId; timeLeftFrac: number; quality?: AnswerQuality }
  | { type: "taskMissed"; panel: PanelId }
  | { type: "wrongInput"; panel: PanelId }
  | { type: "inputBlocked"; reason: "refocusing" | "onBreak" | "partying" }
  | { type: "coins"; amount: number; panel?: PanelId }
  | { type: "combo"; count: number; label: string }
  | { type: "comboLost"; count: number }
  | { type: "heartLost" }
  | { type: "heartGained" }
  | { type: "focus"; panel: PanelId }
  | { type: "breakStart" }
  | { type: "breakEnd" }
  | { type: "orderPlaced"; item: OrderItem; price: number }
  | { type: "orderArrived"; item: OrderItem; energy: number }
  | { type: "orderRefused"; item: OrderItem; reason: "broke" | "onTheWay" | "unavailable" }
  | { type: "invite"; kind: EnjoyKind }
  | { type: "enjoyStart"; kind: EnjoyKind }
  | { type: "enjoyEnd"; kind: EnjoyKind; energy: number }
  | { type: "declined"; kind: EnjoyKind }
  | { type: "perkBought"; perk: PerkId }
  | { type: "perkRefused"; perk: PerkId; reason: "broke" | "maxed" | "owned" }
  | { type: "levelStart"; level: number }
  | { type: "levelEnd"; level: number }
  | { type: "gameOver"; reason: OverReason }
  | { type: "won" };

export type LoggedEvent = GameEvent & { atMs: number; level: number };

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

/** Generic state every panel has. The task itself is owned by the panel's spec. */
export interface PanelState {
  task: unknown | null;
  elapsedMs: number;   // panel clock for the current task (scaled by speed and modifiers)
  deadlineMs: number;  // when elapsedMs reaches this, the task is missed
  gapMs: number;       // pause before the next task spawns
  done: number;
  missed: number;
}

export interface Order {
  item: OrderItem;
  arrivesInMs: number;
}

export interface Buff {
  id: BuffId;
  msLeft: number;
}

export type EnjoyStage = "none" | "invite" | "prep" | "active";

export interface EnjoyState {
  stage: EnjoyStage;
  kind: EnjoyKind | null;
  msLeft: number;
  schedule: number[]; // level-elapsed times (ms) at which invites appear
}

export interface Stats {
  done: number;
  missed: number;
  enjoyed: number;
  declined: number;
  orders: number;
  breakMs: number;
}

/** Extra content (from the AI) that panels use before their local lists. Taken oldest first. */
export interface ContentPool {
  phone: PhoneMessage[];
}

export interface GameState {
  phase: Phase;
  overReason: OverReason | null;
  levelId: number;     // 0 in a custom game
  /** Set in a custom game: the settings and the level built from them (used instead of LEVELS). */
  custom: { settings: CustomSettings; level: LevelConfig } | null;
  elapsedMs: number;   // in this level
  timeLeftMs: number;
  hearts: number;
  energy: number;
  coins: number;
  aura: number;        // score: all coins ever earned
  combo: number;
  bestCombo: number;
  focus: PanelId;
  refocusMs: number;
  breakDown: boolean;  // Space / Break button is held
  breakHeldMs: number;
  onBreak: boolean;
  /** Tutorial tour: the level clock waits and misses cost nothing, while the player learns the keys. */
  practice: boolean;
  panelOrder: PanelId[];
  panels: Partial<Record<PanelId, PanelState>>;
  orders: Order[];
  buffs: Buff[];
  enjoy: EnjoyState;
  perks: PerkId[];
  content: ContentPool;
  stats: Stats;
  rngState: number;
  events: LoggedEvent[]; // events from the last step only (for UI popups and sounds)
  log: LoggedEvent[];    // whole run (for the report card), capped
}
