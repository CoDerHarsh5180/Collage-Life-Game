// Engine types. Pure TypeScript: no React, DOM, pixels or colors in lib/engine/.

export type PanelId = "attendance" | "writing" | "math" | "phone" | "body" | "wallet";

export type Phase = "intro" | "playing" | "paused" | "levelEnd" | "over" | "won";

export type PerkId = "coffee" | "dnd" | "studyGroup" | "sleep" | "planner";

export interface LevelConfig {
  id: number;
  name: string;          // shown on the level intro, e.g. "Orientation"
  durationMs: number;
  panels: PanelId[];     // open in this level, in slot order
  speed: number;         // multiplies every deadline drain
  burnoutRate: number;   // burnout per second per open panel while working
}

/** Something that happened, kept for the AI report card. */
export interface GameEvent {
  atMs: number;
  type: "taskDone" | "taskMissed" | "breakStart" | "breakEnd" | "switch" | "heartLost" | "levelUp";
  panel?: PanelId;
}

/** Context every panel gets on tick. */
export interface PanelCtx {
  level: LevelConfig;
  rng: () => number;
  perks: PerkId[];
}

/** Every mini-game implements this. One file per panel in lib/engine/panels/. */
export interface PanelDef<S> {
  id: PanelId;
  create(level: LevelConfig, rng: () => number): S;
  tick(s: S, dtMs: number, ctx: PanelCtx): { state: S; expired: boolean; completed: number };
  input(s: S, action: PanelAction, ctx: PanelCtx): { state: S; completed: number };
  /** 0..1, how close the current task is to expiring. Drives the red tint. */
  deadline(s: S): number;
}

/** A key or on-screen button pressed while a panel is focused. */
export type PanelAction =
  | { type: "key"; key: string }
  | { type: "button"; id: string };
