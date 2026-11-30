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
const AI_TIMEOUT_MS = 1500;
const HEADERS = { "Cache-Control": "no-store" };

// Past the limit the caller gets the built-in list, so someone hammering the public URL can't spend the AI credits.
const aiLimiter = createRateLimiter({ limit: AI_CALLS_PER_MINUTE, windowMs: 60_000 });

/** The caller's IP: the first x-forwarded-for entry, which Vercel sets. */
function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

type Source = "ai" | "fallback";

function respond(body: Suggestions & { source: Source }): Response {
  return Response.json(body, { headers: HEADERS });
}

function fallbackResponse(text: string): Response {
  return respond({ ...fallbackSuggest(text), source: "fallback" });
}

/** Ask the AI for suggestions. Returns null when the call fails or the reply is unusable. */
async function askAi(text: string, apiKey: string, baseUrl: string, model: string): Promise<Suggestions | null> {
  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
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
    if (!res.ok) return null;
    const data: unknown = await res.json();
    const content = (data as { choices?: { message?: { content?: unknown } }[] })?.choices?.[0]?.message?.content;
    if (typeof content !== "string") return null;
    const cleaned = cleanResponse(content, currentWord(text));
    return cleaned.words.length === 0 && cleaned.phrases.length === 0 ? null : cleaned;
  } catch {
    // Timeout, network error or bad JSON. Nothing is logged, because the error may quote the text.
    return null;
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

  const apiKey = process.env.AI_API_KEY;
  const baseUrl = process.env.AI_BASE_URL;
  const model = process.env.AI_MODEL;
  if (!apiKey || !baseUrl || !model) return fallbackResponse(text);
  if (!aiLimiter.allow(clientIp(request))) return fallbackResponse(text);

  const ai = await askAi(text, apiKey, baseUrl, model);
  if (ai === null) return fallbackResponse(text);

  const words =
    ai.words.length >= MAX_WORDS
      ? ai.words
      : [...ai.words, ...fallbackWords(currentWord(text), MAX_WORDS - ai.words.length, ai.words)];
  return respond({ words, phrases: ai.phrases, source: "ai" });
}
