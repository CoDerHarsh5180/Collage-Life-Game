import { LAB_EASY, LAB_HARD, LAB_SHOWN, LAB_SYMBOLS } from "../../content/lab";
import { PANEL_TUNING } from "../balance";
import { pick } from "../rng";
import { choiceIndex, shuffled, type ChoiceTask } from "./choice";
import { key, type PanelSpec } from "./spec";

// Lab: a row of icons following a pattern, then "?". Press 1-5 for the icon that comes next.
// A wrong icon is crossed out.
const T = PANEL_TUNING.lab;
const OPTIONS = 5;

export interface LabTask extends ChoiceTask {
  kind: "lab";
  answer: number;
}

export const lab: PanelSpec<LabTask> = {
  id: "lab",
  makeTask(ctx) {
    // Hard patterns in Finals; the Study group perk ("difficulty" < 1) keeps them easy.
    const hard = ctx.level.id * ctx.mod("difficulty") >= T.hardFromLevel;
    const pattern = pick(ctx.rng, hard ? LAB_HARD : LAB_EASY);
    const letters = [...new Set(pattern)];
    const icons = shuffled(ctx.rng, LAB_SYMBOLS);
    const iconOf = (letter: string) => icons[letters.indexOf(letter)];
    const shown = Array.from({ length: LAB_SHOWN }, (_, i) => iconOf(pattern[i % pattern.length]));
    const next = iconOf(pattern[LAB_SHOWN % pattern.length]);
    // The pattern's own icons are the tempting wrong answers; unused icons fill the rest.
    const options = shuffled(ctx.rng, icons.slice(0, OPTIONS));
    return { kind: "lab", prompt: `${shown.join(" ")} ?`, options, answer: options.indexOf(next), tried: [] };
  },
  deadlineMs: () => T.deadlineMs,
  input(task, action) {
    const i = choiceIndex(action, task.options.length);
    if (i === null || task.tried.includes(i)) return { task, outcome: "ignored" };
    if (i === task.answer) return { task, outcome: "done" };
    return { task: { ...task, tried: [...task.tried, i] }, outcome: "wrong" };
  },
  bot: (task) => key(String(task.answer + 1)),
};
