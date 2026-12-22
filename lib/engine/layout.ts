import type { Dir } from "./types";

// Logical board slots (not pixels): slots 0-2 are the left column top to bottom, 3-5 the right column.
// Arrow keys move focus between slots that hold a panel.
export const ROWS = 3;

export const slotPos = (slot: number) => ({ col: slot < ROWS ? 0 : 1, row: slot % ROWS });

/** The slot to move to from `from`, or `from` itself if there is nothing in that direction. */
export function neighborSlot(from: number, dir: Dir, slotCount: number): number {
  const { col, row } = slotPos(from);
  const exists = (s: number) => s >= 0 && s < slotCount;
  if (dir === "up" || dir === "down") {
    const r = row + (dir === "up" ? -1 : 1);
    if (r < 0 || r >= ROWS) return from;
    const target = col * ROWS + r;
    return exists(target) ? target : from;
  }
  const otherCol = dir === "left" ? 0 : 1;
  if (otherCol === col) return from;
  // Same row in the other column, or the closest row above it that exists.
  for (let r = row; r >= 0; r--) {
    const target = otherCol * ROWS + r;
    if (exists(target)) return target;
  }
  return from;
}
