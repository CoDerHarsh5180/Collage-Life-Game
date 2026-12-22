import type { z } from "zod";
import type { AiRequest } from "./schemas";

// Browser side of the AI route. Never throws and never blocks the game: on any problem it returns null
// and the caller keeps using local content.

/** Set after the server says AI isn't configured (no API key), so we stop asking for this session. */
let disabled = false;

export async function askAI<T extends z.ZodType>(req: AiRequest, schema: T, timeoutMs: number): Promise<z.infer<T> | null> {
  if (disabled) return null;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(req),
      signal: abort.signal,
    });
    if (res.status === 503) disabled = true;
    if (!res.ok) return null;
    const parsed = schema.safeParse(await res.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null; // timeout, offline, bad JSON
  } finally {
    clearTimeout(timer);
  }
}
