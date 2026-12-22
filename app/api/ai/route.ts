import { ApiError, GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { AiRequest, InviteBatch, PhoneBatch, ReportCard, type ReportContext } from "@/lib/ai/schemas";

// POST /api/ai { kind: "phone" | "invite" | "report", ... } -> JSON matching the schema, or an error.
// The game never waits on this: any error, refusal or slow reply means the client uses local content.

// Tried in order: when one is overloaded (503), rate-limited (429) or slow, the next one gets the request.
const MODELS = [...new Set([process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", "gemini-2.5-flash"])];
const TIMEOUT_MS = 12_000; // per model

const VOICE = `You write content for "One More Tab", a funny pixel-art game about Indian college life.
Voice: Gen Z, lowercase, playful, short. Hinglish words are fine (yaar, bhai, chai, maggi) but keep it readable in English.
Keep everything kind and PG: no slurs, no romance beyond light crushes, no alcohol or drugs, no real people or brands.`;

function phonePrompt(count: number): string {
  return `Write ${count} different text messages a college student gets during class, from a mix of: Mom, Dad, bestie, crush, roommate, group chat, senior.
Each message gets exactly 3 reply options: one "good" (warm, responsible or funny-kind), one "ok" (lazy but fine), one "cringe" (rude, try-hard or awkward).
Make the cringe one funny, not mean. Vary the senders and topics (food, notes, money, plans, exams, family).`;
}

const INVITE_PROMPT = `Write one party or fun-event invite for each of these kinds: freshers (freshers party), djNight (DJ night),
birthday (a friend's birthday), cricket (hostel cricket match), movie (movie night), fest (college fest).
Each is a short message that tempts the student to come, like "DJ night on the terrace 🪩 you pulling up?".`;

function reportPrompt(c: ReportContext): string {
  const result = c.outcome === "won" ? "survived the whole semester" : c.outcome === "hearts" ? "failed academically" : "burnt out (energy hit zero)";
  const where = c.levelReached === 0
    ? `in a ${c.levelName}, lasting ${c.survivedSeconds ?? 0} seconds`
    : `reaching week ${c.levelReached} (${c.levelName})`;
  return `Write an end-of-semester report card for a player who ${result}, ${where}.
Their stats: aura score ${c.aura}, tasks done ${c.done}, missed ${c.missed} (by panel: ${JSON.stringify(c.missedBy)}),
best combo ${c.bestCombo}, parties attended ${c.partiesWent}, parties skipped ${c.partiesSkipped}, food orders ${c.orders},
seconds spent resting ${Math.round(c.breakSeconds)}.
Roast gently and specifically using these numbers. The tip must be real advice a student could use this week.`;
}

/** Gemini answered, but not with something we can use (blocked, empty, or JSON that fails the schema). */
class BadReply extends Error {}

/** No key set: tell the client to stop asking for the rest of the session. */
class NoKey extends Error {}

/** Worth trying the next model: overloaded, rate-limited, gone, or timed out. */
function retryable(error: unknown): boolean {
  if (error instanceof ApiError) return error.status === 404 || error.status === 429 || error.status >= 500;
  return error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError" || /abort/i.test(error.message));
}

async function ask<T extends z.ZodType>(client: GoogleGenAI, prompt: string, schema: T): Promise<z.infer<T>> {
  let lastError: unknown;
  for (const model of MODELS) {
    try {
      return await askModel(client, model, prompt, schema);
    } catch (error) {
      if (!retryable(error)) throw error;
      console.warn(`AI route: ${model} unavailable, trying next model`);
      lastError = error;
    }
  }
  throw lastError;
}

async function askModel<T extends z.ZodType>(client: GoogleGenAI, model: string, prompt: string, schema: T): Promise<z.infer<T>> {
  const response = await client.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction: VOICE,
      responseMimeType: "application/json",
      responseJsonSchema: z.toJSONSchema(schema),
      maxOutputTokens: 8_000,
      abortSignal: AbortSignal.timeout(TIMEOUT_MS),
    },
  });
  const text = response.text;
  if (!text) throw new BadReply(`empty reply (${response.candidates?.[0]?.finishReason ?? response.promptFeedback?.blockReason ?? "unknown"})`);
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new BadReply("reply is not JSON"); }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new BadReply("reply does not match the schema");
  return parsed.data;
}

export async function POST(request: Request) {
  const body = AiRequest.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "bad request" }, { status: 400 });

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new NoKey();
    const client = new GoogleGenAI({ apiKey });
    const req = body.data;
    if (req.kind === "phone") return Response.json(await ask(client, phonePrompt(req.count), PhoneBatch));
    if (req.kind === "invite") return Response.json(await ask(client, INVITE_PROMPT, InviteBatch));
    return Response.json(await ask(client, reportPrompt(req.context), ReportCard));
  } catch (error) {
    // No key, or a key the API rejects (400 API_KEY_INVALID / 401 / 403).
    // 503 tells the client to stop asking for the rest of the session.
    const badKey = error instanceof ApiError
      && (error.status === 401 || error.status === 403 || (error.status === 400 && /api.?key/i.test(error.message)));
    if (error instanceof NoKey || badKey) return Response.json({ error: "ai not configured" }, { status: 503 });
    if (error instanceof ApiError) console.error(`AI route: API error ${error.status}: ${error.message}`);
    else console.error("AI route:", error instanceof Error ? error.message : error);
    return Response.json({ error: "ai unavailable" }, { status: 502 });
  }
}
