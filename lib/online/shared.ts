import { z } from "zod";

// Profiles and the global leaderboard: rules shared by the API routes and the browser.

export const USERNAME_RE = /^[a-z0-9_]{3,16}$/;

/** Display names: letters, numbers, spaces and a few marks; no control characters or markup. */
export const Name = z.string().trim().min(1).max(24).regex(/^[\p{L}\p{M}\p{N} ._'-]+$/u, "letters, numbers and spaces only");
export const Username = z.string().trim().toLowerCase().regex(USERNAME_RE, "3–16 chars: a–z, 0–9, _");

/** One board: the ranked run (every task, Medium, parties, endless), scored in milliseconds survived. */
export const BOARDS = ["ranked"] as const;
export type Board = (typeof BOARDS)[number];
export const RANKED_BOARD: Board = "ranked";

/** Anything above this is not a real run. Generous on purpose. */
export const MAX_SCORE = 6 * 60 * 60_000;

/** Player characters: Kenney "Pixel Platformer" (CC0), public/sprites/kenney-characters.png. */
export const AVATARS = ["green", "blue", "pink", "yellow", "beige", "box"] as const;
export type AvatarId = (typeof AVATARS)[number];
export const Avatar = z.enum(AVATARS);
/** Unknown or missing (older profiles) -> the first one. */
export const avatarOf = (v: unknown): AvatarId => (AVATARS.includes(v as AvatarId) ? (v as AvatarId) : AVATARS[0]);

export const ProfileRequest = z.object({ name: Name, username: Username, avatar: Avatar.default(AVATARS[0]) });
export const ScoreRequest = z.object({
  username: Username,
  token: z.string().min(16).max(128),
  board: z.enum(BOARDS),
  score: z.number().int().min(1),
});

export interface LeaderRow { rank: number; username: string; name: string; avatar: AvatarId; score: number }
export interface LeaderboardResponse { board: Board; top: LeaderRow[]; me: LeaderRow | null }
