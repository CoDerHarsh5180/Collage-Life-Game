import { ASSIGNMENT_WORDS } from "../../content/words";
import { PANEL_TUNING } from "../balance";
import { pick } from "../rng";
import { key, type PanelSpec } from "./spec";

// Assignment: type the shown words. Each word submits itself when it matches.
const T = PANEL_TUNING.writing;

export interface WritingTask {
  words: string[];
  wordIndex: number;
  typed: string; // correct letters of the current word so far
}

export const writing: PanelSpec<WritingTask> = {
  id: "writing",
  makeTask(ctx) {
    const words: string[] = [];
    while (words.length < T.words) {
      const w = pick(ctx.rng, ASSIGNMENT_WORDS);
      if (!words.includes(w)) words.push(w);
    }
    return { words, wordIndex: 0, typed: "" };
  },
  deadlineMs: (task) => T.baseMs + T.perCharMs * task.words.join("").length,
  input(task, action) {
    if (action.type !== "key" || !/^[a-z]$/i.test(action.key)) return { task, outcome: "ignored" };
    const word = task.words[task.wordIndex];
    const letter = action.key.toLowerCase();
    if (word[task.typed.length] !== letter) return { task, outcome: "wrong" };

    const typed = task.typed + letter;
    if (typed !== word) return { task: { ...task, typed }, outcome: "progress" };
    const wordIndex = task.wordIndex + 1;
    const next = { ...task, wordIndex, typed: "" };
    return { task: next, outcome: wordIndex === task.words.length ? "done" : "progress" };
  },
  bot: (task) => key(task.words[task.wordIndex][task.typed.length]),
};
