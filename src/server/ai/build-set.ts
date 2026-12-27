import OpenAI from "openai";
import { z } from "zod";
import { BANNED_COPY_WORDS } from "@/content/copy";
import { getAllowedMoves, type Level, type Place } from "@/content/moves";
import { buildFallbackSet, type PlannedSet } from "./fallback";
import { checkDailyNoteSafety } from "../safety";

const aiMoveSchema = z.object({
  id: z.string(),
  effort: z.enum(["easy", "steady"]),
});

const aiSetSchema = z.object({
  headline: z.string().min(2).max(48),
  reason: z.string().min(4).max(120),
  moves: z.array(aiMoveSchema).min(2).max(4),
});

function hasBannedWord(text: string): boolean {
  const lower = text.toLowerCase();
  return BANNED_COPY_WORDS.some((w) => new RegExp(`\\b${w}\\b`, "i").test(lower));
}

export function isAiLive(): boolean {
  return (process.env.AI_MODE ?? "off") === "live" && Boolean(process.env.DEEPSEEK_API_KEY);
}

export interface BuildSetWithAiInput {
  level: Level;
  minutes: number;
  place: Place;
  recentMoveIds: string[];
  note?: string;
  kind?: "daily" | "comeback";
}

export async function buildSetWithAi(input: BuildSetWithAiInput): Promise<{
  plan: PlannedSet;
  outcome: "ok" | "fallback" | "blocked";
  durationMs: number;
  tokens: number;
}> {
  const safety = checkDailyNoteSafety(input.note);
  if (safety.blocked) {
    return {
      plan: buildFallbackSet({ ...input, kind: "comeback" }),
      outcome: "blocked",
      durationMs: 0,
      tokens: 0,
    };
  }

  const mode = process.env.AI_MODE ?? "off";
  const apiKey = process.env.DEEPSEEK_API_KEY;

  if (mode !== "live" || !apiKey) {
    return {
      plan: buildFallbackSet(input),
      outcome: "fallback",
      durationMs: 0,
      tokens: 0,
    };
  }

  const allowed = getAllowedMoves(input.place);
  const allowedIds = new Set(allowed.map((m) => m.id));
  const started = Date.now();

  try {
    const client = new OpenAI({
      apiKey,
      baseURL: "https://api.deepseek.com",
      timeout: 8_000,
      maxRetries: 0,
    });

    const completion = await client.chat.completions.create({
      model: process.env.DEEPSEEK_MODEL ?? "deepseek-flash",
      reasoning_effort: "none",
      response_format: { type: "json_object" },
      max_tokens: 400,
      messages: [
        {
          role: "system",
          content:
            'You are Spotter, a gentle beginner fitness planner. Respond ONLY with a valid JSON object matching: {"headline": string, "reason": string, "moves": [{"id": string, "effort": "easy"|"steady"}]}. Use only allowed move ids. Never use guilt words, streaks, calories, or medical claims.',
        },
        {
          role: "user",
          content: JSON.stringify({
            level: input.level,
            minutes: input.minutes,
            place: input.place,
            kind: input.kind ?? "daily",
            allowedMoveIds: allowed.map((m) => m.id),
            recentMoveIds: input.recentMoveIds.slice(0, 8),
            note: (input.note ?? "").slice(0, 140),
          }),
        },
      ],
    } as never);

    const raw = completion.choices[0]?.message?.content?.trim() ?? "";
    const durationMs = Date.now() - started;
    const tokens = completion.usage?.total_tokens ?? 0;

    if (!raw) {
      return { plan: buildFallbackSet(input), outcome: "fallback", durationMs, tokens };
    }

    const parsed = aiSetSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return { plan: buildFallbackSet(input), outcome: "fallback", durationMs, tokens };
    }

    if (hasBannedWord(parsed.data.headline) || hasBannedWord(parsed.data.reason)) {
      return { plan: buildFallbackSet(input), outcome: "fallback", durationMs, tokens };
    }

    const validMoves = parsed.data.moves.filter((m) => allowedIds.has(m.id));
    if (validMoves.length < 2) {
      return { plan: buildFallbackSet(input), outcome: "fallback", durationMs, tokens };
    }

    const plannedMoves = validMoves.map((m) => {
      const def = allowed.find((a) => a.id === m.id)!;
      const targetLevel: Level = m.effort === "easy" ? "starter" : input.level;
      return {
        moveId: def.id,
        target: def.targets[targetLevel],
        unit: def.unit,
        effort: m.effort,
      };
    });

    return {
      plan: {
        headline: parsed.data.headline,
        reason: parsed.data.reason,
        moves: plannedMoves,
        origin: "ai",
      },
      outcome: "ok",
      durationMs,
      tokens,
    };
  } catch {
    return {
      plan: buildFallbackSet(input),
      outcome: "fallback",
      durationMs: Date.now() - started,
      tokens: 0,
    };
  }
}
