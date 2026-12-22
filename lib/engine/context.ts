import { getLevel } from "./levels";
import { mod, type ModKey } from "./modifiers";
import type { ContentPool, GameEvent, GameState, LevelConfig } from "./types";

/**
 * Everything a system, command handler or reactor needs besides the state.
 * Systems never call Math.random or Date: randomness comes from ctx.rng, time from dt.
 */
export interface Ctx {
  level: LevelConfig;
  rng: () => number;
  emit(event: GameEvent): void;
  mod(key: ModKey, scope?: string): number;
  /** Takes the oldest extra content item of this kind (AI-written), or undefined if none is waiting. */
  take<K extends keyof ContentPool>(kind: K): ContentPool[K][number] | undefined;
}

export function makeCtx(s: GameState, rng: () => number, queue: GameEvent[]): Ctx {
  return {
    get level() {
      return getLevel(s.levelId); // a getter: the level can change mid-step (continue -> next level)
    },
    rng,
    emit: (event) => queue.push(event),
    mod: (key, scope) => mod(s, key, scope),
    take: (kind) => s.content[kind].shift(),
  };
}
