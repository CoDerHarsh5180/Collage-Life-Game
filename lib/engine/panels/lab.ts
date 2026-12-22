import { LAB_EASY, LAB_HARD } from "../../content/lab";
import { PANEL_TUNING } from "../balance";
import { pick } from "../rng";
import { choiceIndex, type ChoiceTask } from "./choice";
import { key, type PanelSpec } from "./spec";

// Lab: 5 lines of code, press the number of the line with the bug. A wrong line is crossed out.
const T = PANEL_TUNING.lab;

export interface LabTask extends ChoiceTask {
  kind: "lab";
  bug: number;
}

export const lab: PanelSpec<LabTask> = {
  id: "lab",
  makeTask(ctx) {
    // Hard snippets in Finals; the Study group perk ("difficulty" < 1) keeps them easy.
    const hard = ctx.level.id * ctx.mod("difficulty") >= T.hardFromLevel;
    const snippet = pick(ctx.rng, hard ? LAB_HARD : LAB_EASY);
    return { kind: "lab", prompt: "find the bug 🐛", options: [...snippet.lines], bug: snippet.bug, tried: [] };
  },
  deadlineMs: () => T.deadlineMs,
  input(task, action) {
    const i = choiceIndex(action, task.options.length);
    if (i === null || task.tried.includes(i)) return { task, outcome: "ignored" };
    if (i === task.bug) return { task, outcome: "done" };
    return { task: { ...task, tried: [...task.tried, i] }, outcome: "wrong" };
  },
  bot: (task) => key(String(task.bug + 1)),
};
