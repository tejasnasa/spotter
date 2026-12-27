import { describe, expect, it } from "vitest";
import { parseEnv } from "@/env";

describe("parseEnv", () => {
  it("accepts a valid configuration with AI_MODE=off", () => {
    const env = parseEnv({
      DATABASE_URL: "postgresql://localhost:5432/spotter",
      AI_MODE: "off",
    });

    expect(env.DATABASE_URL).toBe("postgresql://localhost:5432/spotter");
    expect(env.AI_MODE).toBe("off");
    expect(env.DEEPSEEK_MODEL).toBe("deepseek-flash");
    expect(env.AI_DAILY_CAP).toBe(300);
  });

  it("rejects missing DATABASE_URL without printing secret values", () => {
    expect(() =>
      parseEnv({
        DATABASE_URL: "",
        DEEPSEEK_API_KEY: "super-secret-value",
        AI_MODE: "off",
      }),
    ).toThrow(/DATABASE_URL/);
  });

  it("rejects AI_MODE=fake in production deployments", () => {
    expect(() =>
      parseEnv({
        DATABASE_URL: "postgresql://localhost:5432/spotter",
        AI_MODE: "fake",
        VERCEL_ENV: "production",
      }),
    ).toThrow(/AI_MODE=fake is not allowed in production/);
  });

  it("requires DEEPSEEK_API_KEY when AI_MODE=live", () => {
    expect(() =>
      parseEnv({
        DATABASE_URL: "postgresql://localhost:5432/spotter",
        AI_MODE: "live",
      }),
    ).toThrow(/DEEPSEEK_API_KEY/);
  });
});
