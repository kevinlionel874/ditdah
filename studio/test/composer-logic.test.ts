import { describe, expect, it } from "vitest";
import { reduceComposer, unitForWpm, UNKNOWN_HINT } from "../lib/composer-logic";

const empty = { text: "", status: "" };

describe("reduceComposer", () => {
  it("adds a char in lowercase and clears the status", () => {
    const s = reduceComposer({ text: "h", status: UNKNOWN_HINT }, { kind: "char", value: "I" });
    expect(s).toEqual({ text: "hi", status: "" });
  });

  it("types nothing and shows a hint for unknown", () => {
    expect(reduceComposer({ text: "ab", status: "" }, { kind: "unknown" })).toEqual({
      text: "ab",
      status: "Not a letter, try again",
    });
  });

  it("deletes on backspace", () => {
    expect(reduceComposer({ text: "ab", status: "" }, { kind: "backspace" }).text).toBe("a");
  });

  it("starts a new line on enter", () => {
    expect(reduceComposer({ text: "hi", status: "" }, { kind: "enter" }).text).toBe("hi\n");
  });

  it("leaves the text alone on accept", () => {
    expect(reduceComposer({ text: "hi", status: "" }, { kind: "accept" }).text).toBe("hi");
  });

  it("types HELLO WORLD from outputs without doubled spaces", () => {
    const outs = [..."hello"].map((value) => ({ kind: "char" as const, value }));
    const s = [...outs, { kind: "space" as const }, { kind: "space" as const }, ...[..."world"].map((value) => ({ kind: "char" as const, value }))].reduce(reduceComposer, empty);
    expect(s.text).toBe("hello world");
  });
});

describe("unitForWpm", () => {
  it("is 1200 / wpm", () => {
    expect(unitForWpm(10)).toBe(120);
    expect(unitForWpm(20)).toBe(60);
  });
});
