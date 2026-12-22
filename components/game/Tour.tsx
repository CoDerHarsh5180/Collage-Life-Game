"use client";

import { useEffect, useState, type ReactNode } from "react";
import { levelOf, type GameState, type PanelId } from "@/lib/engine";
import { PANEL_META } from "@/lib/content/copy";
import { sfx } from "@/lib/sfx";
import {
  TOUR_STEPS, TOUR_TARGETS, markPanelsSeen, markTourDone, nextStep, seenPanels, tourDone, useTour,
  type TourStep, type TourTarget,
} from "@/lib/tutorial";
import { send, useGame } from "@/store/gameStore";
import { PixelButton } from "@/components/ui/PixelButton";
import { Kbd } from "@/components/ui/Kbd";
import { Icon, Txt } from "@/components/ui/Icon";

// First-time help. Week 1 for a new player is a guided tour: one key at a time, and each step ends when
// the player actually does it. The level clock waits and misses are free meanwhile (engine "practice").
// Later weeks show the keys of each mini-game the first time it appears, on the level intro.

/** Starts the tour for Week 1 when this browser hasn't done it (or when asked to replay it). */
export function startHelp(levelId: number, custom: boolean, forceTour: boolean): void {
  const tour = !custom && levelId === 1 && (forceTour || !tourDone());
  useTour.getState().setStep(tour ? "welcome" : null);
  if (tour) send({ type: "practice", on: true });
}

function finishTour(): void {
  send({ type: "practice", on: false });
  markTourDone();
  useTour.getState().setStep(null);
}

/** Has the player just done what this step asks? Checked on every frame's events. */
function stepDone(step: TourStep, g: GameState): boolean {
  const did = (type: string, panel?: PanelId) =>
    g.events.some((e) => e.type === type && (!panel || ("panel" in e && e.panel === panel)));
  switch (step) {
    case "welcome": return did("levelStart");
    case "switch": case "tab": return did("focus");
    case "type": return did("taskDone", "writing");
    case "present": return did("taskDone", "attendance");
    case "break": return did("breakStart");
    case "food": return did("orderPlaced");
    case "done": return false;
  }
}

/** Watches the game: moves the tour on, and remembers which mini-games the player has met. */
export function useTourDriver(): void {
  useEffect(() => useGame.subscribe((st, prev) => {
    const g = st.game;
    if (!g || g === prev.game) return;
    if (g.events.some((e) => e.type === "levelStart")) markPanelsSeen(levelOf(g).panels);
    const step = useTour.getState().step;
    if (!step || !stepDone(step, g)) return;
    if (step !== "welcome") sfx.perk();
    useTour.getState().setStep(nextStep(step));
  }), []);
}

/** True while the tour points at this tile or hub part (for the dashed ring). */
export function useTourTarget(target: TourTarget): boolean {
  return useTour((t) => t.step !== null && TOUR_TARGETS[t.step].includes(target));
}

/** How to play each mini-game, for the tour and the "new task" cards. */
export const PANEL_KEYS: Record<PanelId, ReactNode> = {
  attendance: <>Roll numbers count up. Press <Kbd>Enter</Kbd> when <b>your</b> number is called. Too early = wrong person.</>,
  writing: <>Type the word you see, letter by letter. It submits itself. Finish all the words.</>,
  math: <>Type the answer with <Kbd>0</Kbd>–<Kbd>9</Kbd>, <Kbd>Enter</Kbd> to submit, <Kbd>Backspace</Kbd> to fix.</>,
  phone: <>Pick a reply with <Kbd>1</Kbd> <Kbd>2</Kbd> <Kbd>3</Kbd>. A good one gives <Icon name="battery" />. Ignoring it drains <Icon name="battery" />.</>,
  lab: <>Spot the pattern and press <Kbd>1</Kbd>–<Kbd>5</Kbd> for the icon that comes next.</>,
  exam: <>Answer with <Kbd>1</Kbd>–<Kbd>4</Kbd>. A wrong answer is crossed out, try again.</>,
};

const Name = ({ id }: { id: PanelId }) => <b className="text-accent"><Txt>{PANEL_META[id].icon}</Txt> {PANEL_META[id].name}</b>;

/** "Switch to X first" while the wrong panel has focus. */
function FocusFirst({ id }: { id: PanelId }) {
  const focused = useGame((st) => st.game?.focus === id);
  if (focused) return null;
  return <p className="text-warn">First switch to <Name id={id} />: <Kbd>↑</Kbd> <Kbd>↓</Kbd> or click it.</p>;
}

function StepBody({ step }: { step: TourStep }) {
  switch (step) {
    case "switch":
      return (
        <>
          <p>Your keys only go to the panel with the <b className="text-accent">yellow border</b>.</p>
          <p>Press <Kbd>↑</Kbd> or <Kbd>↓</Kbd> (or click a panel) to switch.</p>
        </>
      );
    case "type":
      return (
        <>
          <FocusFirst id="writing" />
          <p><Name id="writing" />: {PANEL_KEYS.writing}</p>
        </>
      );
    case "present":
      return (
        <>
          <FocusFirst id="attendance" />
          <p><Name id="attendance" />: {PANEL_KEYS.attendance}</p>
        </>
      );
    case "tab":
      return (
        <>
          <p>Press <Kbd>Tab</Kbd> to jump to whatever is closest to its deadline (look for <Icon name="warning" /> TAB).</p>
          <p className="text-ink-muted"><Kbd>⇧</Kbd>+<Kbd>1</Kbd>, <Kbd>⇧</Kbd>+<Kbd>2</Kbd>… jump to a panel by its number.</p>
        </>
      );
    case "break":
      return (
        <>
          <p>From Week 2 your <Icon name="battery" /> drains while you work. 0 = burnt out.</p>
          <p><b>Hold</b> <Kbd>Space</Kbd> to take a break and refill it. Deadlines keep running, so don&apos;t nap forever.</p>
        </>
      );
    case "food":
      return (
        <>
          <p>Finished tasks pay <Icon name="coin" />. Spend them on food for <Icon name="battery" />.</p>
          <p><Kbd>⇧</Kbd>+<Kbd>Q</Kbd> water, <Kbd>⇧</Kbd>+<Kbd>W</Kbd> chai, <Kbd>⇧</Kbd>+<Kbd>E</Kbd> Maggi (or click). Buy one.</p>
        </>
      );
    case "done":
      return (
        <>
          <p>That&apos;s everything. Miss a deadline = <span className="text-danger">-1 <Icon name="heart" /></span>. Finish early = more <Icon name="coin" />.</p>
          <p className="text-ink-muted"><Kbd>Esc</Kbd> pauses anytime. Each new week shows its new keys before it starts.</p>
        </>
      );
    default:
      return null;
  }
}

const STEP_TITLES: Record<TourStep, string> = {
  welcome: "", switch: "switch panels", type: "type the assignment", present: "say present",
  tab: "jump to the urgent one", break: "take a break", food: "order food", done: "you're ready 🎓",
};

/** The coach bubble over the hub while the tour runs. */
export function Coach() {
  const step = useTour((t) => t.step);
  const playing = useGame((st) => st.game?.phase === "playing");
  if (!step || step === "welcome" || !playing) return null;
  const n = TOUR_STEPS.indexOf(step);
  const total = TOUR_STEPS.length - 2; // welcome and done aren't steps to do

  return (
    <div className="absolute inset-x-0 top-0 z-[35]">
      <div key={step} className="flex w-full flex-col gap-1.5 border-4 border-outline bg-surface p-3 leading-snug shadow-pixel">
        <div className="flex items-baseline justify-between gap-2 font-display text-xs text-ink-muted">
          <span>TUTORIAL{step !== "done" && ` · ${n}/${total}`}</span>
          <span><Icon name="pause" /> clock paused · misses are free</span>
        </div>
        <h3 className="font-display text-lg text-accent"><Txt>{STEP_TITLES[step]}</Txt></h3>
        <StepBody step={step} />
        <div className="flex items-center justify-end gap-3 pt-1">
          {step === "done" ? (
            <PixelButton onClick={finishTour}>Start the week <Icon name="timer" /></PixelButton>
          ) : (
            <>
              <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={finishTour} className="font-display text-xs text-ink-muted underline hover:text-ink">skip tour</button>
              <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => useTour.getState().setStep(nextStep(step))} className="font-display text-xs text-ink-muted underline hover:text-ink">next step →</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Replaces Week 1's intro card for a new player. */
export function TourWelcome() {
  return (
    <div className="absolute inset-0 z-40 flex overflow-y-auto bg-bg/80 p-4">
      <div className="m-auto flex max-w-lg flex-col items-center gap-4 border-4 border-outline bg-surface p-8 text-center shadow-pixel">
        <div className="font-display text-ink-muted">FIRST DAY</div>
        <h2 className="font-display text-3xl text-accent drop-shadow-[3px_3px_0_var(--outline)]">quick tour? <Txt>👋</Txt></h2>
        <p className="text-lg">This game has a lot of keys. We&apos;ll learn them one at a time, by doing it.</p>
        <p className="text-ink-muted">The clock waits and misses don&apos;t count until the tour ends. About a minute.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <PixelButton onClick={() => send({ type: "start" })}>Start tour <span className="opacity-60">↵</span></PixelButton>
          <PixelButton tone="surface" onClick={finishTour}>Skip, I got this</PixelButton>
        </div>
      </div>
    </div>
  );
}

/**
 * On a level intro: the keys of each mini-game this player hasn't met yet, plus the basic controls when
 * they never did the tour (they jumped straight to a later week or a custom game).
 */
export function NewToYou({ panels }: { panels: PanelId[] }) {
  // Read once when the intro opens: the list must not change under the player while they read it.
  const [fresh] = useState(() => {
    const seen = seenPanels();
    return { panels: panels.filter((p) => !seen.includes(p)), basics: !tourDone() };
  });
  if (fresh.panels.length === 0 && !fresh.basics) return null;
  return (
    <div className="flex w-full flex-col gap-2 text-left">
      {fresh.panels.map((id) => (
        <div key={id} className="border-2 border-outline bg-bg px-3 py-2 leading-snug">
          <div className="font-display text-xs text-ok">NEW TASK</div>
          <Name id={id} />: {PANEL_KEYS[id]}
        </div>
      ))}
      {fresh.basics && (
        <div className="border-2 border-outline bg-bg px-3 py-2 leading-snug">
          <div className="font-display text-xs text-ok">CONTROLS</div>
          <div><Kbd>↑</Kbd><Kbd>↓</Kbd><Kbd>←</Kbd><Kbd>→</Kbd> switch panel · <Kbd>Tab</Kbd> most urgent</div>
          <div>hold <Kbd>Space</Kbd> break · <Kbd>⇧</Kbd>+<Kbd>Q</Kbd><Kbd>W</Kbd><Kbd>E</Kbd><Kbd>R</Kbd> food · <Kbd>Esc</Kbd> pause</div>
          <div className="text-sm text-ink-muted">New here? Week 1 has a guided tour.</div>
        </div>
      )}
    </div>
  );
}
