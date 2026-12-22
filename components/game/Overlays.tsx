"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useShallow } from "zustand/react/shallow";
import { LEVELS, MAX_HEARTS, PERKS, isEndless, levelOf, type PerkId } from "@/lib/engine";
import { CUSTOM_LINES, LEVEL_HINTS, OVER_LINES, PANEL_META, PERK_COPY, WIN_LINE } from "@/lib/content/copy";
import { FloatingFx } from "./FloatingFx";
import { MuteButton } from "./MuteButton";
import { PixelButton } from "@/components/ui/PixelButton";
import { send, useGame } from "@/store/gameStore";

// Screens over the board: level intro, pause, level end, game over, win, crash.

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-bg/80">
      <div className="flex max-w-lg flex-col items-center gap-4 border-4 border-outline bg-surface p-8 text-center shadow-pixel">
        {children}
      </div>
    </div>
  );
}

function Title({ children }: { children: ReactNode }) {
  return <h2 className="font-display text-3xl text-accent drop-shadow-[3px_3px_0_var(--outline)]">{children}</h2>;
}

function Score() {
  const { aura, best, done, missed } = useGame(useShallow((st) => ({
    aura: st.game!.aura, best: st.game!.bestCombo, done: st.game!.stats.done, missed: st.game!.stats.missed,
  })));
  return (
    <div className="font-num text-2xl leading-tight">
      <div>Aura ✨ <span className="text-accent">{aura}</span></div>
      <div className="text-ink-muted">done {done} · missed {missed} · best combo {best}</div>
    </div>
  );
}

function PerkRow({ perk }: { perk: PerkId }) {
  const { coins, owned, heartsFull } = useGame(useShallow((st) => ({
    coins: st.game!.coins, owned: st.game!.perks.includes(perk), heartsFull: st.game!.hearts >= MAX_HEARTS,
  })));
  const p = PERKS[perk];
  const done = (!p.repeatable && owned) || (p.instant?.hearts && heartsFull);
  return (
    <div className={`flex items-center gap-3 border-2 border-outline bg-bg px-3 py-2 text-left ${done ? "opacity-50" : ""}`}>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="font-display text-sm">{p.name}</div>
        <div className="text-sm text-ok">{PERK_COPY[perk].what}</div>
        <div className="text-xs text-ink-muted">“{PERK_COPY[perk].irl}”</div>
      </div>
      <PixelButton
        tone={done ? "surface" : "accent"}
        disabled={Boolean(done) || coins < p.cost}
        onClick={() => send({ type: "buyPerk", perk })}
        className="shrink-0 font-num !text-xl"
      >
        {owned && !p.repeatable ? "owned ✓" : `${p.cost} 🪙`}
      </PixelButton>
    </div>
  );
}

function LevelShop({ levelId }: { levelId: number }) {
  const coins = useGame((st) => st.game!.coins);
  const next = LEVELS.find((l) => l.id > levelId)!;
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-bg/80">
      <div className="relative flex w-[min(640px,92%)] flex-col gap-3 border-4 border-outline bg-surface p-6 text-center shadow-pixel">
        <Title>Week {levelId} cleared ✅</Title>
        <Score />
        <div className="flex items-center justify-between font-display">
          <span className="text-ink-muted">weekend shop: cope, but make it strategic</span>
          <span className="font-num text-3xl text-accent">🪙 {coins}</span>
        </div>
        <div className="flex flex-col gap-2">
          {(Object.keys(PERKS) as PerkId[]).map((perk) => <PerkRow key={perk} perk={perk} />)}
        </div>
        <PixelButton onClick={() => send({ type: "continue" })} className="self-center">
          Next: Week {next.id} · {next.name} →
        </PixelButton>
        <FloatingFx />
      </div>
    </div>
  );
}

/** End-of-semester report card: local lines at once, replaced by the AI's when they arrive. */
function Report() {
  const report = useGame((st) => st.report);
  if (!report) return null;
  const { card, source } = report;
  return (
    <div className="flex w-full flex-col gap-2 border-2 border-outline bg-bg p-4 text-left">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-display text-xs text-ink-muted">REPORT CARD</span>
        <span className="font-num text-sm text-ink-muted">{source === "ai" ? "written by AI ✨" : source === "loading" ? "prof is still grading…" : ""}</span>
      </div>
      <div className="font-display text-lg text-accent">{card.title}</div>
      <ul className="flex flex-col gap-1 text-sm">
        {card.lines.slice(0, 4).map((l) => <li key={l}>• {l}</li>)}
      </ul>
      <p className="border-t-2 border-outline pt-2 text-sm text-ok">💡 {card.tip}</p>
    </div>
  );
}

const restart = () => useGame.getState().restart();

const fmtDuration = (ms: number) => {
  const sec = Math.floor(ms / 1000);
  return `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, "0")}s`;
};

/** Custom runs: how long you lasted (endless) or which setup you beat. */
function CustomResult() {
  const { endless, elapsed, name } = useGame(useShallow((st) => ({
    endless: isEndless(st.game!), elapsed: st.game!.elapsedMs, name: levelOf(st.game!).name,
  })));
  return (
    <div className="font-display text-lg text-ink-muted">
      {endless ? <>survived <span className="text-accent">{fmtDuration(elapsed)}</span> · {name}</> : name}
    </div>
  );
}

export function Overlays() {
  const { phase, levelId, overReason, custom } = useGame(useShallow((st) => ({
    phase: st.game!.phase, levelId: st.game!.levelId, overReason: st.game!.overReason, custom: st.game!.custom,
  })));
  const crash = useGame((st) => st.crash);
  const level = useGame((st) => levelOf(st.game!));

  if (crash) {
    return (
      <Card>
        <Title>bro the game tripped 💀</Title>
        <p className="text-ink-muted">Something broke on our side, not yours.</p>
        <PixelButton onClick={restart}>Restart level</PixelButton>
      </Card>
    );
  }

  switch (phase) {
    case "intro":
      return (
        <Card>
          <div className="font-display text-ink-muted">{custom ? "CUSTOM RUN" : `WEEK ${level.id} of ${LEVELS.length}`}</div>
          <Title>{level.name}</Title>
          {custom ? (
            <>
              <div className="text-2xl tracking-wider">{level.panels.map((p) => PANEL_META[p].icon).join(" ")}</div>
              <ul className="flex flex-col gap-1 text-lg">
                {custom.settings.minutes === null && <li>{CUSTOM_LINES.endlessHint}</li>}
                <li>{custom.settings.parties ? CUSTOM_LINES.partiesOn : CUSTOM_LINES.partiesOff}</li>
                <li>{CUSTOM_LINES.keys}</li>
              </ul>
            </>
          ) : (
            <ul className="flex flex-col gap-1 text-lg">
              {(LEVEL_HINTS[level.id] ?? []).map((h) => <li key={h}>{h}</li>)}
            </ul>
          )}
          <PixelButton onClick={() => send({ type: "start" })}>Start <span className="opacity-60">↵</span></PixelButton>
        </Card>
      );
    case "paused":
      return (
        <Card>
          <Title>paused ⏸</Title>
          <p className="text-ink-muted">Deadlines are frozen too. Take your time.</p>
          <label className="flex items-center gap-2 text-ink-muted">sound <MuteButton className="text-xl" /></label>
          <div className="flex gap-3">
            <PixelButton onClick={() => send({ type: "resume" })}>Resume <span className="opacity-60">Esc</span></PixelButton>
            <Link href="/" className="border-4 border-outline bg-surface-raised px-3 py-1 font-display shadow-pixel-sm">Quit to menu</Link>
          </div>
        </Card>
      );
    case "shop":
      return <LevelShop levelId={levelId} />;
    case "over":
      return (
        <Card>
          <Title>{overReason ? OVER_LINES[overReason] : "game over"}</Title>
          {custom && <CustomResult />}
          <Score />
          <Report />
          <p className="text-ink-muted">skill issue (jk, college is hard)</p>
          <div className="flex gap-3">
            <PixelButton onClick={restart}>{custom ? "Try again" : `Retry week ${levelId}`}</PixelButton>
            <Link href="/" className="border-4 border-outline bg-surface-raised px-3 py-1 font-display shadow-pixel-sm">Menu</Link>
          </div>
        </Card>
      );
    case "won":
      return (
        <Card>
          <Title>{custom ? CUSTOM_LINES.won : WIN_LINE}</Title>
          {custom && <CustomResult />}
          <Score />
          <Report />
          <div className="flex gap-3">
            <PixelButton onClick={custom ? restart : () => useGame.getState().newGame(1)}>{custom ? "Play again" : "New semester"}</PixelButton>
            <Link href="/" className="border-4 border-outline bg-surface-raised px-3 py-1 font-display shadow-pixel-sm">Menu</Link>
          </div>
        </Card>
      );
    default:
      return null;
  }
}
