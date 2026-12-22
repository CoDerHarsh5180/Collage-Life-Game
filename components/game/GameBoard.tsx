"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { LEVELS, getLevel, isBuilt, isPartying } from "@/lib/engine";
import { useGame } from "@/store/gameStore";
import { Hub } from "./Hub";
import { Overlays } from "./Overlays";
import { Tile } from "./Tile";
import { useGameLoop, useKeyboard } from "./useGameControls";

/** ?level=N jumps straight to a level (level select). Anything else starts Week 1. */
function levelFromParam(raw: string | null): number {
  const level = LEVELS.find((l) => l.id === Number(raw));
  return level && level.panels.every(isBuilt) ? level.id : 1;
}

function Board() {
  const partying = useGame((st) => isPartying(st.game!));
  const lowEnergy = useGame((st) => st.game!.phase === "playing" && st.game!.energy < 30);
  const drain = useGame((st) => getLevel(st.game!.levelId).energyDrain > 0);

  return (
    <div className="relative mx-auto aspect-video h-full max-h-full w-full max-w-[calc(100dvh*16/9)]">
      <div
        className="grid h-full grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-3 p-3 transition-[filter] duration-500"
        style={{ filter: lowEnergy && drain ? "saturate(0.35) contrast(1.05)" : undefined }}
      >
        <div className="grid min-h-0 min-w-0 grid-rows-[repeat(3,minmax(0,1fr))] gap-3">
          {[0, 1, 2].map((s) => <Tile key={s} slot={s} />)}
        </div>
        <Hub />
        <div className="grid min-h-0 min-w-0 grid-rows-[repeat(3,minmax(0,1fr))] gap-3">
          {[3, 4, 5].map((s) => <Tile key={s} slot={s} />)}
        </div>
      </div>
      {partying && <div className="party-lights pointer-events-none absolute inset-0 z-30 mix-blend-screen" />}
      <Overlays />
    </div>
  );
}

export function GameBoard() {
  const ready = useGame((st) => st.game !== null);
  const level = levelFromParam(useSearchParams().get("level"));
  useEffect(() => {
    // Dev only: lets the console (and browser tests) drive frames with __game.getState().tick(16).
    if (process.env.NODE_ENV !== "production") Object.assign(window, { __game: useGame });
    // A fresh game each time this page is shown (Next keeps visited pages alive in the background,
    // so coming back from the menu re-runs this). Created after mount: the seed is random.
    useGame.getState().newGame(level);
  }, [level]);
  useGameLoop();
  useKeyboard();

  if (!ready) return <div className="flex h-full items-center justify-center font-display text-ink-muted">loading semester…</div>;
  return <Board />;
}
