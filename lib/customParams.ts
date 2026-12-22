import { RANKED, normalizeCustom, type CustomSettings, type PanelId } from "@/lib/engine";

// Custom game settings <-> URL (/play?mode=custom&tasks=math,phone&min=5&diff=easy&parties=1) and storage.
// The ranked run is its own URL (/play?mode=ranked): fixed settings, and the only run the leaderboard counts.

export function customToQuery(s: CustomSettings): string {
  if (s.ranked) return "mode=ranked";
  const q = new URLSearchParams({
    mode: "custom",
    tasks: s.panels.join(","),
    min: s.minutes === null ? "endless" : String(s.minutes),
    diff: s.difficulty,
    parties: s.parties ? "1" : "0",
  });
  return q.toString();
}

/** null when the URL is not a custom game. Anything malformed falls back to defaults. */
export function customFromQuery(q: URLSearchParams): CustomSettings | null {
  if (q.get("mode") === "ranked") return { ...RANKED, panels: [...RANKED.panels] };
  if (q.get("mode") !== "custom") return null;
  const min = q.get("min");
  return normalizeCustom({
    panels: (q.get("tasks") ?? "").split(",") as PanelId[],
    minutes: min === "endless" ? null : Number(min),
    difficulty: q.get("diff") as CustomSettings["difficulty"],
    parties: q.get("parties") !== "0",
  });
}

const KEY = "omt-custom";

export function loadCustom(): CustomSettings | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? normalizeCustom(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveCustom(s: CustomSettings): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ }
}
