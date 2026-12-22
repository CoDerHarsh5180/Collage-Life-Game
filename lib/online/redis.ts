import { Redis } from "@upstash/redis";

// Server only. The Vercel ↔ Upstash integration sets KV_REST_API_URL/TOKEN (older setups) or
// UPSTASH_REDIS_REST_URL/TOKEN. With neither, the routes answer 503 and the game stays offline.

let client: Redis | null | undefined;

export function redis(): Redis | null {
  if (client !== undefined) return client;
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  client = url && token ? new Redis({ url, token }) : null;
  return client;
}

export const KEY = {
  user: (username: string) => `omt:user:${username}`, // hash: name, tokenHash, createdAt
  board: (board: string) => `omt:lb:${board}`,        // sorted set: username -> best score
};

export async function sha256(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const offline = () => Response.json({ error: "leaderboard not configured" }, { status: 503 });
