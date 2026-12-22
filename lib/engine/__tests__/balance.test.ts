import { describe, expect, it } from "vitest";
import { ASSIGNMENT_WORDS } from "../../content/words";
import { ENJOY, MAX_ATTENTION_LOAD, MISS, ORDERS, PANEL_TUNING, gapAfterTask } from "../balance";
import { scheduleEnjoy } from "../level";
import { LEVELS } from "../levels";
import { NOT_BUILT_YET, isBuilt } from "../panels/registry";
import { createRng } from "../rng";
import type { PanelId } from "../types";

const avgWord = ASSIGNMENT_WORDS.join("").length / ASSIGNMENT_WORDS.length;
const a = PANEL_TUNING.attendance;

/** Average deadline (ms, before level speed) and effort per built panel. */
const LOAD: Partial<Record<PanelId, { deadlineMs: number; effortMs: number }>> = {
  attendance: { deadlineMs: ((a.leadMin + a.leadMax) / 2) * a.stepMs + a.windowMs, effortMs: a.effortMs },
  writing: {
    deadlineMs: PANEL_TUNING.writing.baseMs + PANEL_TUNING.writing.perCharMs * avgWord * PANEL_TUNING.writing.words,
    effortMs: PANEL_TUNING.writing.effortMs,
  },
  math: { deadlineMs: PANEL_TUNING.math.deadlineMs, effortMs: PANEL_TUNING.math.effortMs },
  phone: { deadlineMs: PANEL_TUNING.phone.deadlineMs, effortMs: PANEL_TUNING.phone.effortMs },
  lab: { deadlineMs: PANEL_TUNING.lab.deadlineMs, effortMs: PANEL_TUNING.lab.effortMs },
  exam: { deadlineMs: PANEL_TUNING.exam.deadlineMs, effortMs: PANEL_TUNING.exam.effortMs },
};

describe("level design rules", () => {
  it("every panel a level uses is built, or listed as not built yet", () => {
    for (const l of LEVELS) for (const p of l.panels) expect(isBuilt(p) || NOT_BUILT_YET.includes(p)).toBe(true);
    for (const p of NOT_BUILT_YET) expect(isBuilt(p)).toBe(false); // remove from the list once built
  });

  for (const level of LEVELS) {
    const built = level.panels.every(isBuilt);
    it.skipIf(!built)(`level ${level.id} needs at most ${MAX_ATTENTION_LOAD * 100}% of a player's attention`, () => {
      const load = level.panels.reduce((sum, id) => {
        const p = LOAD[id];
        if (!p) throw new Error(`Add ${id} to LOAD in balance.test.ts`);
        return sum + p.effortMs / (p.deadlineMs / level.speed + gapAfterTask(id) * level.gapScale);
      }, 0);
      expect(load).toBeLessThanOrEqual(MAX_ATTENTION_LOAD);
    });
  }

  it("level 1 is a tutorial: no energy drain, no parties", () => {
    expect(LEVELS[0].energyDrain).toBe(0);
    expect(LEVELS[0].enjoyEvents).toBe(0);
  });

  it("at most 5 panels per level, no duplicates, every panel has a miss cost", () => {
    for (const l of LEVELS) {
      expect(l.panels.length).toBeLessThanOrEqual(5);
      expect(new Set(l.panels).size).toBe(l.panels.length);
      for (const p of l.panels) expect(MISS.cost[p]).toBeDefined();
      for (const item of l.items) expect(ORDERS[item]).toBeDefined();
    }
  });

  it("invites never land near the level start or end, and are always far apart", () => {
    for (const level of LEVELS) {
      for (let seed = 0; seed < 200; seed++) {
        const times = scheduleEnjoy(level, createRng(seed));
        expect(times).toHaveLength(level.enjoyEvents);
        for (const t of times) {
          expect(t).toBeGreaterThanOrEqual(ENJOY.noSpawnStartMs);
          expect(t).toBeLessThanOrEqual(level.durationMs - ENJOY.noSpawnEndMs);
        }
        for (let i = 1; i < times.length; i++) expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(ENJOY.minGapMs);
      }
    }
  });
});
