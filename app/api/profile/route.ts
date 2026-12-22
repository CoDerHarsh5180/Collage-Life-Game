import { ProfileRequest } from "@/lib/online/shared";
import { KEY, offline, redis, sha256 } from "@/lib/online/redis";

// POST /api/profile { name, username, avatar? } -> { name, username, token } | 409 taken | 400 invalid | 503 offline.
// No passwords: the token (kept in the player's browser) is what proves the username is theirs.

export async function POST(request: Request) {
  const body = ProfileRequest.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: body.error.issues[0]?.message ?? "invalid" }, { status: 400 });
  const db = redis();
  if (!db) return offline();

  const { name, username, avatar } = body.data;
  const token = crypto.randomUUID() + crypto.randomUUID();
  try {
    // hsetnx on "tokenHash" claims the username atomically: only the first claim wins.
    const claimed = await db.hsetnx(KEY.user(username), "tokenHash", await sha256(token));
    if (!claimed) return Response.json({ error: "username taken" }, { status: 409 });
    await db.hset(KEY.user(username), { name, avatar, createdAt: Date.now() });
    return Response.json({ name, username, token });
  } catch (error) {
    console.error("profile route:", error instanceof Error ? error.message : error);
    return Response.json({ error: "leaderboard unavailable" }, { status: 502 });
  }
}
