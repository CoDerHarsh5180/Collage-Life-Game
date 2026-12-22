import { beforeEach, describe, expect, it, vi } from "vitest";
import { STAR_COMBO, weekStars } from "../progress";

describe("stars per week", () => {
  it("1 for clearing, +1 for no hearts lost, +1 for a 10 combo; 0 if not cleared", () => {
    expect(weekStars({ cleared: false, heartsLost: 0, bestCombo: 50 })).toBe(0);
    expect(weekStars({ cleared: true, heartsLost: 2, bestCombo: 3 })).toBe(1);
    expect(weekStars({ cleared: true, heartsLost: 0, bestCombo: 3 })).toBe(2);
    expect(weekStars({ cleared: true, heartsLost: 1, bestCombo: STAR_COMBO })).toBe(2);
    expect(weekStars({ cleared: true, heartsLost: 0, bestCombo: STAR_COMBO })).toBe(3);
  });
});

describe("saved progress", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
    vi.resetModules(); // fresh in-memory cache for each test
  });

  it("first clear is not a 'new best'; beating it is; stars and best never go down", async () => {
    const { recordWeek, loadProgress } = await import("../progress");
    expect(recordWeek(2, 100, 2)).toEqual({ newBest: false, previous: null });
    expect(recordWeek(2, 80, 3)).toEqual({ newBest: false, previous: 100 });
    expect(recordWeek(2, 150, 1)).toEqual({ newBest: true, previous: 100 });
    expect(loadProgress().weeks[2]).toEqual({ bestAura: 150, stars: 3 });
  });

  it("endless records are kept per difficulty", async () => {
    const { recordEndless, loadProgress } = await import("../progress");
    recordEndless("easy", 90_000);
    expect(recordEndless("easy", 60_000).newBest).toBe(false);
    expect(recordEndless("easy", 120_000)).toEqual({ newBest: true, previous: 90_000 });
    recordEndless("hard", 30_000);
    expect(loadProgress().endless).toEqual({ easy: 120_000, hard: 30_000 });
  });

  it("ranked runs keep their own best (a longer unranked Medium run doesn't count)", async () => {
    const { recordEndless, loadProgress } = await import("../progress");
    recordEndless("medium", 500_000); // unranked
    expect(recordEndless("medium", 100_000, true)).toEqual({ newBest: false, previous: null });
    expect(recordEndless("medium", 200_000, true)).toEqual({ newBest: true, previous: 100_000 });
    expect(loadProgress().ranked).toBe(200_000);
    expect(loadProgress().endless.medium).toBe(500_000);
  });
});
