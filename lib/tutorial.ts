import { create } from "zustand";
import type { PanelId } from "@/lib/engine";

// First-time help, remembered in this browser: has the player done the Week 1 tour, and which
// mini-games have they already been shown the keys for. Private mode: nothing saved, nothing breaks.

interface Seen { tourDone: boolean; panels: PanelId[] }

const KEY = "omt-tutorial";

function load(): Seen {
  if (typeof window === "undefined") return { tourDone: true, panels: [] };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Seen> | null;
    return { tourDone: raw?.tourDone === true, panels: Array.isArray(raw?.panels) ? raw.panels : [] };
  } catch {
    return { tourDone: false, panels: [] };
  }
}

function save(seen: Seen): void {
  try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch { /* private mode */ }
}

export const tourDone = () => load().tourDone;
export const seenPanels = () => load().panels;

export function markTourDone(): void {
  save({ ...load(), tourDone: true });
}

export function markPanelsSeen(ids: PanelId[]): void {
  const seen = load();
  const panels = [...new Set([...seen.panels, ...ids])];
  if (panels.length !== seen.panels.length) save({ ...seen, panels });
}

// ---------------------------------------------------------------------------
// The Week 1 tour: one key at a time, each step ends when the player actually does it.
// ---------------------------------------------------------------------------

export const TOUR_STEPS = ["welcome", "switch", "type", "present", "tab", "break", "food", "done"] as const;
export type TourStep = (typeof TOUR_STEPS)[number];

/** What a step points at: a panel tile, or a part of the hub. */
export type TourTarget = PanelId | "shop" | "break" | "stats";

interface TourStore {
  step: TourStep | null;
  setStep(step: TourStep | null): void;
}

export const useTour = create<TourStore>((set) => ({
  step: null,
  setStep: (step) => set({ step }),
}));

export function nextStep(step: TourStep): TourStep | null {
  const i = TOUR_STEPS.indexOf(step);
  return TOUR_STEPS[i + 1] ?? null;
}

export const TOUR_TARGETS: Record<TourStep, TourTarget[]> = {
  welcome: [],
  switch: ["attendance", "writing"],
  type: ["writing"],
  present: ["attendance"],
  tab: ["attendance", "writing"],
  break: ["break", "stats"],
  food: ["shop", "stats"],
  done: [],
};
