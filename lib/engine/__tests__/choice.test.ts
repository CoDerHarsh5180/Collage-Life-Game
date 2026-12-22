import { describe, expect, it } from "vitest";
import { GOOD_REPLY_ENERGY } from "../balance";
import { step } from "../game";
import { choiceIndex } from "../panels/choice";
import type { ExamTask } from "../panels/exam";
import type { LabTask } from "../panels/lab";
import type { PhoneTask } from "../panels/phone";
import type { GameState, PanelId } from "../types";
import { eventsOf, playing, runUntil } from "./helpers";

// Phone, Lab and Exam: the ChoicePanel mini-games.

/** Plays until `panel` has a task, then focuses it and waits out the refocus delay. */
function withTask(levelId: number, panel: PanelId): GameState {
  let s = runUntil(playing(levelId), (st) => st.panels[panel]?.task != null);
  s = step(s, 0, [{ type: "focus", panel }]);
  return { ...s, refocusMs: 0 };
}

const press = (s: GameState, key: string) => step(s, 0, [{ type: "panel", action: { type: "key", key } }]);

describe("choice panels", () => {
  it("maps keys 1-n and buttons choice:i to option indexes", () => {
    expect(choiceIndex({ type: "key", key: "1" }, 3)).toBe(0);
    expect(choiceIndex({ type: "key", key: "3" }, 3)).toBe(2);
    expect(choiceIndex({ type: "key", key: "4" }, 3)).toBeNull();
    expect(choiceIndex({ type: "key", key: "0" }, 3)).toBeNull();
    expect(choiceIndex({ type: "key", key: "a" }, 3)).toBeNull();
    expect(choiceIndex({ type: "button", id: "choice:2" }, 3)).toBe(2);
  });

  it("phone: a good reply finishes the task and gives bonus energy", () => {
    const s = { ...withTask(3, "phone"), energy: 50 };
    const task = s.panels.phone!.task as PhoneTask;
    const after = press(s, String(task.qualities.indexOf("good") + 1));
    expect(after.panels.phone!.task).toBeNull();
    expect(after.energy).toBeCloseTo(50 + GOOD_REPLY_ENERGY, 0);
    expect(eventsOf(after, "taskDone").at(-1)).toMatchObject({ panel: "phone", quality: "good" });
  });

  it("phone: a cringe reply still counts as answered, but no bonus", () => {
    const s = { ...withTask(3, "phone"), energy: 50 };
    const task = s.panels.phone!.task as PhoneTask;
    const after = press(s, String(task.qualities.indexOf("cringe") + 1));
    expect(after.panels.phone!.task).toBeNull();
    expect(after.energy).toBeCloseTo(50, 0);
  });

  it("lab: the shown icons repeat a pattern and exactly one option continues it", () => {
    for (const level of [4, 5]) {
      const task = withTask(level, "lab").panels.lab!.task as LabTask;
      const shown = [...task.prompt.replace(/ \?$/, "").split(" ")];
      expect(shown).toHaveLength(6);
      expect(new Set(task.options).size).toBe(5);
      // Some period of 2-4 fits the row, and that same period gives the answer.
      const period = [2, 3, 4].find((p) => shown.every((x, i) => i < p || x === shown[i - p]))!;
      expect(period).toBeDefined();
      expect(task.options[task.answer]).toBe(shown[6 - period]);
    }
  });

  it("lab: a wrong icon is crossed out and the task stays; the next icon finishes it", () => {
    const s = withTask(4, "lab");
    const task = s.panels.lab!.task as LabTask;
    const wrong = task.answer === 0 ? 1 : 0;
    const afterWrong = press(s, String(wrong + 1));
    expect((afterWrong.panels.lab!.task as LabTask).tried).toEqual([wrong]);
    expect(eventsOf(afterWrong, "wrongInput")).toHaveLength(1);
    const pressedAgain = press(afterWrong, String(wrong + 1));
    expect(eventsOf(pressedAgain, "wrongInput")).toHaveLength(1); // no double penalty
    const done = press(pressedAgain, String(task.answer + 1));
    expect(done.panels.lab!.task).toBeNull();
  });

  it("exam: the right answer finishes the task", () => {
    const s = withTask(5, "exam");
    const task = s.panels.exam!.task as ExamTask;
    expect(task.options).toHaveLength(4);
    expect(press(s, String(task.answer + 1)).panels.exam!.task).toBeNull();
  });

  it("phone uses AI-written messages first, and drops malformed ones", () => {
    const good = { from: "Bot 🤖", text: "ai text", replies: [
      { text: "a", quality: "good" as const }, { text: "b", quality: "ok" as const }, { text: "c", quality: "cringe" as const },
    ] };
    const bad = { from: "Bot", text: "two replies only", replies: [{ text: "a", quality: "good" as const }, { text: "b", quality: "ok" as const }] };
    let s = step(playing(3), 0, [{ type: "addContent", phone: [bad, good] }]);
    expect(s.content.phone).toHaveLength(1);
    s = runUntil(s, (st) => st.panels.phone?.task != null);
    expect((s.panels.phone!.task as PhoneTask).prompt).toBe("ai text");
    expect(s.content.phone).toHaveLength(0); // used up; next one comes from the local list
  });
});
