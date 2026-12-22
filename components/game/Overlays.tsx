"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useShallow } from "zustand/react/shallow";
import { LEVELS, MAX_HEARTS, PERKS, levelOf, type PerkId } from "@/lib/engine";
import { CUSTOM_LINES, LEVEL_HINTS, OVER_LINES, PANEL_META, PERK_COPY, WIN_LINE } from "@/lib/content/copy";
import { FloatingFx } from "./FloatingFx";
import { MuteButton } from "./MuteButton";
import { EndlessResult, ShareButton, WeekResult } from "./Results";
import { PixelButton } from "@/components/ui/PixelButton";
import { send, useGame } from "@/store/gameStore";
import { Icon, Txt } from "@/components/ui/Icon";
import { useTour } from "@/lib/tutorial";
import { NewToYou, TourWelcome } from "./Tour";

// Screens over the board: level intro, pause, level end, game over, win, crash.

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-40 flex overflow-y-auto bg-bg/80 p-4">
      <div className="m-auto flex max-w-lg flex-col items-center gap-4 border-4 border-outline bg-surface p-8 text-center shadow-pixel">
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
      <div>Aura <Icon name="sparkle" /> <span className="text-accent">{aura}</span></div>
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
        <div className="font-display text-sm"><Txt>{p.name}</Txt></div>
        <div className="text-sm text-ok"><Txt>{PERK_COPY[perk].what}</Txt></div>
        <div className="text-xs text-ink-muted">“{PERK_COPY[perk].irl}”</div>
      </div>
      <PixelButton
        tone={done ? "surface" : "accent"}
        disabled={Boolean(done) || coins < p.cost}
        onClick={() => send({ type: "buyPerk", perk })}
        className="shrink-0 font-num !text-xl"
      >
        {owned && !p.repeatable ? "owned ✓" : <>{p.cost} <Icon name="coin" /></>}
      </PixelButton>
    </div>
  );
}

function LevelShop({ levelId }: { levelId: number }) {
  const coins = useGame((st) => st.game!.coins);
  const next = LEVELS.find((l) => l.id > levelId)!;
  return (
    <div className="absolute inset-0 z-40 flex overflow-y-auto bg-bg/80 p-4">
      <div className="relative m-auto flex w-[min(640px,92%)] flex-col gap-3 border-4 border-outline bg-surface p-6 text-center shadow-pixel">
        <Title>Week {levelId} cleared <Icon name="check" /></Title>
        <WeekResult />
        <Score />
        <div className="flex items-center justify-between font-display">
          <span className="text-ink-muted">weekend shop: cope, but make it strategic</span>
          <span className="font-num text-3xl text-accent"><Icon name="coin" /> {coins}</span>
        </div>
        <div className="flex flex-col gap-2">
          {(Object.keys(PERKS) as PerkId[]).map((perk) => <PerkRow key={perk} perk={perk} />)}
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <PixelButton onClick={() => send({ type: "continue" })}>
            Next: Week {next.id} · {next.name} →
          </PixelButton>
          <ShareButton />
          <Link href="/" className="border-4 border-outline bg-surface-raised px-3 py-1 font-display shadow-pixel-sm">Menu</Link>
        </div>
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
        <span className="font-num text-sm text-ink-muted">{source === "ai" ? <>written by AI <Icon name="sparkle" /></> : source === "loading" ? "prof is still grading…" : ""}</span>
      </div>
      <div className="font-display text-lg text-accent"><Txt>{card.title}</Txt></div>
      <ul className="flex flex-col gap-1 text-sm">
        {card.lines.slice(0, 4).map((l) => <li key={l}>• <Txt>{l}</Txt></li>)}
      </ul>
      <p className="border-t-2 border-outline pt-2 text-sm text-ok"><Icon name="bulb" /> <Txt>{card.tip}</Txt></p>
    </div>
  );
}

const restart = () => useGame.getState().restart();

/** Custom runs: which setup this was (endless time and record are in EndlessResult). */
function CustomResult() {
  const name = useGame((st) => levelOf(st.game!).name);
  return <div className="font-display text-lg text-ink-muted">{name}</div>;
}

export function Overlays() {
  const { phase, levelId, overReason, custom } = useGame(useShallow((st) => ({
    phase: st.game!.phase, levelId: st.game!.levelId, overReason: st.game!.overReason, custom: st.game!.custom,
  })));
  const crash = useGame((st) => st.crash);
  const quitAsk = useGame((st) => st.quitAsk);
  const level = useGame((st) => levelOf(st.game!));
  const touring = useTour((t) => t.step !== null);

  if (crash) {
    return (
      <Card>
        <Title>bro the game tripped <Icon name="skull" /></Title>
        <p className="text-ink-muted">Something broke on our side, not yours.</p>
        <PixelButton onClick={restart}>Restart level</PixelButton>
      </Card>
    );
  }

  switch (phase) {
    case "intro":
      if (touring) return <TourWelcome />;
      return (
        <Card>
          <div className="font-display text-ink-muted">{custom?.settings.ranked ? "RANKED RUN" : custom ? "CUSTOM RUN" : `WEEK ${level.id} of ${LEVELS.length}`}</div>
          <Title>{level.name}</Title>
          {custom ? (
            <>
              <div className="flex gap-2 text-2xl">{level.panels.map((p) => <Txt key={p}>{PANEL_META[p].icon}</Txt>)}</div>
              <ul className="flex flex-col gap-1 text-lg">
                {custom.settings.minutes === null && <li><Txt>{CUSTOM_LINES.endlessHint}</Txt></li>}
                <li><Txt>{custom.settings.parties ? CUSTOM_LINES.partiesOn : CUSTOM_LINES.partiesOff}</Txt></li>
                <li>{CUSTOM_LINES.keys}</li>
              </ul>
            </>
          ) : (
            <ul className="flex flex-col gap-1 text-lg">
              {(LEVEL_HINTS[level.id] ?? []).map((h) => <li key={h}><Txt>{h}</Txt></li>)}
            </ul>
          )}
          <NewToYou key={level.id} panels={level.panels} />
          <div className="flex flex-wrap justify-center gap-3">
            <PixelButton onClick={() => send({ type: "start" })}>Start <span className="opacity-60">↵</span></PixelButton>
            <Link href="/" className="border-4 border-outline bg-surface-raised px-3 py-1 font-display shadow-pixel-sm">Menu</Link>
          </div>
        </Card>
      );
    case "paused":
      if (quitAsk) {
        return (
          <Card>
            <Title>leave this run? <Icon name="warning" /></Title>
            <p className="text-ink-muted">
              {custom ? "This run ends here and won't count as a record." : `Week ${levelId} restarts from the beginning next time. Cleared weeks stay saved.`}
            </p>
            <div className="flex gap-3">
              <PixelButton onClick={() => send({ type: "resume" })}>Keep playing <span className="opacity-60">Esc</span></PixelButton>
              <Link href="/" className="border-4 border-outline bg-danger px-3 py-1 font-display text-outline shadow-pixel-sm">Leave</Link>
            </div>
          </Card>
        );
      }
      return (
        <Card>
          <Title>paused <Icon name="pause" /></Title>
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
          <Title><Txt>{overReason ? OVER_LINES[overReason] : "game over"}</Txt></Title>
          {custom && <CustomResult />}
          <EndlessResult />
          <Score />
          <Report />
          <p className="text-ink-muted">skill issue (jk, college is hard)</p>
          <div className="flex flex-wrap justify-center gap-3">
            <PixelButton onClick={restart}>{custom ? "Try again" : `Retry week ${levelId}`}</PixelButton>
            <ShareButton />
            <Link href="/" className="border-4 border-outline bg-surface-raised px-3 py-1 font-display shadow-pixel-sm">Menu</Link>
          </div>
        </Card>
      );
    case "won":
      return (
        <Card>
          <Title><Txt>{custom ? CUSTOM_LINES.won : WIN_LINE}</Txt></Title>
          {custom && <CustomResult />}
          <WeekResult />
          <Score />
          <Report />
          <div className="flex flex-wrap justify-center gap-3">
            <PixelButton onClick={custom ? restart : () => useGame.getState().newGame(1)}>{custom ? "Play again" : "New semester"}</PixelButton>
            <ShareButton />
            <Link href="/" className="border-4 border-outline bg-surface-raised px-3 py-1 font-display shadow-pixel-sm">Menu</Link>
          </div>
        </Card>
      );
    default:
      return null;
  }
}
