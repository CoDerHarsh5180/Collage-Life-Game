import { MAX_SCORE, ScoreRequest } from "@/lib/online/shared";
import { KEY, offline, redis, sha256 } from "@/lib/online/redis";

// POST /api/scores { username, token, board, score } -> { rank, best }. Keeps each player's best only.

export async function POST(request: Request) {
  const body = ScoreRequest.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "invalid" }, { status: 400 });
  const { username, token, board, score } = body.data;
  if (score > MAX_SCORE) return Response.json({ error: "invalid" }, { status: 400 });
  const db = redis();
  if (!db) return offline();

  try {
    const stored = await db.hget<string>(KEY.user(username), "tokenHash");
    if (!stored || stored !== (await sha256(token))) return Response.json({ error: "not your username" }, { status: 403 });
    await db.zadd(KEY.board(board), { gt: true }, { score, member: username }); // only ever raises
    const [rank, best] = await Promise.all([db.zrevrank(KEY.board(board), username), db.zscore(KEY.board(board), username)]);
    return Response.json({ rank: rank === null ? null : rank + 1, best });
  } catch (error) {
    console.error("scores route:", error instanceof Error ? error.message : error);
    return Response.json({ error: "leaderboard unavailable" }, { status: 502 });
  }
}
