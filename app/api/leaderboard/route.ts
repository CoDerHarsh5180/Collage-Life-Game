import { BOARDS, Username, avatarOf, type Board, type LeaderRow, type LeaderboardResponse } from "@/lib/online/shared";
import { KEY, offline, redis } from "@/lib/online/redis";

// GET /api/leaderboard?board=ranked&me=username -> top 10 (+ your own row if you're not in it).

const TOP = 10;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const board = params.get("board") as Board;
  if (!BOARDS.includes(board)) return Response.json({ error: "unknown board" }, { status: 400 });
  const me = Username.safeParse(params.get("me") ?? "");
  const db = redis();
  if (!db) return offline();

  try {
    const flat = await db.zrange<(string | number)[]>(KEY.board(board), 0, TOP - 1, { rev: true, withScores: true });
    const entries: { username: string; score: number }[] = [];
    for (let i = 0; i < flat.length; i += 2) entries.push({ username: String(flat[i]), score: Number(flat[i + 1]) });

    let mine: LeaderRow | null = null;
    const meName = me.success ? me.data : null;
    if (meName && !entries.some((e) => e.username === meName)) {
      const [rank, score] = await Promise.all([db.zrevrank(KEY.board(board), meName), db.zscore(KEY.board(board), meName)]);
      if (rank !== null && score !== null) mine = { rank: rank + 1, username: meName, name: "", avatar: avatarOf(null), score: Number(score) };
    }

    const users = [...entries.map((e) => e.username), ...(mine ? [mine.username] : [])];
    const info = await Promise.all(users.map(async (u) => {
      const [name, avatar] = await Promise.all([db.hget<string>(KEY.user(u), "name"), db.hget<string>(KEY.user(u), "avatar")]);
      return { name: name ?? u, avatar: avatarOf(avatar) };
    }));
    const infoOf = new Map(users.map((u, i) => [u, info[i]]));

    const top = entries.map((e, i) => ({ rank: i + 1, username: e.username, ...infoOf.get(e.username)!, score: e.score }));
    const res: LeaderboardResponse = {
      board,
      top,
      me: mine ? { ...mine, ...infoOf.get(mine.username)! } : top.find((r) => r.username === meName) ?? null,
    };
    return Response.json(res);
  } catch (error) {
    console.error("leaderboard route:", error instanceof Error ? error.message : error);
    return Response.json({ error: "leaderboard unavailable" }, { status: 502 });
  }
}
