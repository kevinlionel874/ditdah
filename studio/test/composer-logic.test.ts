import { describe, expect, it } from "vitest";
import { handleEnter, reduceComposer, unitForWpm, UNKNOWN_HINT } from "../lib/composer-logic";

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

describe("handleEnter", () => {
  it("speaks the current line and starts a new one", () => {
    expect(handleEnter("hello\nsee you")).toEqual({ text: "hello\nsee you\n", speak: "see you" });
  });

  it("speaks the phrase for a lone digit and clears the line", () => {
    expect(handleEnter("hello\n3")).toEqual({ text: "hello\n", speak: "I need help" });
    expect(handleEnter("1", ["Hi", "x", "x", "x", "x", "x", "x", "x"])).toEqual({ text: "", speak: "Hi" });
  });

  it("speaks digits outside 1-8 as ordinary text", () => {
    expect(handleEnter("9")).toEqual({ text: "9\n", speak: "9" });
  });

  it("speaks nothing for an empty line but still starts a new line", () => {
    expect(handleEnter("hi\n")).toEqual({ text: "hi\n\n", speak: null });
  });
});

describe("unitForWpm", () => {
  it("is 1200 / wpm", () => {
    expect(unitForWpm(10)).toBe(120);
    expect(unitForWpm(20)).toBe(60);
  });
});
