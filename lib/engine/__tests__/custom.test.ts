import { describe, expect, it } from "vitest";
import { CUSTOM, DIFFICULTY, ENDLESS } from "../balance";
import { ALL_PANELS, endlessRamp, levelOf, normalizeCustom } from "../custom";
import { createGame, step } from "../game";
import { mod } from "../modifiers";
import type { CustomSettings } from "../types";
import { playWithBot, run } from "./helpers";

const start = (custom: Partial<CustomSettings>, seed = 3) => step(createGame({ custom, seed }), 0, [{ type: "start" }]);

describe("custom game", () => {
  it("ranked = every task, Medium, parties, endless (in any order); anything else isn't", async () => {
    const { RANKED, isRanked, ALL_PANELS } = await import("..");
    expect(isRanked(RANKED)).toBe(true);
    expect(isRanked({ ...RANKED, panels: [...ALL_PANELS].reverse() })).toBe(true);
    expect(isRanked({ ...RANKED, minutes: 10 })).toBe(false);
    expect(isRanked({ ...RANKED, difficulty: "easy" })).toBe(false);
    expect(isRanked({ ...RANKED, parties: false })).toBe(false);
    expect(isRanked({ ...RANKED, panels: ALL_PANELS.slice(0, 5) })).toBe(false);
  });
  it("a custom game with the ranked settings is never ranked; only the Play ranked URL is", async () => {
    const { RANKED, isRanked } = await import("..");
    const { customFromQuery, customToQuery } = await import("@/lib/customParams");
    const sameSettings = { ...RANKED, ranked: undefined };
    expect(isRanked(sameSettings)).toBe(false);
    expect(isRanked(normalizeCustom(RANKED))).toBe(false); // cleaning (URL or storage) drops the flag
    const customUrl = new URLSearchParams(customToQuery(sameSettings));
    expect(isRanked(customFromQuery(customUrl)!)).toBe(false);
    expect(isRanked(customFromQuery(new URLSearchParams({ ...Object.fromEntries(customUrl), ranked: "1" }))!)).toBe(false);
    expect(customToQuery(RANKED)).toBe("mode=ranked");
    expect(isRanked(customFromQuery(new URLSearchParams("mode=ranked"))!)).toBe(true);
    // The flag survives game setup for the ranked run, and never appears for a custom one.
    expect(isRanked(createGame({ custom: customFromQuery(new URLSearchParams("mode=ranked"))! }).custom!.settings)).toBe(true);
    expect(isRanked(createGame({ custom: customFromQuery(customUrl)! }).custom!.settings)).toBe(false);
  });
  it("cleans bad settings: at least 2 known tasks, valid length and difficulty", () => {
    expect(normalizeCustom({ panels: ["math"] }).panels.length).toBeGreaterThanOrEqual(CUSTOM.minPanels);
    expect(normalizeCustom({ panels: ["math", "nope" as never, "math", "phone"] }).panels).toEqual(["math", "phone"]);
    expect(normalizeCustom({ minutes: 7 }).minutes).toBe(5);
    expect(normalizeCustom({ minutes: null }).minutes).toBeNull();
    expect(normalizeCustom({ difficulty: "insane" as never }).difficulty).toBe("easy");
    expect(normalizeCustom({ panels: ALL_PANELS }).panels).toHaveLength(6);
  });

  it("builds one level from the settings, with the chosen tasks, hearts and no shop", () => {
    const s = createGame({ custom: { panels: ["phone", "math"], minutes: 2, difficulty: "hard", parties: false } });
    expect(s.levelId).toBe(0);
    expect(s.panelOrder).toEqual(["math", "phone"]); // menu order
    expect(s.hearts).toBe(DIFFICULTY.hard.hearts);
    expect(s.timeLeftMs).toBe(120_000);
    expect(levelOf(s).enjoyEvents).toBe(0);
  });

  it("harder difficulty = faster clocks, faster drain, pricier food", () => {
    const easy = levelOf(createGame({ custom: { difficulty: "easy" } }));
    const hard = levelOf(createGame({ custom: { difficulty: "hard" } }));
    expect(hard.speed).toBeGreaterThan(easy.speed);
    expect(hard.energyDrain).toBeGreaterThan(easy.energyDrain);
    expect(hard.priceScale).toBeGreaterThan(easy.priceScale);
  });

  it("a timed run is won when the clock runs out (no shop between weeks)", () => {
    const end = playWithBot(start({ panels: ["attendance", "writing"], minutes: 2, difficulty: "easy" }), 300, 200_000);
    expect(end.phase).toBe("won");
  });

  it("an easy 5-minute run with 4 tasks is clearable by an average bot", () => {
    const end = playWithBot(start({ panels: ["attendance", "writing", "math", "phone"], minutes: 5, difficulty: "easy" }, 1), 350, 400_000);
    expect(end.phase).toBe("won");
  }, 60_000);

  it("endless never ends on time, and gets harder every minute up to a cap", () => {
    let s = start({ panels: ["writing", "math"], minutes: null });
    expect(endlessRamp(s).speed).toBe(1);
    s = run(s, 60_000);
    expect(endlessRamp(s).speed).toBeCloseTo(1 + ENDLESS.speedPerMin, 2);
    expect(mod(s, "energyDrain")).toBeGreaterThan(1);
    s = { ...s, elapsedMs: 10 * 60 * 60_000 };
    expect(endlessRamp(s)).toEqual({ speed: ENDLESS.maxSpeed, drain: ENDLESS.maxDrain });
    expect(s.timeLeftMs).toBeGreaterThan(60 * 60_000);
  });

  it("endless: energy drains faster later in the run (health down increases with time)", () => {
    const fresh = start({ panels: ["writing", "math", "phone"], minutes: null, difficulty: "medium" });
    const drainOver10s = (s: typeof fresh) => 80 - run({ ...s, energy: 80, onBreak: false }, 10_000).energy;
    const late = { ...fresh, elapsedMs: 8 * 60_000 }; // same state, 8 minutes in
    expect(drainOver10s(late)).toBeGreaterThan(drainOver10s(fresh) * 1.8);
  });

  it("weekly levels are untouched by custom settings", () => {
    const s = createGame({ levelId: 3 });
    expect(s.custom).toBeNull();
    expect(endlessRamp(s)).toEqual({ speed: 1, drain: 1 });
  });
});
