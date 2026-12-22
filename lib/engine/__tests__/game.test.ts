import { describe, expect, it } from "vitest";
import {
  BREAK, ENJOY, FIRST_TASK_GAP_MS, FIRST_TASK_STAGGER_MS, LEVEL_START_MIN_ENERGY, MAX_DT_MS, ORDERS, REFOCUS_MS, START_HEARTS,
} from "../balance";
import { createGame, step } from "../game";
import { neighborSlot } from "../layout";
import { mod } from "../modifiers";
import { calledNumber, type AttendanceTask } from "../panels/attendance";
import type { WritingTask } from "../panels/writing";
import type { GameState } from "../types";
import { byUrgency, nextUrgent } from "../selectors";
import { eventsOf, playing, run, runUntil } from "./helpers";

/** By then both level 1 panels have their first task (they spawn one after another). */
const ALL_SPAWNED_MS = FIRST_TASK_GAP_MS + FIRST_TASK_STAGGER_MS + 100;

const writingTask = (s: GameState) => s.panels.writing!.task as WritingTask | null;
const attendanceTask = (s: GameState) => s.panels.attendance!.task as AttendanceTask | null;

/** Focus the writing panel, wait out the refocus, then type the whole task. */
function finishWriting(s: GameState): GameState {
  let state = run(s, REFOCUS_MS + 50, [{ type: "focus", panel: "writing" }]);
  const task = writingTask(state)!;
  for (const ch of task.words.join("")) state = step(state, 0, [{ type: "panel", action: { type: "key", key: ch } }]);
  return state;
}

describe("phases and commands", () => {
  it("starts in intro and ignores game commands until started", () => {
    const s = createGame({ seed: 1 });
    expect(s.phase).toBe("intro");
    const after = step({ ...s, coins: 100 }, 16, [{ type: "order", item: "chai" }]);
    expect(after.coins).toBe(100);
    expect(step(s, 16, [{ type: "start" }]).phase).toBe("playing");
  });

  it("pause stops time, resume continues", () => {
    const s = run(playing(), 500, [{ type: "pause" }]);
    expect(s.phase).toBe("paused");
    expect(s.elapsedMs).toBe(0);
    expect(run(s, 500, [{ type: "resume" }]).elapsedMs).toBe(500);
  });

  it("clamps huge frame times (lag spikes, background tabs)", () => {
    expect(step(playing(), 10_000).elapsedMs).toBe(MAX_DT_MS);
  });

  it("is deterministic: same seed and commands give the same game", () => {
    const a = run(playing(1, 99), 20_000);
    const b = run(playing(1, 99), 20_000);
    expect(a).toEqual(b);
  });
});

describe("tasks, coins and hearts", () => {
  it("spawns a task on every panel after the first gap", () => {
    const s = run(playing(), ALL_SPAWNED_MS);
    expect(writingTask(s)).not.toBeNull();
    expect(attendanceTask(s)).not.toBeNull();
  });

  it("a missed academic task costs a heart and some energy", () => {
    const s = runUntil(playing(), (st) => eventsOf(st, "taskMissed").length > 0);
    expect(s.hearts).toBe(START_HEARTS - 1);
    expect(s.energy).toBe(95);
  });

  it("finishing early pays more coins than finishing late", () => {
    const early = finishWriting(run(playing(1, 5), ALL_SPAWNED_MS));
    const lateStart = runUntil(run(playing(1, 5), ALL_SPAWNED_MS), (st) => {
      const ps = st.panels.writing!;
      return ps.elapsedMs / ps.deadlineMs > 0.8;
    });
    const late = finishWriting(lateStart);
    const coins = (s: GameState) => eventsOf(s, "coins").at(-1)!.type === "coins" && (eventsOf(s, "coins").at(-1) as { amount: number }).amount;
    expect(coins(early)).toBeGreaterThan(coins(late) as number);
    expect(early.combo).toBe(1);
  });

  it("pressing Present for someone else's number is a wrong input, not a miss", () => {
    const s = run(playing(), ALL_SPAWNED_MS, []);
    const after = step(s, 0, [{ type: "panel", action: { type: "key", key: "Enter" } }]);
    expect(eventsOf(after, "wrongInput")).toHaveLength(1);
    expect(after.hearts).toBe(START_HEARTS);
    expect(after.energy).toBe(96);
  });

  it("pressing Present when your number is called completes the task", () => {
    let s = run(playing(), ALL_SPAWNED_MS);
    s = runUntil(s, (st) => {
      const t = attendanceTask(st);
      return t !== null && calledNumber(t, st.panels.attendance!.elapsedMs) === t.roll;
    });
    s = step(s, 0, [{ type: "panel", action: { type: "button", id: "present" } }]);
    expect(eventsOf(s, "taskDone")).toHaveLength(1);
    expect(s.coins).toBeGreaterThan(0);
  });

  it("input is blocked while refocusing on a new panel", () => {
    const s = run(playing(), ALL_SPAWNED_MS);
    const after = step(s, 0, [{ type: "focus", panel: "writing" }, { type: "panel", action: { type: "key", key: "a" } }]);
    expect(eventsOf(after, "inputBlocked")).toHaveLength(1);
  });

  it("losing the last heart ends the game", () => {
    const s = runUntil({ ...playing(), hearts: 1 }, (st) => st.phase !== "playing");
    expect(s.phase).toBe("over");
    expect(s.overReason).toBe("hearts");
  });

  it("running out of energy ends the game", () => {
    const s = runUntil({ ...playing(2), energy: 1 }, (st) => st.phase !== "playing");
    expect(s.overReason).toBe("energy");
  });
});

describe("practice (tutorial tour)", () => {
  it("freezes the level clock and makes misses free, but tasks still run", () => {
    const start = step(playing(2), 0, [{ type: "practice", on: true }]);
    const s = run(start, 60_000);
    expect(s.timeLeftMs).toBe(start.timeLeftMs);
    expect(eventsOf(s, "taskMissed").length).toBeGreaterThan(0);
    expect(s.hearts).toBe(start.hearts);
    expect(s.energy).toBe(start.energy);
    expect(s.phase).toBe("playing");
    const after = run(step(s, 0, [{ type: "practice", on: false }]), 1_000);
    expect(after.timeLeftMs).toBeLessThan(start.timeLeftMs);
  });
});

describe("break", () => {
  it("needs a hold, recharges energy, and ends on release", () => {
    let s = { ...playing(2), energy: 50 };
    s = run(s, BREAK.holdMs - 100, [{ type: "break", down: true }]);
    expect(s.onBreak).toBe(false);
    s = run(s, 1_000);
    expect(s.onBreak).toBe(true);
    expect(s.energy).toBeGreaterThan(50);
    s = step(s, 16, [{ type: "break", down: false }]);
    expect(s.onBreak).toBe(false);
    expect(eventsOf(s, "breakEnd")).toHaveLength(1);
  });
});

describe("orders", () => {
  it("refuses when broke, delivers chai instantly, maggi after a delay, one at a time", () => {
    let s = { ...playing(2), energy: 40, coins: 0 };
    s = step(s, 0, [{ type: "order", item: "chai" }]);
    expect(eventsOf(s, "orderRefused")).toHaveLength(1);

    s = step({ ...s, coins: 100 }, 0, [{ type: "order", item: "chai" }]);
    expect(s.energy).toBeCloseTo(40 + ORDERS.chai.energy, 0);
    expect(s.coins).toBeLessThan(100);

    const before = s.energy;
    s = step(s, 0, [{ type: "order", item: "maggi" }, { type: "order", item: "maggi" }]);
    expect(eventsOf(s, "orderRefused").at(-1)).toMatchObject({ reason: "onTheWay" });
    s = run(s, ORDERS.maggi.deliveryMs + 100);
    expect(eventsOf(s, "orderArrived").map((e) => e.type === "orderArrived" && e.item)).toContain("maggi");
    expect(s.energy).toBeGreaterThan(before + 20);
  });
});

describe("enjoy events", () => {
  const withInviteSoon = () => {
    const s = playing(2);
    return { ...s, enjoy: { ...s.enjoy, schedule: [100] } };
  };

  it("invite -> pull up -> prep -> party (locked) -> energy and coin boost", () => {
    let s = run(withInviteSoon(), 200);
    expect(s.enjoy.stage).toBe("invite");
    s = run({ ...s, energy: 40 }, ENJOY.prepMs + 100, [{ type: "invite", accept: true }]);
    expect(s.enjoy.stage).toBe("active");
    s = step(s, 0, [{ type: "panel", action: { type: "key", key: "Enter" } }]);
    expect(eventsOf(s, "inputBlocked").at(-1)).toMatchObject({ reason: "partying" });
    s = run(s, ENJOY.activeMs + 100);
    expect(s.enjoy.stage).toBe("none");
    expect(eventsOf(s, "enjoyEnd")).toHaveLength(1);
    expect(mod(s, "coinMult")).toBe(1.5);
  });

  it("saying nah, or ignoring the invite, costs FOMO energy", () => {
    const declined = step(run(withInviteSoon(), 200), 0, [{ type: "invite", accept: false }]);
    expect(eventsOf(declined, "declined")).toHaveLength(1);
    const ignored = run(withInviteSoon(), ENJOY.inviteMs + 500);
    expect(eventsOf(ignored, "declined")).toHaveLength(1);
  });
});

describe("levels and shop", () => {
  it("level end opens the shop; perks cost coins; continue starts the next level", () => {
    let s = run({ ...playing(), timeLeftMs: 40 }, 100);
    expect(s.phase).toBe("shop");
    s = step({ ...s, coins: 200, hearts: 3, energy: 10 }, 0, [
      { type: "buyPerk", perk: "medCert" },
      { type: "buyPerk", perk: "planner" },
      { type: "buyPerk", perk: "planner" },
    ]);
    expect(s.hearts).toBe(4);
    expect(s.perks).toEqual(["planner"]);
    expect(eventsOf(s, "perkRefused").at(-1)).toMatchObject({ reason: "owned" });

    s = step(s, 0, [{ type: "continue" }]);
    expect(s.levelId).toBe(2);
    expect(s.phase).toBe("intro");
    expect(s.energy).toBe(LEVEL_START_MIN_ENERGY);
    expect(s.panelOrder).toContain("math");
  });
});

describe("focus layout", () => {
  it("moves between columns and rows, and stays put at edges", () => {
    expect(neighborSlot(0, "down", 5)).toBe(1);
    expect(neighborSlot(0, "up", 5)).toBe(0);
    expect(neighborSlot(2, "right", 5)).toBe(4); // row 2 has no right slot, take the closest above
    expect(neighborSlot(3, "left", 5)).toBe(0);
    expect(neighborSlot(1, "right", 2)).toBe(1); // nothing on the right yet
  });
});

describe("urgency (Tab key)", () => {
  it("Tab goes to the other panel with the least time left, never the one you're on", () => {
    let s = run(playing(), ALL_SPAWNED_MS);
    const order = byUrgency(s);
    expect(order.length).toBe(2);
    // Attendance spawned first, so it has the least time left of the two.
    s = { ...s, focus: "writing" };
    expect(nextUrgent(s)).toBe(order[0]);
    s = { ...s, focus: order[0] };
    expect(nextUrgent(s)).toBe(order[1]);
  });

  it("no target when no other panel has a task", () => {
    const s = playing();
    expect(nextUrgent(s)).toBeNull();
  });
});
