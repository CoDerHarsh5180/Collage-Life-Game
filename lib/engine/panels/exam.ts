import { EXAM_QUESTIONS } from "../../content/exam";
import { PANEL_TUNING } from "../balance";
import { pick } from "../rng";
import { choiceIndex, type ChoiceTask } from "./choice";
import { key, type PanelSpec } from "./spec";

// Exam (Finals only): MCQ, press 1-4. A wrong option is crossed out and costs energy and the combo.
const T = PANEL_TUNING.exam;

export interface ExamTask extends ChoiceTask {
  kind: "exam";
  answer: number;
}

export const exam: PanelSpec<ExamTask> = {
  id: "exam",
  makeTask(ctx) {
    const q = pick(ctx.rng, EXAM_QUESTIONS);
    return { kind: "exam", prompt: q.q, options: [...q.options], answer: q.answer, tried: [] };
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
