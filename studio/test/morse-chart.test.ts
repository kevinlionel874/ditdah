import { describe, expect, it } from "vitest";
import { chartRows } from "@/lib/morse-chart";

describe("chartRows", () => {
  const { letters, digits } = chartRows();

  it("has 26 letters in order and 10 digits in order", () => {
    expect(letters.map((r) => r.char).join("")).toBe("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
    expect(digits.map((r) => r.char).join("")).toBe("0123456789");
  });

  it("takes patterns from the decoder table", () => {
    expect(letters.find((r) => r.char === "A")?.pattern).toBe(".-");
    expect(digits.find((r) => r.char === "0")?.pattern).toBe("-----");
  });

  it("leaves out punctuation", () => {
    expect(chartRows({ A: ".-", ".": ".-.-.-" }).letters).toHaveLength(1);
  });
});
