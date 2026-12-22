// Lab: a row of icons repeating a pattern, then "?". Pick the icon that comes next.
// Patterns are letters: each letter is a different icon. Easy ones repeat every 2-3 icons,
// hard ones (Finals) every 4, so only one and a half rounds are on screen.

/** Icons the game draws as its own pixel sprites, picked to look clearly different from each other. */
export const LAB_SYMBOLS = [
  "❤️", "🪙", "🔋", "💧", "☕", "🍜", "🍕", "🎓", "⭐", "🔥", "🔒", "🏆", "💡", "👻", "💀", "🎂", "🍿", "🎧",
] as const;

export const LAB_EASY = ["AB", "ABC", "AAB", "ABB"] as const;
export const LAB_HARD = ["AABB", "ABAC", "ABCD", "ABBC", "ABCA"] as const;

/** How many icons are shown before the "?". */
export const LAB_SHOWN = 6;
