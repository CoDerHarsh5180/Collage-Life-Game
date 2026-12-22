import { PHONE_MESSAGES } from "../../content/phone";
import { PANEL_TUNING } from "../balance";
import { pick } from "../rng";
import type { AnswerQuality } from "../types";
import { choiceIndex, shuffled, type ChoiceTask } from "./choice";
import { key, type PanelSpec } from "./spec";

// Phone: someone texts, pick 1 of 3 replies. Any reply counts (you didn't leave them on read);
// a good one gives bonus energy. Ignoring it costs energy, not a heart.
const T = PANEL_TUNING.phone;

export interface PhoneTask extends ChoiceTask {
  kind: "phone";
  qualities: AnswerQuality[];
}

export const phone: PanelSpec<PhoneTask> = {
  id: "phone",
  makeTask(ctx) {
    const msg = ctx.take("phone") ?? pick(ctx.rng, PHONE_MESSAGES);
    const replies = shuffled(ctx.rng, msg.replies);
    return {
      kind: "phone", from: msg.from, prompt: msg.text, tried: [],
      options: replies.map((r) => r.text), qualities: replies.map((r) => r.quality),
    };
  },
  deadlineMs: () => T.deadlineMs,
  input(task, action) {
    const i = choiceIndex(action, task.options.length);
    if (i === null) return { task, outcome: "ignored" };
    return { task, outcome: "done", quality: task.qualities[i] };
  },
  bot: (task) => key(String(task.qualities.indexOf("good") + 1)),
};
