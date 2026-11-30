import { describe, expect, it } from "vitest";
import { DEFAULT_PHRASES, phraseCommand } from "@/lib/phrases";

describe("DEFAULT_PHRASES", () => {
  it("has the eight default phrases", () => {
    expect(DEFAULT_PHRASES).toEqual([
      "Yes",
      "No",
      "I need help",
      "Thank you",
      "Please wait",
      "I'm in pain",
      "Please call someone",
      "I'm okay",
    ]);
  });
});

describe("phraseCommand", () => {
  it.each([
    ["1", 0],
    ["3", 2],
    [" 8 ", 7],
  ])("maps %j to %i", (line, index) => {
    expect(phraseCommand(line)).toBe(index);
  });

  it.each(["9", "0", "12", "a", "", "1 2"])("returns null for %j", (line) => {
    expect(phraseCommand(line)).toBeNull();
  });
});
