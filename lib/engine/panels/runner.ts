import { FIRST_TASK_GAP_MS, gapAfterTask } from "../balance";
import type { Ctx } from "../context";
import type { AnswerQuality, PanelAction, PanelId, PanelState } from "../types";
import { getPanelSpec } from "./registry";
import type { InputOutcome, PanelCtx } from "./spec";

// The shared lifecycle of every panel: spawn task -> clock runs -> done / missed -> gap -> spawn.
// Panels never handle deadlines themselves.

export function newPanelState(): PanelState {
  return { task: null, elapsedMs: 0, deadlineMs: 1, gapMs: FIRST_TASK_GAP_MS, done: 0, missed: 0 };
}

export function panelCtx(id: PanelId, ps: PanelState, ctx: Ctx): PanelCtx {
  return { level: ctx.level, rng: ctx.rng, mod: (key) => ctx.mod(key, id), elapsedMs: ps.elapsedMs, take: ctx.take };
}

/** How fast this panel's clock runs: level speed × modifiers (planner, partying, headphones...). */
export function clockSpeed(id: PanelId, ctx: Ctx): number {
  return ctx.level.speed * ctx.mod("panelSpeed", id);
}

function endTask(id: PanelId, ps: PanelState, ctx: Ctx, result: "done" | "missed", quality?: AnswerQuality): void {
  if (result === "done") {
    ps.done++;
    const timeLeftFrac = Math.max(0, 1 - ps.elapsedMs / ps.deadlineMs);
    ctx.emit({ type: "taskDone", panel: id, timeLeftFrac, ...(quality ? { quality } : {}) });
  } else {
    ps.missed++;
    ctx.emit({ type: "taskMissed", panel: id });
  }
  ps.task = null;
  ps.elapsedMs = 0;
  ps.gapMs = gapAfterTask(id) * ctx.level.gapScale;
}

export function tickPanel(id: PanelId, ps: PanelState, dt: number, ctx: Ctx): void {
  const spec = getPanelSpec(id);
  if (ps.task === null) {
    ps.gapMs -= dt;
    if (ps.gapMs > 0) return;
    ps.elapsedMs = 0;
    ps.task = spec.makeTask(panelCtx(id, ps, ctx));
    ps.deadlineMs = spec.deadlineMs(ps.task);
    ctx.emit({ type: "taskSpawned", panel: id });
    return;
  }
  ps.elapsedMs += dt * clockSpeed(id, ctx);
  if (ps.elapsedMs >= ps.deadlineMs) endTask(id, ps, ctx, "missed");
}

export function inputPanel(id: PanelId, ps: PanelState, action: PanelAction, ctx: Ctx): InputOutcome {
  if (ps.task === null) return "ignored";
  const { task, outcome, quality } = getPanelSpec(id).input(ps.task, action, panelCtx(id, ps, ctx));
  ps.task = task;
  if (outcome === "done") endTask(id, ps, ctx, "done", quality);
  else if (outcome === "fail") endTask(id, ps, ctx, "missed");
  else if (outcome === "wrong") ctx.emit({ type: "wrongInput", panel: id });
  return outcome;
}

/** 0..1, how close the current task is to its deadline. 0 when there is no task. Drives the red tint. */
export function urgency(ps: PanelState): number {
  return ps.task === null ? 0 : Math.min(1, ps.elapsedMs / ps.deadlineMs);
}
