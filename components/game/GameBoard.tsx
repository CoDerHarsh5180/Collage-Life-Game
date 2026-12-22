"use client";

import { useEffect } from "react";
import { PARTY_BANNER } from "@/lib/content/copy";
import { useSearchParams } from "next/navigation";
import { LEVELS, isBuilt, isPartying, levelOf } from "@/lib/engine";
import { customFromQuery } from "@/lib/customParams";
import { useGame } from "@/store/gameStore";
import { Hub } from "./Hub";
import { Overlays } from "./Overlays";
import { Tile } from "./Tile";
import { useBackGuard, useGameLoop, useKeyboard } from "./useGameControls";
import { startHelp, useTourDriver } from "./Tour";
import { Txt } from "@/components/ui/Icon";

/** ?level=N jumps straight to a level (level select); ?mode=custom&... is a custom run. Anything else starts Week 1.
 * ?tour=1 replays the Week 1 tutorial tour (menu "How to play"). */
function levelFromParam(raw: string | null): number {
  const level = LEVELS.find((l) => l.id === Number(raw));
  return level && level.panels.every(isBuilt) ? level.id : 1;
}

/** Over the board while a party runs: the name, a vibe line, falling confetti. Pointer-transparent. */
function PartyBanner() {
  const kind = useGame((st) => st.game!.enjoy.kind);
  if (!kind) return null;
  const b = PARTY_BANNER[kind];
  const bits = [...b.confetti];
  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          className="anim-confetti absolute top-0 text-2xl"
          style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.23) % 1.6}s`, animationDuration: `${1.6 + (i % 4) * 0.35}s` }}
        >
          <Txt>{bits[i % bits.length]}</Txt>
        </span>
      ))}
      <div className="absolute inset-x-0 top-[16%] flex flex-col items-center gap-1 text-center">
        <div className="anim-dance font-display text-5xl text-accent drop-shadow-[4px_4px_0_var(--outline)]">
          <Txt>{bits[0]}</Txt> {b.name} <Txt>{bits[0]}</Txt>
        </div>
        <div className="border-2 border-outline bg-surface/90 px-3 py-1 font-display text-sm">{b.vibe}</div>
      </div>
    </div>
  );
}

function Board() {
  const partying = useGame((st) => isPartying(st.game!));
  const lowEnergy = useGame((st) => st.game!.phase === "playing" && st.game!.energy < 30);
  const drain = useGame((st) => levelOf(st.game!).energyDrain > 0);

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
      {partying && <PartyBanner />}
      {lowEnergy && drain && !partying && <div className="anim-low-energy pointer-events-none absolute inset-0 z-20" />}
      <Overlays />
    </div>
  );
}

export function GameBoard() {
  const ready = useGame((st) => st.game !== null);
  const params = useSearchParams();
  const level = levelFromParam(params.get("level"));
  // The whole query as the effect key: a new custom setup (or week) = a new game.
  const query = params.toString();
  useEffect(() => {
    // Dev only: lets the console (and browser tests) drive frames with __game.getState().tick(16).
    if (process.env.NODE_ENV !== "production") Object.assign(window, { __game: useGame });
    // A fresh game each time this page is shown (Next keeps visited pages alive in the background,
    // so coming back from the menu re-runs this). Created after mount: the seed is random.
    const custom = customFromQuery(new URLSearchParams(query));
    useGame.getState().newGame(custom ? 0 : level, custom ?? undefined);
    startHelp(custom ? 0 : level, custom !== null, new URLSearchParams(query).get("tour") === "1");
  }, [level, query]);
  useGameLoop();
  useKeyboard();
  useBackGuard();
  useTourDriver();

  if (!ready) return <div className="flex h-full items-center justify-center font-display text-ink-muted">loading semester…</div>;
  return <Board />;
}
