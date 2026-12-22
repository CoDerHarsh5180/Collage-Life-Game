import { beforeEach, describe, expect, it, vi } from "vitest";
import { Name, Username } from "../online/shared";

// The API routes against an in-memory stand-in for Upstash Redis (only the commands the routes use).
const hashes = new Map<string, Record<string, unknown>>();
const zsets = new Map<string, Map<string, number>>();
let configured = true;

const fakeDb = {
  async hsetnx(key: string, field: string, value: unknown) {
    const h = hashes.get(key) ?? {};
    if (field in h) return 0;
    hashes.set(key, { ...h, [field]: value });
    return 1;
  },
  async hset(key: string, values: Record<string, unknown>) { hashes.set(key, { ...(hashes.get(key) ?? {}), ...values }); return 1; },
  async hget(key: string, field: string) { return (hashes.get(key)?.[field] as string | undefined) ?? null; },
  async zadd(key: string, opts: { gt?: boolean }, { score, member }: { score: number; member: string }) {
    const z = zsets.get(key) ?? new Map<string, number>();
    const old = z.get(member);
    if (!(opts.gt && old !== undefined && old >= score)) z.set(member, score);
    zsets.set(key, z);
    return 1;
  },
  sorted(key: string) { return [...(zsets.get(key) ?? new Map()).entries()].sort((a, b) => b[1] - a[1]); },
  async zrevrank(key: string, member: string) { const i = this.sorted(key).findIndex(([m]) => m === member); return i < 0 ? null : i; },
  async zscore(key: string, member: string) { return zsets.get(key)?.get(member) ?? null; },
  async zrange(key: string, start: number, stop: number) { return this.sorted(key).slice(start, stop + 1).flat(); },
};

vi.mock("@/lib/online/redis", async (orig) => ({
  ...(await orig<typeof import("../online/redis")>()),
  redis: () => (configured ? fakeDb : null),
}));

const { POST: createProfile } = await import("@/app/api/profile/route");
const { POST: postScore } = await import("@/app/api/scores/route");
const { GET: getBoard } = await import("@/app/api/leaderboard/route");

const post = (body: unknown) => new Request("http://x", { method: "POST", body: JSON.stringify(body) });

async function signUp(username: string, name = "Test") {
  const res = await createProfile(post({ name, username }));
  return { status: res.status, ...(await res.json()) } as { status: number; token?: string; error?: string };
}

beforeEach(() => { hashes.clear(); zsets.clear(); configured = true; });

describe("names and usernames", () => {
  it("usernames: 3-16 of a-z 0-9 _, lowercased", () => {
    expect(Username.safeParse("Riya_01").data).toBe("riya_01");
    for (const bad of ["ab", "has space", "x".repeat(17), "emoji😀", "dash-name"]) expect(Username.safeParse(bad).success, bad).toBe(false);
  });
  it("names: letters (any language), numbers, spaces; no markup", () => {
    expect(Name.safeParse("Riya Sharma").success).toBe(true);
    expect(Name.safeParse("हर्ष").success).toBe(true);
    expect(Name.safeParse("<script>").success).toBe(false);
    expect(Name.safeParse("   ").success).toBe(false);
  });
});

describe("profile + leaderboard API", () => {
  it("the first claim of a username wins; the second gets 409", async () => {
    expect((await signUp("riya")).token).toBeTruthy();
    expect((await signUp("riya", "Someone else")).status).toBe(409);
  });

  it("scores need the username's own token, and only the best counts", async () => {
    const { token } = await signUp("riya", "Riya");
    expect((await postScore(post({ username: "riya", token: "x".repeat(32), board: "ranked", score: 100 }))).status).toBe(403);
    expect((await postScore(post({ username: "riya", token, board: "ranked", score: 100 }))).status).toBe(200);
    await postScore(post({ username: "riya", token, board: "ranked", score: 60 })); // worse: ignored
    expect(await fakeDb.zscore("omt:lb:ranked", "riya")).toBe(100);
  });

  it("impossible scores and unknown boards are rejected", async () => {
    const { token } = await signUp("riya");
    expect((await postScore(post({ username: "riya", token, board: "ranked", score: 7 * 60 * 60_000 }))).status).toBe(400);
    expect((await postScore(post({ username: "riya", token, board: "week-1", score: 10 }))).status).toBe(400); // old boards are gone
  });

  it("ranks top players with names, and adds your own row when you're outside the top 10", async () => {
    for (let i = 0; i < 12; i++) {
      const { token } = await signUp(`player_${i}`, `Player ${i}`);
      await postScore(post({ username: `player_${i}`, token, board: "ranked", score: (i + 1) * 1000 }));
    }
    const res = await getBoard(new Request("http://x/api/leaderboard?board=ranked&me=player_0"));
    const data = await res.json();
    expect(data.top).toHaveLength(10);
    expect(data.top[0]).toEqual({ rank: 1, username: "player_11", name: "Player 11", avatar: "green", score: 12_000 });
    expect(data.me).toEqual({ rank: 12, username: "player_0", name: "Player 0", avatar: "green", score: 1000 });
  });

  it("without a database every route says 503 (the game stays offline, nothing breaks)", async () => {
    configured = false;
    expect((await signUp("riya")).status).toBe(503);
    expect((await getBoard(new Request("http://x/api/leaderboard?board=ranked"))).status).toBe(503);
  });
});

describe("avatars", () => {
  it("saves the picked character and shows it on the board; unknown ones are refused", async () => {
    const res = await createProfile(post({ name: "Ava", username: "ava_01", avatar: "pink" }));
    const { token } = (await res.json()) as { token: string };
    expect(res.status).toBe(200);
    expect((await createProfile(post({ name: "X", username: "x_bad", avatar: "dragon" }))).status).toBe(400);
    await postScore(post({ username: "ava_01", token, board: "ranked", score: 100 }));
    const legacy = await signUp("old_one"); // no avatar sent -> default
    await postScore(post({ username: "old_one", token: legacy.token, board: "ranked", score: 50 }));
    const board = (await (await getBoard(new Request("http://x/api/leaderboard?board=ranked"))).json()) as { top: { username: string; avatar: string }[] };
    expect(board.top.map((r) => [r.username, r.avatar])).toEqual([["ava_01", "pink"], ["old_one", "green"]]);
  });
});
