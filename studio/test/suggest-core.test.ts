import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { FALLBACK_WORDS } from "@/lib/fallback-words";
import {
  AI_TIMEOUT_MS,
  NEXT_WORD_TIMEOUT_MS,
  aiTimeoutFor,
  buildMessages,
  cleanResponse,
  fallbackSuggest,
  fallbackWords,
  firstJsonObject,
  stripReasoning,
  wantsNextWord,
} from "@/lib/suggest-core";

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

  it("asks to complete the half-typed word mid-word", () => {
    expect(buildMessages("i need w")[0].content).toContain("start with the last, unfinished word");
  });

  it("asks for the next word when the text ends between words", () => {
    for (const text of ["i need ", "", "hello\n"]) {
      const system = buildMessages(text)[0].content;
      expect(system).toContain("3 likely next words");
      expect(system).not.toContain("unfinished word");
    }
  });
});

describe("wantsNextWord and aiTimeoutFor", () => {
  it("waits longer when the next word is wanted", () => {
    expect(wantsNextWord("i need ")).toBe(true);
    expect(wantsNextWord("")).toBe(true);
    expect(wantsNextWord("i need w")).toBe(false);
    expect(aiTimeoutFor("i need ")).toBe(NEXT_WORD_TIMEOUT_MS);
    expect(aiTimeoutFor("i need w")).toBe(AI_TIMEOUT_MS);
    expect(NEXT_WORD_TIMEOUT_MS).toBeGreaterThan(AI_TIMEOUT_MS);
  });
});

describe("firstJsonObject", () => {
  it("takes the first complete object, ignoring text and a second object after it", () => {
    expect(firstJsonObject('ok {"words":["a"]} and {"words":["b"]} done')).toEqual({ words: ["a"] });
  });

  it("skips a brace in prose that isn't JSON", () => {
    expect(firstJsonObject('use {this}: {"words":["a"]}')).toEqual({ words: ["a"] });
  });

  it("ignores braces inside strings", () => {
    expect(firstJsonObject('{"phrases":["a } b", "c { d"]}')).toEqual({ phrases: ["a } b", "c { d"] });
  });

  it("keeps the complete part of a reply that max_tokens cut off while it wrote extra keys", () => {
    // A real reply for "can you " from meta-models/muse-spark-open.
    const raw = '{"words": ["please", "possibly", "perhaps"], "phrases": ["help me with", "tell me more"], "words": ["';
    expect(firstJsonObject(raw)).toEqual({
      words: ["please", "possibly", "perhaps"],
      phrases: ["help me with", "tell me more"],
    });
  });

  it("returns null when there is no object", () => {
    for (const raw of ["", "no json", "[1,2]", "{bad", '{"words": ["a"']) expect(firstJsonObject(raw)).toBeNull();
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
