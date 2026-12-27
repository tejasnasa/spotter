import { describe, expect, it } from "vitest";
import { computeStepsForMove } from "@/server/progress";
import { buildFallbackSet } from "@/server/ai/fallback";
import { checkDailyNoteSafety } from "@/server/safety";
import { type Level, type Place } from "@/content/moves";

describe("computeStepsForMove", () => {
  it("scores 0 for zero reps, 5 for half, 10 for full, capped at 10", () => {
    expect(computeStepsForMove(0, 10)).toBe(0);
    expect(computeStepsForMove(5, 10)).toBe(5);
    expect(computeStepsForMove(10, 10)).toBe(10);
    expect(computeStepsForMove(15, 10)).toBe(10);
  });
});

describe("buildFallbackSet", () => {
  const levels: Level[] = ["starter", "easy", "steady"];
  const places: Place[] = ["bedroom", "living_room", "desk"];
  const minutesList = [2, 5, 8, 10];

  it("always returns 2 to 4 valid moves deterministically", () => {
    for (const level of levels) {
      for (const place of places) {
        for (const minutes of minutesList) {
          const first = buildFallbackSet({ level, place, minutes, recentMoveIds: [] });
          const second = buildFallbackSet({ level, place, minutes, recentMoveIds: [] });
          expect(first.moves.length).toBeGreaterThanOrEqual(2);
          expect(first.moves.length).toBeLessThanOrEqual(4);
          expect(first).toEqual(second);
          expect(first.origin).toBe("fallback");
        }
      }
    }
  });
});

describe("checkDailyNoteSafety", () => {
  it("blocks warning signs and allows ordinary tired notes", () => {
    expect(checkDailyNoteSafety("Having chest pain today").blocked).toBe(true);
    expect(checkDailyNoteSafety("I fainted yesterday").blocked).toBe(true);
    expect(checkDailyNoteSafety("Legs are tired from walking").blocked).toBe(false);
    expect(checkDailyNoteSafety("").blocked).toBe(false);
  });
});
