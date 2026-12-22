import type { Ctx } from "../context";
import type { ModKey } from "../modifiers";
import type { AnswerQuality, LevelConfig, PanelAction, PanelId } from "../types";

/** What a panel sees. Narrower than the full Ctx on purpose: panels can't touch hearts, coins, etc. */
export interface PanelCtx {
  level: LevelConfig;
  rng: () => number;
  /** Modifier for this panel (scope = panel id). */
  mod(key: ModKey): number;
  /** Panel clock for the current task. */
  elapsedMs: number;
  /** AI-written content waiting to be used (see Ctx.take). */
  take: Ctx["take"];
}

/**
 * Result of a key or button press:
 * - ignored: not a key this panel uses
 * - progress: correct, task not finished yet
 * - wrong: a mistake (small penalty from WRONG in balance.ts)
 * - done: task finished (coins)
 * - fail: task lost right now (same as a missed deadline)
 */
export type InputOutcome = "ignored" | "progress" | "wrong" | "done" | "fail";

/**
 * A mini-game. Panels only describe their own task; the shared runner (runner.ts) handles deadlines,
 * gaps between tasks, misses, speed and modifiers. New mini-game = one file implementing this + one
 * line in registry.ts + its id in a level.
 */
export interface PanelSpec<T> {
  id: PanelId;
  makeTask(ctx: PanelCtx): T;
  /** Deadline of a task on the panel clock (before speed and modifiers, which scale the clock). */
  deadlineMs(task: T): number;
  /** `quality` (optional, with "done") rates the answer, e.g. a good phone reply gives bonus energy. */
  input(task: T, action: PanelAction, ctx: PanelCtx): { task: T; outcome: InputOutcome; quality?: AnswerQuality };
  /** The next correct action, or null to wait. Used by bot tests and could drive a demo mode. */
  bot(task: T, ctx: PanelCtx): PanelAction | null;
}

export const key = (k: string): PanelAction => ({ type: "key", key: k });
