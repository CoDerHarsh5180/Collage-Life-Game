import { PANEL_TUNING } from "../balance";
import { randInt } from "../rng";
import { key, type PanelSpec } from "./spec";

// Roll call: numbers count up; press "Present!" while YOUR number is being called.
const T = PANEL_TUNING.attendance;

export interface AttendanceTask {
  roll: number;   // your roll number
  start: number;  // first number the prof calls
}

/** The number being called right now (derived from the panel clock, never stored). */
export function calledNumber(task: AttendanceTask, elapsedMs: number): number {
  return Math.min(task.roll, task.start + Math.floor(elapsedMs / T.stepMs));
}

const isPresentPress = (a: Parameters<PanelSpec<AttendanceTask>["input"]>[1]) =>
  (a.type === "key" && a.key === "Enter") || (a.type === "button" && a.id === "present");

export const attendance: PanelSpec<AttendanceTask> = {
  id: "attendance",
  makeTask(ctx) {
    const roll = randInt(ctx.rng, 10, 69);
    return { roll, start: roll - randInt(ctx.rng, T.leadMin, T.leadMax) };
  },
  deadlineMs: (task) => (task.roll - task.start) * T.stepMs + T.windowMs,
  input(task, action, ctx) {
    if (!isPresentPress(action)) return { task, outcome: "ignored" };
    return { task, outcome: calledNumber(task, ctx.elapsedMs) === task.roll ? "done" : "wrong" };
  },
  bot: (task, ctx) => (calledNumber(task, ctx.elapsedMs) === task.roll ? key("Enter") : null),
};
