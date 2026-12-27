import { describe, expect, it } from "vitest";
import { daysBetweenDates, localDate, weekStartForDate } from "@/server/clock";

describe("clock", () => {
  it("computes local date around midnight in Asia/Kolkata", () => {
    const beforeMidnight = new Date("2026-12-27T18:29:00Z"); // 23:59 IST
    const afterMidnight = new Date("2026-12-27T18:31:00Z"); // 00:01 IST next day
    const user = { timezone: "Asia/Kolkata", demoDayOffset: 0 };

    expect(localDate(user, beforeMidnight)).toBe("2026-12-27");
    expect(localDate(user, afterMidnight)).toBe("2026-12-28");
  });

  it("handles daylight saving time zone cleanly", () => {
    const user = { timezone: "America/New_York", demoDayOffset: 0 };
    const springForward = new Date("2026-03-08T06:30:00Z"); // 01:30 EST
    expect(localDate(user, springForward)).toBe("2026-03-08");
  });

  it("applies demoDayOffset", () => {
    const user = { timezone: "UTC", demoDayOffset: 3 };
    const now = new Date("2026-12-27T12:00:00Z");
    expect(localDate(user, now)).toBe("2026-12-30");
  });

  it("computes week start (Monday) and daysBetweenDates", () => {
    expect(weekStartForDate("2026-12-27")).toBe("2026-12-21"); // Sunday -> previous Monday
    expect(weekStartForDate("2026-12-28")).toBe("2026-12-28"); // Monday -> itself
    expect(daysBetweenDates("2026-12-25", "2026-12-27")).toBe(2);
    expect(daysBetweenDates("2026-12-28", "2027-01-02")).toBe(5);
  });
});
