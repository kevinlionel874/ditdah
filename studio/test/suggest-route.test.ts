import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/suggest/route";
import { AI_CALLS_PER_MINUTE } from "@/lib/suggest-core";

function req(body: unknown, headers?: HeadersInit): Request {
  return new Request("http://localhost/api/suggest", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers,
  });
}

function aiReply(content: string): Response {
  return Response.json({ choices: [{ message: { content } }] });
}

const ENV = ["AI_API_KEY", "AI_BASE_URL", "AI_MODEL"] as const;

describe("POST /api/suggest", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("AI_API_KEY", "secret-key");
    vi.stubEnv("AI_BASE_URL", "https://ai.example/v1/");
    vi.stubEnv("AI_MODEL", "test-model");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("returns AI suggestions, calling the chat API with the key", async () => {
    fetchMock.mockResolvedValue(
      aiReply('{"words":["hello","help","hell"],"phrases":["how are you"]}'),
    );
    const res = await POST(req({ text: "hel" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual({
      words: ["hello", "help", "hell"],
      phrases: ["how are you"],
      source: "ai",
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://ai.example/v1/chat/completions");
    expect(init.headers.Authorization).toBe("Bearer secret-key");
    const sent = JSON.parse(init.body);
    expect(sent.model).toBe("test-model");
    expect(sent.max_tokens).toBe(120);
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(res.headers.get("Server-Timing")).toMatch(/^ai;dur=\d+;desc="test-model"$/);
  });

  it("waits 5 s and asks for the next word when the text ends in a space, 2.5 s mid-word", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    fetchMock.mockImplementation(async () => aiReply('{"words":["help","to","a"],"phrases":["help please"]}'));

    const next = await (await POST(req({ text: "i need " }))).json();
    expect(next).toMatchObject({ source: "ai", words: ["help", "to", "a"] });
    expect(timeout).toHaveBeenLastCalledWith(5000);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).messages[0].content).toContain("3 likely next words");

    await POST(req({ text: "i need w" }));
    expect(timeout).toHaveBeenLastCalledWith(2500);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).messages[0].content).toContain("unfinished word");
    timeout.mockRestore();
  });

  it("uses a reply that max_tokens cut off after the JSON", async () => {
    fetchMock.mockResolvedValue(aiReply('{"words": ["help", "tell"], "phrases": ["help me with"], "style": "'));
    const body = await (await POST(req({ text: "can you " }))).json();
    expect(body.source).toBe("ai");
    expect(body.words.slice(0, 2)).toEqual(["help", "tell"]);
    expect(body.phrases).toEqual(["help me with"]);
  });

  it("reports the AI call's time and model on a fallback too, but not when the AI was never called", async () => {
    fetchMock.mockRejectedValue(new DOMException("timed out", "TimeoutError"));
    const res = await POST(req({ text: "he" }));
    expect((await res.json()).reason).toBe("timeout");
    expect(res.headers.get("Server-Timing")).toMatch(/^ai;dur=\d+;desc="test-model"$/);

    vi.stubEnv("AI_MODEL", "");
    expect((await POST(req({ text: "he" }))).headers.get("Server-Timing")).toBeNull();
  });

  it("tops up words from the fallback list", async () => {
    fetchMock.mockResolvedValue(aiReply('{"words":["zebra"],"phrases":["go home"]}'));
    const body = await (await POST(req({ text: "z" }))).json();
    expect(body.source).toBe("ai");
    expect(body.words[0]).toBe("zebra");
    for (const w of body.words) expect(w.startsWith("z")).toBe(true);
    expect(new Set(body.words).size).toBe(body.words.length);
  });

  it("falls back when fetch fails or times out", async () => {
    fetchMock.mockRejectedValue(new DOMException("timed out", "TimeoutError"));
    const body = await (await POST(req({ text: "i need " }))).json();
    expect(body.source).toBe("fallback");
    expect(body.reason).toBe("timeout");
    expect(body.phrases).toEqual(["help please", "water please"]);
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    expect((await (await POST(req({ text: "a" }))).json()).reason).toBe("network");
  });

  it("falls back on a non-OK status and says which", async () => {
    fetchMock.mockResolvedValue(new Response("boom", { status: 401 }));
    expect(await (await POST(req({ text: "a" }))).json()).toMatchObject({ source: "fallback", reason: "http-401" });
  });

  it("falls back on a reply that is not the expected JSON", async () => {
    fetchMock.mockResolvedValue(aiReply("I think you mean hello"));
    expect(await (await POST(req({ text: "h" }))).json()).toMatchObject({ source: "fallback", reason: "unusable-reply" });
    fetchMock.mockResolvedValue(new Response("not json"));
    expect((await (await POST(req({ text: "h" }))).json()).reason).toBe("unusable-reply");
  });

  it("falls back when a reasoning model spends every token thinking", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ choices: [{ message: { content: null, reasoning_content: "We need..." }, finish_reason: "length" }] }),
    );
    expect(await (await POST(req({ text: "h" }))).json()).toMatchObject({ source: "fallback", reason: "unusable-reply" });
  });

  it("ignores spaces and quotes pasted around the settings", async () => {
    vi.stubEnv("AI_API_KEY", ' "secret-key" ');
    vi.stubEnv("AI_BASE_URL", "'https://ai.example/v1'\n");
    vi.stubEnv("AI_MODEL", " test-model ");
    fetchMock.mockResolvedValue(aiReply('{"words":["hello"],"phrases":[]}'));
    expect((await (await POST(req({ text: "hel" }))).json()).source).toBe("ai");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://ai.example/v1/chat/completions");
    expect(init.headers.Authorization).toBe("Bearer secret-key");
    expect(JSON.parse(init.body).model).toBe("test-model");
  });

  it.each(ENV)("uses the fallback without calling the AI when %s is missing", async (name) => {
    vi.stubEnv(name, "");
    const res = await POST(req({ text: "he" }));
    const body = await res.json();
    expect(body.source).toBe("fallback");
    expect(body.reason).toBe("not-configured");
    expect(body.words).toHaveLength(3);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("rejects text longer than 500 characters with 400, and accepts exactly 500", async () => {
    const res = await POST(req({ text: "a".repeat(501) }));
    expect(res.status).toBe(400);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    fetchMock.mockResolvedValue(aiReply('{"words":["a"],"phrases":[]}'));
    expect((await POST(req({ text: "a".repeat(500) }))).status).toBe(200);
  });

  it("rejects missing or non-string text and invalid JSON with 400", async () => {
    for (const body of [{}, { text: 5 }, { text: null }, "not json", "null"]) {
      expect((await POST(req(body))).status).toBe(400);
    }
  });

  it("uses the fallback without calling the AI once an IP is over the limit", async () => {
    fetchMock.mockImplementation(async () => aiReply('{"words":["hello"],"phrases":[]}'));
    const ip = { "x-forwarded-for": "203.0.113.7, 10.0.0.1" };
    for (let i = 0; i < AI_CALLS_PER_MINUTE; i++) {
      expect((await (await POST(req({ text: "hel" }, ip))).json()).source).toBe("ai");
    }
    fetchMock.mockClear();
    const over = await POST(req({ text: "hel" }, ip));
    expect(over.status).toBe(200);
    expect(over.headers.get("Cache-Control")).toBe("no-store");
    const body = await over.json();
    expect(body.source).toBe("fallback");
    expect(body.reason).toBe("rate-limited");
    expect(body.words.length).toBeGreaterThan(0);
    expect(fetchMock).not.toHaveBeenCalled();

    const other = await POST(req({ text: "hel" }, { "x-forwarded-for": "198.51.100.2" }));
    expect((await other.json()).source).toBe("ai");
  });

  it("does not log the text", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
    fetchMock.mockRejectedValue(new Error("network"));
    await POST(req({ text: "private words" }));
    for (const s of spies) expect(s).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});
