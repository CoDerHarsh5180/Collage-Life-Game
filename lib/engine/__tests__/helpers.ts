import { botDecide } from "../bot";
import { createGame, step } from "../game";
import type { Command, GameState } from "../types";

export const FRAME = 50;

/** Starts a level and returns it in the "playing" phase. */
export function playing(levelId = 1, seed = 7): GameState {
  return step(createGame({ levelId, seed }), 0, [{ type: "start" }]);
}

/** Advances time in frames. Commands are sent on the first frame only. */
export function run(s: GameState, ms: number, commands: Command[] = []): GameState {
  let state = step(s, Math.min(FRAME, ms), commands);
  for (let t = FRAME; t < ms; t += FRAME) state = step(state, Math.min(FRAME, ms - t));
  return state;
}

/** Runs until the predicate holds (or the time limit passes). */
export function runUntil(s: GameState, done: (s: GameState) => boolean, limitMs = 120_000): GameState {
  let state = s;
  for (let t = 0; t < limitMs && !done(state); t += FRAME) state = step(state, FRAME);
  return state;
}

/** Plays with the bot until the phase leaves "playing"/"intro". The bot thinks every reactionMs. */
export function playWithBot(s: GameState, reactionMs = 200, limitMs = 200_000): GameState {
  let state = s;
  let sinceThink = reactionMs;
  for (let t = 0; t < limitMs; t += FRAME) {
    if (state.phase !== "playing" && state.phase !== "intro") break;
    let commands: Command[] = [];
    if (sinceThink >= reactionMs) {
      commands = botDecide(state);
      sinceThink = 0;
    }
    state = step(state, FRAME, commands);
    sinceThink += FRAME;
  }
  return state;
}

export const eventsOf = (s: GameState, type: string) => s.log.filter((e) => e.type === type);
