import { z } from "zod";

// What the AI route accepts and returns. Shared by the route (validates Gemini's reply) and the client.
// Anything that does not match is thrown away and the game uses its local lists instead.
// Length limits are generous on purpose: the prompt asks for short text, these only catch runaway replies.

export const ENJOY_KINDS = ["freshers", "djNight", "birthday", "cricket", "movie", "fest"] as const;

const short = (max: number) => z.string().min(1).max(max);

export const PhoneBatch = z.object({
  messages: z.array(z.object({
    from: short(40).describe("sender with one emoji, e.g. 'Mom 👩', 'Crush 💘', 'Group chat 👥'"),
    text: short(120).describe("the text message, lowercase Gen Z / Indian college voice"),
    replies: z.array(z.object({
      text: short(80),
      quality: z.enum(["good", "ok", "cringe"]),
    })).describe("exactly 3 replies: one good, one ok, one cringe"),
  })),
});
export type PhoneBatch = z.infer<typeof PhoneBatch>;

export const InviteBatch = z.object({
  invites: z.array(z.object({
    kind: z.enum(ENJOY_KINDS),
    icon: short(16).describe("one emoji"),
    text: short(120).describe("the invite, ends with a question or a nudge"),
  })),
});
export type InviteBatch = z.infer<typeof InviteBatch>;

export const ReportCard = z.object({
  title: short(60).describe("a funny title for this student, with one emoji"),
  lines: z.array(short(200)).describe("3 short roast-but-kind lines about how the semester went, based on the stats"),
  tip: short(250).describe("one genuinely useful real-life tip about balancing college work and rest"),
});
export type ReportCard = z.infer<typeof ReportCard>;

/** Stats the report card is written from (all numbers; no personal data). */
export const ReportContext = z.object({
  outcome: z.enum(["won", "hearts", "energy"]),
  levelReached: z.number().int().min(0).max(5), // 0 = custom run
  survivedSeconds: z.number().int().min(0).optional(),
  levelName: z.string().max(40),
  aura: z.number().int().min(0),
  done: z.number().int().min(0),
  missed: z.number().int().min(0),
  bestCombo: z.number().int().min(0),
  partiesWent: z.number().int().min(0),
  partiesSkipped: z.number().int().min(0),
  orders: z.number().int().min(0),
  breakSeconds: z.number().min(0),
  missedBy: z.record(z.string(), z.number().int().min(0)),
});
export type ReportContext = z.infer<typeof ReportContext>;

export const AiRequest = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("phone"), count: z.number().int().min(1).max(8) }),
  z.object({ kind: z.literal("invite") }),
  z.object({ kind: z.literal("report"), context: ReportContext }),
]);
export type AiRequest = z.infer<typeof AiRequest>;
