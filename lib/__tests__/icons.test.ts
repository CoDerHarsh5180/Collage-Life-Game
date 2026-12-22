import { describe, expect, it } from "vitest";
import { EMOJI_ICONS, ICONS, ICON_COLORS, ICON_SIZE } from "../sprites/icons";

describe("pixel icons", () => {
  it("every icon is an 8x8 grid using only palette letters", () => {
    for (const [name, rows] of Object.entries(ICONS)) {
      expect(rows, name).toHaveLength(ICON_SIZE);
      for (const row of rows) {
        expect(row.length, `${name}: "${row}"`).toBe(ICON_SIZE);
        for (const ch of row) expect(ch === "." || ICON_COLORS.includes(ch), `${name}: '${ch}'`).toBe(true);
      }
    }
  });

  it("every emoji alias points at a real icon", () => {
    for (const [emoji, name] of Object.entries(EMOJI_ICONS)) expect(ICONS[name], emoji).toBeDefined();
  });
});
