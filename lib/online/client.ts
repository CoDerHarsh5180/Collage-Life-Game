import { loadProgress } from "@/lib/progress";
import { RANKED_BOARD, avatarOf, type AvatarId, type Board, type LeaderboardResponse } from "./shared";

// Browser side of profiles and the global leaderboard. Never throws: when the leaderboard is offline
// (no database configured, no network) the game keeps working and the profile is registered later.

export interface Profile {
  name: string;
  username: string;
  avatar: AvatarId;
  /** Proves the username is ours. Null until the server has registered it (e.g. it was offline). */
  token: string | null;
}

const KEY = "omt-profile";
const listeners = new Set<() => void>();
let cache: Profile | null | undefined;

export function getProfile(): Profile | null {
  if (cache !== undefined) return cache;
  if (typeof window === "undefined") return null;
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null") as Profile | null;
    cache = p ? { ...p, avatar: avatarOf(p.avatar) } : null; // profiles from before avatars existed
  } catch { cache = null; }
  return cache;
}

function setProfile(p: Profile | null): void {
  cache = p;
  try { if (p) localStorage.setItem(KEY, JSON.stringify(p)); else localStorage.removeItem(KEY); } catch { /* private mode */ }
  listeners.forEach((l) => l());
}

export function subscribeProfile(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
export const serverProfile = () => null;

export type CreateResult = { ok: true; online: boolean } | { ok: false; error: string };

async function register(name: string, username: string, avatar: AvatarId): Promise<{ token: string } | { error: string; status: number }> {
  try {
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, username, avatar }),
    });
    const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
    if (res.ok && data.token) return { token: data.token };
    return { error: data.error ?? "something went wrong", status: res.status };
  } catch {
    return { error: "offline", status: 0 };
  }
}

/**
 * Claims a username. Taken or invalid -> error to show. Leaderboard offline -> the profile is kept
 * locally and registered automatically later (syncProfile).
 */
export async function createProfile(name: string, username: string, avatar: AvatarId): Promise<CreateResult> {
  const r = await register(name, username, avatar);
  if ("token" in r) {
    setProfile({ name, username, avatar, token: r.token });
    void pushLocalBests();
    return { ok: true, online: true };
  }
  if (r.status === 409) return { ok: false, error: "that username is taken, try another" };
  if (r.status === 400) return { ok: false, error: r.error };
  setProfile({ name, username, avatar, token: null });
  return { ok: true, online: false };
}

/** Forget this browser's profile (start over with a new username). */
export function signOut(): void {
  setProfile(null);
}

/** On app start: a profile made while offline gets registered now, and its saved bests are uploaded. */
export async function syncProfile(): Promise<void> {
  const p = getProfile();
  if (!p || p.token) return;
  const r = await register(p.name, p.username, p.avatar);
  if ("token" in r) {
    setProfile({ ...p, token: r.token });
    void pushLocalBests();
  } else if (r.status === 409) {
    // Someone took the name meanwhile: ask again on the menu.
    setProfile(null);
  }
}

export async function submitScore(board: Board, score: number): Promise<{ rank: number | null } | null> {
  const p = getProfile();
  if (!p?.token || score <= 0) return null;
  try {
    const res = await fetch("/api/scores", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: p.username, token: p.token, board, score: Math.round(score) }),
    });
    if (!res.ok) return null;
    return (await res.json()) as { rank: number | null };
  } catch {
    return null;
  }
}

/** Uploads the ranked best already saved in this browser (earned before the profile existed). */
async function pushLocalBests(): Promise<void> {
  const progress = loadProgress();
  if (progress.ranked) await submitScore(RANKED_BOARD, progress.ranked);
}

export type BoardResult = { ok: true; data: LeaderboardResponse } | { ok: false; offline: boolean };

export async function fetchBoard(board: Board): Promise<BoardResult> {
  const me = getProfile()?.username;
  try {
    const res = await fetch(`/api/leaderboard?board=${board}${me ? `&me=${encodeURIComponent(me)}` : ""}`);
    if (res.status === 503) return { ok: false, offline: true };
    if (!res.ok) return { ok: false, offline: false };
    return { ok: true, data: (await res.json()) as LeaderboardResponse };
  } catch {
    return { ok: false, offline: false };
  }
}
