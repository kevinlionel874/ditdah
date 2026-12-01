import {
  AI_CALLS_PER_MINUTE,
  MAX_WORDS,
  buildMessages,
  cleanResponse,
  fallbackSuggest,
  fallbackWords,
  type Suggestions,
} from "@/lib/suggest-core";
import { createRateLimiter } from "@/lib/rate-limit";
import { currentWord } from "@/lib/text-edit";

const MAX_TEXT_LENGTH = 500;
// A Morse letter takes over a second to key, so a suggestion that takes 2.5 s still arrives in time.
const AI_TIMEOUT_MS = 2500;
const HEADERS = { "Cache-Control": "no-store" };

/**
 * A standard Server-Timing header with how long the AI call took and which model
 * answered, so slowness can be diagnosed from the outside. Neither is secret.
 */
function aiTiming(ms: number, model: string): Record<string, string> {
  const name = model.replace(/[^\x20-\x7e]|["\\]/g, "");
  return { "Server-Timing": `ai;dur=${Math.round(ms)};desc="${name}"` };
}

// Past the limit the caller gets the built-in list, so someone hammering the public URL can't spend the AI credits.
const aiLimiter = createRateLimiter({ limit: AI_CALLS_PER_MINUTE, windowMs: 60_000 });

/** The caller's IP: the first x-forwarded-for entry, which Vercel sets. */
function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

type Source = "ai" | "fallback";

/**
 * Why the built-in list was used, sent with every fallback so a broken setup can be
 * diagnosed from the outside. It never contains the text or the key.
 * "unusable-reply" includes a reasoning model that spent max_tokens thinking.
 */
type FallbackReason = "not-configured" | "rate-limited" | "timeout" | "network" | `http-${number}` | "unusable-reply";

function respond(
  body: Suggestions & { source: Source; reason?: FallbackReason },
  extraHeaders: Record<string, string> = {},
): Response {
  return Response.json(body, { headers: { ...HEADERS, ...extraHeaders } });
}

function fallbackResponse(text: string, reason: FallbackReason, extraHeaders?: Record<string, string>): Response {
  return respond({ ...fallbackSuggest(text), source: "fallback", reason }, extraHeaders);
}

/** An environment variable without the spaces or quotes a paste can leave around it. */
function readEnv(name: string): string {
  return (process.env[name] ?? "").trim().replace(/^(["'])(.*)\1$/, "$2");
}

function isTimeout(error: unknown): boolean {
  return error instanceof Error && error.name === "TimeoutError";
}

/** Ask the AI for suggestions. Returns why it failed instead when the call fails or the reply is unusable. */
async function askAi(
  text: string,
  apiKey: string,
  baseUrl: string,
  model: string,
): Promise<Suggestions | FallbackReason> {
  // Nothing in here is logged, because an error may quote the text.
  let res: Response;
  try {
    res = await fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages: buildMessages(text),
        temperature: 0.3,
        max_tokens: 120,
      }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    return isTimeout(error) ? "timeout" : "network";
  }
  if (!res.ok) return `http-${res.status}`;
  try {
    const data: unknown = await res.json();
    const content = (data as { choices?: { message?: { content?: unknown } }[] })?.choices?.[0]?.message?.content;
    if (typeof content !== "string") return "unusable-reply";
    const cleaned = cleanResponse(content, currentWord(text));
    return cleaned.words.length === 0 && cleaned.phrases.length === 0 ? "unusable-reply" : cleaned;
  } catch (error) {
    return isTimeout(error) ? "timeout" : "unusable-reply";
  }
}

export async function POST(request: Request): Promise<Response> {
  let text: unknown;
  try {
    text = ((await request.json()) as { text?: unknown } | null)?.text;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400, headers: HEADERS });
  }
  if (typeof text !== "string" || text.length > MAX_TEXT_LENGTH) {
    return Response.json(
      { error: `"text" must be a string of at most ${MAX_TEXT_LENGTH} characters` },
      { status: 400, headers: HEADERS },
    );
  }

  const apiKey = readEnv("AI_API_KEY");
  const baseUrl = readEnv("AI_BASE_URL");
  const model = readEnv("AI_MODEL");
  if (!apiKey || !baseUrl || !model) return fallbackResponse(text, "not-configured");
  if (!aiLimiter.allow(clientIp(request))) return fallbackResponse(text, "rate-limited");

  const started = performance.now();
  const ai = await askAi(text, apiKey, baseUrl, model);
  const timing = aiTiming(performance.now() - started, model);
  if (typeof ai === "string") return fallbackResponse(text, ai, timing);

  const words =
    ai.words.length >= MAX_WORDS
      ? ai.words
      : [...ai.words, ...fallbackWords(currentWord(text), MAX_WORDS - ai.words.length, ai.words)];
  return respond({ words, phrases: ai.phrases, source: "ai" }, timing);
}
