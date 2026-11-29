import { describe, expect, it } from "vitest";
import {
  acceptSuggestion,
  applyOutput,
  currentLine,
  currentWord,
  elementsSaved,
  newLine,
} from "@/lib/text-edit";

describe("applyOutput", () => {
  it("appends a lowercased char", () => {
    expect(applyOutput("hi", { kind: "char", value: "T" })).toBe("hit");
  });
  it("appends a space once, never doubled", () => {
    expect(applyOutput("hi", { kind: "space" })).toBe("hi ");
    expect(applyOutput("hi ", { kind: "space" })).toBe("hi ");
  });
  it("ignores a space on empty text or after a newline", () => {
    expect(applyOutput("", { kind: "space" })).toBe("");
    expect(applyOutput("a\n", { kind: "space" })).toBe("a\n");
  });
  it("removes the last character, and is safe on empty text", () => {
    expect(applyOutput("abc", { kind: "backspace" })).toBe("ab");
    expect(applyOutput("", { kind: "backspace" })).toBe("");
  });
  it("leaves text unchanged for enter, accept and unknown", () => {
    for (const kind of ["enter", "accept", "unknown"] as const) {
      expect(applyOutput("abc", { kind })).toBe("abc");
    }
  });
});

describe("currentLine and currentWord", () => {
  it("returns the text after the last newline", () => {
    expect(currentLine("one\ntwo three")).toBe("two three");
    expect(currentLine("one\n")).toBe("");
    expect(currentLine("one")).toBe("one");
  });
  it("returns the text after the last space on the current line", () => {
    expect(currentWord("i need w")).toBe("w");
    expect(currentWord("i need ")).toBe("");
    expect(currentWord("hello there\nwor")).toBe("wor");
    expect(currentWord("")).toBe("");
  });
});

describe("acceptSuggestion", () => {
  it("replaces the current word and adds a space", () => {
    expect(acceptSuggestion("i need w", "water")).toBe("i need water ");
  });
  it("appends when there is no current word", () => {
    expect(acceptSuggestion("i need ", "help")).toBe("i need help ");
    expect(acceptSuggestion("", "yes")).toBe("yes ");
  });
  it("accepts a phrase after the last complete word", () => {
    expect(acceptSuggestion("i need ", "help please")).toBe("i need help please ");
    expect(acceptSuggestion("thank", "thank you")).toBe("thank you ");
  });
  it("only touches the current line", () => {
    expect(acceptSuggestion("a\nhe", "hello")).toBe("a\nhello ");
  });
});

describe("elementsSaved", () => {
  it("counts the elements of the letters after the prefix", () => {
    expect(elementsSaved("hel", "hello")).toBe(7); // L .-.. (4) + O --- (3)
    expect(elementsSaved("", "e")).toBe(1);
    expect(elementsSaved("hello", "hello")).toBe(0);
  });
});

describe("newLine", () => {
  it("appends a newline", () => {
    expect(newLine("hi")).toBe("hi\n");
  });
});
