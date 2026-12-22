"use client";

import { useState } from "react";
import { DIFFICULTY, MAX_HEARTS, levelOf, type GameState } from "@/lib/engine";
import { STAR_RULES } from "@/lib/progress";
import { PixelButton } from "@/components/ui/PixelButton";
import { useGame, type RunResult } from "@/store/gameStore";
import { Icon, Txt } from "@/components/ui/Icon";

// Results-screen extras: stars for the week, "NEW BEST", and a copyable share card.

export const fmtDuration = (ms: number) => {
  const sec = Math.floor(ms / 1000);
  return `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, "0")}s`;
};

export function Stars({ count, size = "text-4xl" }: { count: number; size?: string }) {
  return (
    <span className={`${size} inline-flex`} aria-label={`${count} of 3 stars`}>
      {[0, 1, 2].map((i) => <Icon key={i} name="star" className={`mx-0.5 ${i < count ? "" : "opacity-25 grayscale"}`} />)}
    </span>
  );
}

/** Stars earned this week, with what each one was for, and the best-score line. */
export function WeekResult() {
  const result = useGame((st) => st.result);
  if (!result || result.kind !== "week") return null;
  return (
    <div className="flex flex-col items-center gap-1">
      <Stars count={result.stars} />
      <div className="flex gap-3 text-xs text-ink-muted">
        {STAR_RULES.map((r, i) => <span key={r} className={i < result.stars ? "text-ok" : ""}>{i < result.stars ? "✓" : "·"} <Txt>{r}</Txt></span>)}
      </div>
      <BestLine result={result} label={`${result.aura} aura this week`} format={(n) => String(n)} />
      <GlobalRank rank={result.globalRank} />
    </div>
  );
}

/** Endless: how long, and whether it beat the record. */
export function EndlessResult() {
  const result = useGame((st) => st.result);
  if (!result || result.kind !== "endless") return null;
  return (
    <div className="flex flex-col items-center gap-1">
      <BestLine result={result} label={`survived ${fmtDuration(result.ms)}`} format={fmtDuration} />
      {result.ranked
        ? <GlobalRank rank={result.globalRank} />
        : <div className="text-xs text-ink-muted">Custom games never count. Only runs started from Play ranked (online) go on the global leaderboard.</div>}
    </div>
  );
}

/** "#12 worldwide" once the leaderboard answers; nothing while offline or without a profile. */
function GlobalRank({ rank }: { rank: number | null | undefined }) {
  if (!rank) return null;
  return <div className="font-display text-sm text-info">your best is <span className="text-accent">#{rank}</span> worldwide <Icon name="trophy" /></div>;
}

function BestLine({ result, label, format }: { result: RunResult; label: string; format: (n: number) => string }) {
  return (
    <div className="font-display text-sm">
      {result.newBest ? (
        <span className="anim-blink text-accent"><Icon name="trophy" /> NEW BEST! {label}</span>
      ) : result.previous === null ? (
        <span className="text-ok"><Icon name="sparkle" /> first clear · {label}</span>
      ) : (
        <span className="text-ink-muted">{label} · best {format(result.previous)}</span>
      )}
    </div>
  );
}

/** The text that goes to the clipboard: short, emoji, spoiler-free, like a Wordle share. */
export function shareText(s: GameState, result: RunResult | null): string {
  const level = levelOf(s);
  const maxHearts = s.custom ? DIFFICULTY[s.custom.settings.difficulty].hearts : MAX_HEARTS;
  const hearts = Array.from({ length: maxHearts }, (_, i) => (i < s.hearts ? "❤️" : "🖤")).join("");
  const where = s.custom ? `Custom · ${level.name}` : `Week ${level.id} · ${level.name}`;
  const outcome = s.phase === "won" ? "cleared ✅" : s.phase === "shop" ? "cleared ✅" : s.overReason === "energy" ? "burnt out 🪫" : "cooked 💀";
  const lines = [
    `🎓 One More Tab · ${where} · ${outcome}`,
    result?.kind === "week" ? `${"⭐".repeat(result.stars)}${"☆".repeat(3 - result.stars)} · ✨ ${result.aura} aura` : `✨ ${s.aura} aura`,
    result?.kind === "endless" ? `♾️ survived ${fmtDuration(result.ms)}${result.newBest ? " (new best 🏆)" : ""}` : null,
    `🔥 best combo x${s.bestCombo} · ✅ ${s.stats.done} done · ❌ ${s.stats.missed} missed · ${hearts}`,
    typeof window !== "undefined" ? `can you survive college? ${window.location.origin}` : null,
  ];
  return lines.filter(Boolean).join("\n");
}

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers / no permission: a hidden textarea and execCommand still works almost everywhere.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function ShareButton() {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const onClick = async () => {
    const { game, result } = useGame.getState();
    if (!game) return;
    setState((await copy(shareText(game, result))) ? "copied" : "failed");
    setTimeout(() => setState("idle"), 2_000);
  };
  return (
    <PixelButton tone="ok" onClick={onClick}>
      {state === "copied" ? "copied! paste it anywhere 📋" : state === "failed" ? "couldn't copy 😵" : <>Share result <Icon name="share" /></>}
    </PixelButton>
  );
}
