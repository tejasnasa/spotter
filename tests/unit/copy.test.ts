import { describe, expect, it } from "vitest";
import { BANNED_COPY_WORDS, COPY } from "@/content/copy";

function collectStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(collectStrings);
  if (value && typeof value === "object") {
    return Object.values(value).flatMap(collectStrings);
  }
  return [];
}

describe("copy.ts", () => {
  it("contains no banned guilt or streak words", () => {
    const allText = collectStrings(COPY).join(" ").toLowerCase();
    for (const word of BANNED_COPY_WORDS) {
      const pattern = new RegExp(`\\b${word}\\b`, "i");
      expect(allText).not.toMatch(pattern);
    }
  });
});
