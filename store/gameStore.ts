"use client";

import { create } from "zustand";
import {
  GOOD_REPLY_ENERGY, ORDERS, PERKS, createGame, isPartying, isRanked, levelOf, step,
  type Command, type CustomSettings, type EnjoyKind, type GameState, type LoggedEvent, type PanelId,
} from "@/lib/engine";
import { askAI } from "@/lib/ai/client";
import { InviteBatch, PhoneBatch, ReportCard, type ReportContext } from "@/lib/ai/schemas";
import {
  BLOCKED_LINES, COMBO_LOST_LINE, MISS_LINES, ORDER_LINES, ORDER_PLACED_LINE, PANEL_META, PERK_REFUSED,
} from "@/lib/content/copy";
import { localReport } from "@/lib/content/report";
import { partyBeat, sfx } from "@/lib/sfx";
import { hasPartyMusic, setScene } from "@/lib/music";
import { recordEndless, recordWeek, weekStars, type SaveResult } from "@/lib/progress";
import { submitScore } from "@/lib/online/client";
import { RANKED_BOARD } from "@/lib/online/shared";

// The only bridge between React and the engine. Components read `game` and call `send`;
// the loop (useGameLoop) calls `tick` once per animation frame.

export type FxTone = "ok" | "bad" | "info" | "hype";

/** A floating popup ("+8 🪙", "-1 ❤️"). Anchored to a tile when `panel` is set, else to the hub. */
export interface Fx {
  id: number;
  text: string;
  tone: FxTone;
  panel?: PanelId;
  bornAt: number;
}

export const FX_LIFE_MS = 1_300;

/** What the last finished week (or endless run) earned, for the results screens. */
export type RunResult = (
  | ({ kind: "week"; levelId: number; aura: number; stars: number } & SaveResult)
  | ({ kind: "endless"; ms: number; ranked: boolean } & SaveResult)
) & {
  /** Global leaderboard rank of your best on this board, once the server answers (undefined = not yet / offline). */
  globalRank?: number | null;
};

interface GameStore {
  game: GameState | null;
  fx: Fx[];
  /** Last time a panel had a miss (for the red flash). */
  missAt: Partial<Record<PanelId, number>>;
  eatingUntil: number;
  crash: string | null;
  queue: Command[];
  /** AI-written invite text per party kind (the UI falls back to INVITES). */
  aiInvites: Partial<Record<EnjoyKind, { icon: string; text: string }>>;
  /** End-of-run report card: local first, replaced by the AI one if it arrives. */
  report: { card: ReportCard; source: "loading" | "local" | "ai" } | null;
  /** Stars, best score and "NEW BEST" for the week that just ended (or the endless run). */
  result: RunResult | null;
  /** The Exit button was pressed mid-run: the game is paused and asks "leave this run?". */
  quitAsk: boolean;
  /** Exit button: mid-run it pauses and asks first (returns false); otherwise it's fine to leave now (true). */
  askQuit(): boolean;
  /** A week (levelId), or a custom run when `custom` is given. */
  newGame(levelId?: number, custom?: CustomSettings): void;
  /** Same week, or same custom settings, from the start. */
  restart(): void;
  send(cmd: Command): void;
  tick(dtMs: number): void;
}

let fxId = 0;
/** "brain still loading" on every ignored key would be spam: at most one every BLOCKED_FX_GAP_MS. */
let lastBlockedFx = 0;
const BLOCKED_FX_GAP_MS = 1_200;

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

function fxFromEvent(e: LoggedEvent): Omit<Fx, "id" | "bornAt"> | null {
  switch (e.type) {
    case "coins": return { text: `+${e.amount} 🪙`, tone: "ok", panel: e.panel };
    case "taskDone":
      if (e.quality === "good") return { text: `W reply +${GOOD_REPLY_ENERGY} 🔋`, tone: "hype", panel: e.panel };
      if (e.quality === "cringe") return { text: "cringe reply 😬", tone: "info", panel: e.panel };
      return null;
    case "perkBought": return { text: `${PERKS[e.perk].name} unlocked`, tone: "hype" };
    case "perkRefused": return { text: PERK_REFUSED[e.reason], tone: "info" };
    case "taskMissed": return { text: pick(MISS_LINES[e.panel]), tone: "bad", panel: e.panel };
    case "inputBlocked": {
      const now = performance.now();
      if (now - lastBlockedFx < BLOCKED_FX_GAP_MS) return null;
      lastBlockedFx = now;
      return { text: BLOCKED_LINES[e.reason], tone: "info" };
    }
    case "heartLost": return { text: "-1 ❤️", tone: "bad" };
    case "heartGained": return { text: "+1 ❤️", tone: "ok" };
    case "wrongInput": return { text: "nope ❌", tone: "bad", panel: e.panel };
    case "combo": return { text: e.label, tone: "hype" };
    case "comboLost": return { text: COMBO_LOST_LINE, tone: "bad" };
    case "orderArrived": return { text: `${ORDERS[e.item].name} +${e.energy} 🔋`, tone: "ok" };
    case "orderRefused": return { text: ORDER_LINES[e.reason], tone: "info" };
    case "orderPlaced": return ORDERS[e.item].deliveryMs === 0 ? null : { text: ORDER_PLACED_LINE, tone: "info" };
    case "declined": return { text: "FOMO hits different -5 🔋", tone: "bad" };
    case "enjoyEnd": return { text: `+${e.energy} 🔋 Main character energy ✨`, tone: "hype" };
    default: return null;
  }
}

/** The sound for one event, or null. Several events in one frame play each sound once. */
function soundFor(e: LoggedEvent): (() => void) | null {
  switch (e.type) {
    case "coins": return sfx.coin;
    case "taskDone": return e.quality === "good" ? sfx.goodReply : e.quality === "cringe" ? sfx.cringe : null;
    case "taskSpawned": return e.panel === "phone" ? sfx.buzz : null;
    case "taskMissed": return sfx.miss;
    case "wrongInput": return sfx.wrong;
    case "inputBlocked": return sfx.blocked;
    case "combo": return () => sfx.combo(e.count);
    case "comboLost": return sfx.comboLost;
    case "heartGained": return sfx.heartGained;
    case "focus": return sfx.click;
    case "breakStart": return sfx.breakStart;
    case "orderPlaced": return sfx.orderPlaced;
    case "orderArrived": return sfx.orderArrived;
    case "orderRefused": case "perkRefused": return sfx.refused;
    case "invite": return sfx.notify;
    case "declined": return sfx.declined;
    case "enjoyEnd": return sfx.partyEnd;
    case "perkBought": return sfx.perk;
    case "levelStart": return sfx.levelStart;
    case "levelEnd": return sfx.levelEnd;
    case "gameOver": return sfx.gameOver;
    case "won": return sfx.won;
    default: return null;
  }
}

function playSounds(prev: GameState, next: GameState): void {
  const played = new Set<string>();
  // A miss already says enough: skip the heart and combo sounds that come with it.
  const missed = next.events.some((e) => e.type === "taskMissed");
  for (const e of next.events) {
    if (played.has(e.type) || (missed && (e.type === "comboLost"))) continue;
    const play = soundFor(e);
    if (play) { play(); played.add(e.type); }
  }
  // Last 10 seconds of a level: a tick on every second.
  if (next.phase === "playing" && next.timeLeftMs < 10_000 && Math.ceil(next.timeLeftMs / 1000) < Math.ceil(prev.timeLeftMs / 1000)) sfx.tick();
  const partying = next.phase === "playing" && isPartying(next);
  setScene(partying ? "party" : "bg");
  partyBeat(partying && !hasPartyMusic());
}

// AI timing: prefetches run in the background while the player reads the level intro; the report card
// waits at most this long (the local one is on screen meanwhile).
const PHONE_BATCH = 6;
const AI_TIMEOUT_MS = 20_000;

/** Bumped on every new game, so late AI replies for an old game are dropped. */
let gameId = 0;

/** This week so far: where aura and hearts started, best combo reached. Reset on every levelStart. */
let week = { auraStart: 0, heartsStart: 0, bestCombo: 0 };

/** Saves progress when a week is cleared or an endless run ends. Returns what the results screen shows. */
function recordResult(prev: GameState, next: GameState): RunResult | null {
  for (const e of next.events) {
    if (e.type === "levelStart") week = { auraStart: next.aura, heartsStart: next.hearts, bestCombo: next.combo };
  }
  week.bestCombo = Math.max(week.bestCombo, next.combo);
  if (next.phase === prev.phase) return null;
  const cleared = next.events.some((e) => e.type === "levelEnd");
  if (cleared && !next.custom) {
    const aura = next.aura - week.auraStart;
    const stars = weekStars({ cleared: true, heartsLost: Math.max(0, week.heartsStart - next.hearts), bestCombo: week.bestCombo });
    return { kind: "week", levelId: next.levelId, aura, stars, ...recordWeek(next.levelId, aura, stars) };
  }
  if (next.phase === "over" && next.custom && next.custom.settings.minutes === null) {
    const ranked = isRanked(next.custom.settings);
    return { kind: "endless", ms: next.elapsedMs, ranked, ...recordEndless(next.custom.settings.difficulty, next.elapsedMs, ranked) };
  }
  return null;
}

function reportContext(s: GameState): ReportContext {
  const missedBy: Record<string, number> = {};
  for (const e of s.log) if (e.type === "taskMissed") missedBy[PANEL_META[e.panel].name] = (missedBy[PANEL_META[e.panel].name] ?? 0) + 1;
  return {
    outcome: s.phase === "won" ? "won" : s.overReason ?? "hearts",
    levelReached: s.levelId,
    levelName: s.custom ? `custom run (${levelOf(s).name})` : levelOf(s).name,
    survivedSeconds: Math.round(s.elapsedMs / 1000),
    aura: s.aura,
    done: s.stats.done,
    missed: s.stats.missed,
    bestCombo: s.bestCombo,
    partiesWent: s.stats.enjoyed,
    partiesSkipped: s.stats.declined,
    orders: s.stats.orders,
    breakSeconds: s.stats.breakMs / 1000,
    missedBy,
  };
}

export const useGame = create<GameStore>((set, get) => {
  /** Fresh phone texts and party invites for the level that's starting. Fire and forget. */
  function prefetch(s: GameState) {
    const id = gameId;
    const level = levelOf(s);
    if (level.panels.includes("phone")) {
      void askAI({ kind: "phone", count: PHONE_BATCH }, PhoneBatch, AI_TIMEOUT_MS).then((batch) => {
        if (batch && id === gameId) get().send({ type: "addContent", phone: batch.messages });
      });
    }
    if (level.enjoyEvents > 0) {
      void askAI({ kind: "invite" }, InviteBatch, AI_TIMEOUT_MS).then((batch) => {
        if (!batch || id !== gameId) return;
        const aiInvites = { ...get().aiInvites };
        for (const inv of batch.invites) aiInvites[inv.kind] = { icon: inv.icon, text: inv.text };
        set({ aiInvites });
      });
    }
  }

  /** Local report card now, the AI one when (if) it arrives. */
  function makeReport(s: GameState) {
    const id = gameId;
    const context = reportContext(s);
    const local = localReport(context);
    set({ report: { card: local, source: "loading" } });
    void askAI({ kind: "report", context }, ReportCard, AI_TIMEOUT_MS).then((card) => {
      if (id !== gameId) return;
      set({ report: card ? { card, source: "ai" } : { card: local, source: "local" } });
    });
  }

  return {
  game: null,
  fx: [],
  missAt: {},
  eatingUntil: 0,
  crash: null,
  quitAsk: false,
  queue: [],
  aiInvites: {},
  report: null,
  result: null,

  newGame(levelId = 1, custom) {
    gameId++;
    const game = createGame({ levelId, custom });
    set({ game, fx: [], missAt: {}, eatingUntil: 0, crash: null, queue: [], aiInvites: {}, report: null, result: null, quitAsk: false });
    prefetch(game);
  },

  askQuit() {
    const { game } = get();
    if (!game || (game.phase !== "playing" && game.phase !== "paused")) return true;
    if (game.phase === "playing") get().send({ type: "pause" });
    set({ quitAsk: true });
    return false;
  },

  restart() {
    const g = get().game;
    get().newGame(g?.levelId || 1, g?.custom?.settings);
  },

  send(cmd) {
    set((st) => ({ queue: [...st.queue, cmd] }));
  },

  tick(dtMs) {
    const { game, queue, fx, missAt, eatingUntil, crash, quitAsk } = get();
    if (!game || crash) return;
    let next: GameState;
    try {
      next = step(game, dtMs, queue);
    } catch (err) {
      console.error(err);
      set({ crash: err instanceof Error ? err.message : String(err), queue: [] });
      return;
    }
    const now = performance.now();
    const born: Fx[] = [];
    let newMissAt = missAt;
    let eating = eatingUntil;
    for (const e of next.events) {
      const f = fxFromEvent(e);
      if (f) born.push({ ...f, id: ++fxId, bornAt: now });
      if (e.type === "taskMissed") newMissAt = { ...newMissAt, [e.panel]: now };
      if (e.type === "orderArrived") eating = now + 1_500;
    }
    const alive = fx.filter((f) => now - f.bornAt < FX_LIFE_MS);
    set({
      game: next,
      queue: [],
      fx: born.length || alive.length !== fx.length ? [...alive, ...born] : fx,
      missAt: newMissAt,
      eatingUntil: eating,
      quitAsk: quitAsk && (next.phase === "paused" || queue.some((c) => c.type === "pause")),
    });
    playSounds(game, next);
    const result = recordResult(game, next);
    if (result) {
      set({ result });
      // Global leaderboard (ranked runs only): send it, then show the rank when (if) it comes back.
      if (result.kind === "endless" && result.ranked) {
        const id = gameId;
        void submitScore(RANKED_BOARD, result.ms).then((r) => {
          if (r && id === gameId && get().result === result) set({ result: { ...result, globalRank: r.rank } });
        });
      }
    }
    else if (next.phase === "playing" && game.phase !== "playing" && get().result) set({ result: null });
    if (next.levelId !== game.levelId) prefetch(next);
    const ended = (p: GameState["phase"]) => p === "over" || p === "won";
    if (ended(next.phase) && !ended(game.phase)) makeReport(next);
  },
  };
});

export const send = (cmd: Command) => useGame.getState().send(cmd);
