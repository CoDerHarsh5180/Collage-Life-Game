import { PANEL_TUNING } from "../balance";
import { pick, randInt } from "../rng";
import type { PanelAction } from "../types";
import { key, type PanelSpec } from "./spec";

// Quick Maths: solve the sum, type the answer, Enter. A wrong answer clears the input.
const T = PANEL_TUNING.math;

export type MathOp = "+" | "-" | "×";

export interface MathTask {
  a: number;
  b: number;
  op: MathOp;
  answer: number;
  input: string;
}

/** On-screen numpad buttons ("digit:7", "enter", "backspace") behave like their keys. */
function toKey(action: PanelAction): string | null {
  if (action.type === "key") return action.key;
  if (action.id.startsWith("digit:")) return action.id.slice(6);
  if (action.id === "enter") return "Enter";
  if (action.id === "backspace") return "Backspace";
  return null;
}

export const math: PanelSpec<MathTask> = {
  id: "math",
  makeTask(ctx) {
    // Harder each level; the Study group perk lowers "difficulty" below 1.
    const size = Math.max(1, ctx.level.id * ctx.mod("difficulty"));
    const op = pick(ctx.rng, ["+", "-", "×"] as const);
    if (op === "×") {
      const a = randInt(ctx.rng, 2, Math.round(6 + size));
      const b = randInt(ctx.rng, 2, 9);
      return { a, b, op, answer: a * b, input: "" };
    }
    const max = Math.round(20 + size * 15);
    const a = randInt(ctx.rng, 5, max);
    const b = randInt(ctx.rng, 2, max);
    if (op === "+") return { a, b, op, answer: a + b, input: "" };
    const [hi, lo] = a >= b ? [a, b] : [b, a];
    return { a: hi, b: lo, op, answer: hi - lo, input: "" };
  },
  deadlineMs: () => T.deadlineMs,
  input(task, action) {
    const k = toKey(action);
    if (k === null) return { task, outcome: "ignored" };
    if (/^[0-9]$/.test(k)) {
      if (task.input.length >= 4) return { task, outcome: "ignored" };
      return { task: { ...task, input: task.input + k }, outcome: "progress" };
    }
    if (k === "Backspace") return { task: { ...task, input: task.input.slice(0, -1) }, outcome: "progress" };
    if (k === "Enter" && task.input) {
      return Number(task.input) === task.answer
        ? { task, outcome: "done" }
        : { task: { ...task, input: "" }, outcome: "wrong" };
    }
    return { task, outcome: "ignored" };
  },
  bot(task) {
    const answer = String(task.answer);
    if (task.input === answer) return key("Enter");
    if (!answer.startsWith(task.input)) return key("Backspace");
    return key(answer[task.input.length]);
  },
};
