import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { FALLBACK_WORDS } from "@/lib/fallback-words";
import { buildMessages, cleanResponse, fallbackSuggest, fallbackWords, stripReasoning } from "@/lib/suggest-core";

describe("FALLBACK_WORDS", () => {
  it("has about 1,000 unique lowercase words that are valid suggestions", () => {
    expect(FALLBACK_WORDS.length).toBeGreaterThanOrEqual(900);
    expect(new Set(FALLBACK_WORDS).size).toBe(FALLBACK_WORDS.length);
    for (const w of FALLBACK_WORDS) expect(w).toMatch(/^[a-z0-9']{1,40}$/);
  });
});

describe("buildMessages", () => {
  it("sends a system prompt and the text as the user message", () => {
    const m = buildMessages("i need w");
    expect(m).toHaveLength(2);
    expect(m[0].role).toBe("system");
    expect(m[1]).toEqual({ role: "user", content: "i need w" });
  });
});

describe("cleanResponse", () => {
  it("reads valid JSON", () => {
    const raw = '{"words":["hello","help","hell"],"phrases":["how are you","i am fine"]}';
    expect(cleanResponse(raw, "hel")).toEqual({
      words: ["hello", "help", "hell"],
      phrases: ["how are you", "i am fine"],
    });
  });

  it("finds JSON inside extra text", () => {
    const raw = 'Sure! ```json\n{"words":["water"],"phrases":[]}\n``` hope that helps';
    expect(cleanResponse(raw, "w").words).toEqual(["water"]);
  });

  it("drops bad words, wrong prefixes and duplicates, and lowercases", () => {
    const raw = '{"words":["Hello","hello","hel lo","help!","world",5,"hell","helm","held"],"phrases":[]}';
    expect(cleanResponse(raw, "hel").words).toEqual(["hello", "hell", "helm"]);
  });

  it("drops phrases that are too long or not strings, removes newlines, caps at 2", () => {
    const raw = JSON.stringify({
      words: [],
      phrases: ["x".repeat(41), 7, "", "a\nb", "c", "d"],
    });
    expect(cleanResponse(raw, "").phrases).toEqual(["a b", "c"]);
  });

  it("drops the word already typed", () => {
    const raw = '{"words":["hel","Hel","hello","help"],"phrases":[]}';
    expect(cleanResponse(raw, "hel").words).toEqual(["hello", "help"]);
  });

  it("ignores a reasoning model's thinking, even when it contains braces", () => {
    const answer = '{"words":["hello"],"phrases":["how are you"]}';
    expect(cleanResponse(`<think>maybe {"words":["hex"]}? no.</think>\n${answer}`, "he")).toEqual({
      words: ["hello"],
      phrases: ["how are you"],
    });
    expect(cleanResponse(`<THINK>{x}</THINK>${answer}`, "he").words).toEqual(["hello"]);
  });

  it("ignores thinking whose opening tag was in the prompt", () => {
    expect(cleanResponse('they typed {he}, so...</think>\n{"words":["help"],"phrases":[]}', "he").words).toEqual([
      "help",
    ]);
  });

  it("returns empty lists when the thinking was cut off before the answer", () => {
    expect(cleanResponse('<think>The user typed "he". Options: {"words":["he', "he")).toEqual({
      words: [],
      phrases: [],
    });
  });

  it("returns empty lists for junk", () => {
    for (const raw of ["", "no json", "{bad", "[1,2]", '{"words":"x"}']) {
      expect(cleanResponse(raw, "")).toEqual({ words: [], phrases: [] });
    }
  });

  it("property: output always satisfies the suggestion rules", () => {
    fc.assert(
      fc.property(fc.array(fc.string()), fc.array(fc.string()), fc.stringMatching(/^[a-z]{0,3}$/), (w, p, prefix) => {
        const out = cleanResponse(JSON.stringify({ words: w, phrases: p }), prefix);
        expect(out.words.length).toBeLessThanOrEqual(3);
        expect(out.phrases.length).toBeLessThanOrEqual(2);
        for (const x of out.words) {
          expect(x).toMatch(/^[a-z0-9']{1,40}$/);
          expect(x.startsWith(prefix)).toBe(true);
          expect(x).not.toBe(prefix);
        }
        for (const x of out.phrases) {
          expect(x.length).toBeGreaterThanOrEqual(1);
          expect(x.length).toBeLessThanOrEqual(40);
          expect(x).not.toMatch(/[\r\n]/);
        }
      }),
    );
  });
});

describe("stripReasoning", () => {
  it("leaves a reply without thinking alone", () => {
    expect(stripReasoning('{"words":[]}')).toBe('{"words":[]}');
  });

  it("removes every thinking block", () => {
    expect(stripReasoning("<think>a</think>x<think>b</think>y")).toBe("xy");
  });
});

describe("fallbackSuggest", () => {
  it("completes the current word from the list, most common first", () => {
    const { words } = fallbackSuggest("i want th");
    expect(words).toHaveLength(3);
    for (const w of words) expect(w.startsWith("th")).toBe(true);
    expect(words[0]).toBe(FALLBACK_WORDS.find((w) => w.startsWith("th")));
  });

  it("gives the 3 most common words with no current word", () => {
    expect(fallbackSuggest("").words).toEqual(FALLBACK_WORDS.slice(0, 3));
    expect(fallbackSuggest("hello ").words).toEqual(FALLBACK_WORDS.slice(0, 3));
  });

  it("does not suggest the word already typed", () => {
    expect(FALLBACK_WORDS).toContain("he");
    const { words } = fallbackSuggest("i need he");
    expect(words).toHaveLength(3);
    expect(words).not.toContain("he");
    for (const w of words) expect(w.startsWith("he")).toBe(true);
    expect(fallbackWords("HE")).not.toContain("he");
  });

  it("returns nothing for an unknown prefix", () => {
    expect(fallbackSuggest("qzxq").words).toEqual([]);
  });

  it("chooses phrases by simple rules", () => {
    expect(fallbackSuggest("i need ").phrases).toEqual(["help please", "water please"]);
    expect(fallbackSuggest("please thank").phrases).toEqual(["thank you"]);
    expect(fallbackSuggest("hello").phrases).toEqual(["yes please", "no thank you"]);
  });
});
