import type { ReportCard, ReportContext } from "../ai/schemas";

// Local report card: shown at once on game over / win, and kept if the AI one doesn't arrive.

function title(c: ReportContext): string {
  const rate = c.done / Math.max(1, c.done + c.missed);
  if (c.outcome === "won" && rate > 0.95) return "Topper 🤓";
  if (c.outcome === "won") return "Main character ✨";
  if (c.outcome === "energy") return "Cooked (burnout edition) 🪫";
  if (rate > 0.7) return "Lowkey survived";
  if (rate > 0.4) return "NPC behaviour";
  return "Cooked 💀";
}

export function localReport(c: ReportContext): ReportCard {
  const lines: string[] = [];
  const worst = Object.entries(c.missedBy).sort((a, b) => b[1] - a[1])[0];
  lines.push(`${c.done} tasks done, ${c.missed} ghosted. best streak: ${c.bestCombo}.`);
  if (worst && worst[1] > 0) lines.push(`${worst[0]} was your nemesis (${worst[1]} missed). we saw that.`);
  else lines.push("zero misses?? who are you");
  if (c.partiesWent === 0 && c.partiesSkipped > 0) lines.push(`skipped ${c.partiesSkipped} parties. the group chat has noticed.`);
  else if (c.partiesWent > 0) lines.push(`went to ${c.partiesWent} ${c.partiesWent === 1 ? "party" : "parties"}. balance? in this economy?`);
  else lines.push(`rested for ${Math.round(c.breakSeconds)}s and ordered food ${c.orders} times.`);

  const tip = c.outcome === "energy"
    ? "Schedule rest like a class: a short break before you're empty beats a long one after."
    : c.missed > c.done / 3
      ? "Start the thing with the nearest deadline first, even for 10 minutes. Early work is cheaper work."
      : "Protect one fun plan every week. Burnout makes everything else harder.";
  return { title: title(c), lines, tip };
}
