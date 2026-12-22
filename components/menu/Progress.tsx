"use client";

import { useSyncExternalStore } from "react";
import { LEVELS } from "@/lib/engine";
import { loadProgress, serverProgress, subscribeProgress, type Progress } from "@/lib/progress";
import { Stars, fmtDuration } from "@/components/game/Results";
import { Icon } from "@/components/ui/Icon";

// Menu bits that read saved progress (this browser). The server renders the "nothing yet" state.

export function useProgress(): Progress {
  return useSyncExternalStore(subscribeProgress, loadProgress, serverProgress);
}

/** On a week card: stars and best aura, or a hint when not cleared yet. */
export function WeekBadge({ levelId }: { levelId: number }) {
  const best = useProgress().weeks[levelId];
  return (
    <div className="flex items-center justify-between gap-2 border-t-2 border-outline pt-2">
      <Stars count={best?.stars ?? 0} size="text-sm" />
      <span className="font-num text-base text-ink-muted">{best ? <>best <Icon name="sparkle" />{best.bestAura}</> : "not cleared"}</span>
    </div>
  );
}

/** Next to "Pick a week": total stars collected. */
export function TotalStars() {
  const weeks = useProgress().weeks;
  const total = Object.values(weeks).reduce((sum, w) => sum + w.stars, 0);
  return <span className="font-num text-xl text-ink-muted"><Icon name="star" /> {total}/{LEVELS.length * 3}</span>;
}

/** Under the Endless option: the record for the chosen difficulty. */
export function EndlessBest({ difficulty }: { difficulty: keyof Progress["endless"] }) {
  const ms = useProgress().endless[difficulty];
  return (
    <span className="text-xs text-ink-muted">
      {ms ? <>endless record ({difficulty}): <span className="text-accent">{fmtDuration(ms)}</span></> : `no endless record on ${difficulty} yet`}
    </span>
  );
}
