// Seeded random numbers (mulberry32). The state is a plain number, so it can live in GameState
// and the game stays reproducible: same seed + same commands = same game.

export interface Rng {
  next(): number;     // 0 <= n < 1
  state(): number;    // save this back into GameState
}

export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return {
    next() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    state: () => a,
  };
}

export function createRng(seed: number): () => number {
  return makeRng(seed).next;
}

export function newSeed(): number {
  return Math.floor(Math.random() * 2 ** 32);
}

export function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

export function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}
