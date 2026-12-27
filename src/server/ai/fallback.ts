import {
  estimateMoveSeconds,
  getAllowedMoves,
  type Level,
  type MoveDefinition,
  type Place,
} from "@/content/moves";

export interface PlannedMove {
  moveId: string;
  target: number;
  unit: "reps" | "seconds";
  effort: "easy" | "steady";
}

export interface PlannedSet {
  headline: string;
  reason: string;
  moves: PlannedMove[];
  origin: "ai" | "fallback";
}

export interface FallbackInput {
  level: Level;
  minutes: number;
  place: Place;
  recentMoveIds: string[];
  kind?: "daily" | "comeback";
}

export function buildFallbackSet(input: FallbackInput): PlannedSet {
  const allowed = getAllowedMoves(input.place);
  const recentSet = new Set(input.recentMoveIds);
  const isComeback = input.kind === "comeback";
  const maxMoves = isComeback ? 2 : input.minutes <= 4 ? 2 : input.minutes <= 7 ? 3 : 4;
  const maxSeconds = (isComeback ? 2 : Math.min(10, Math.max(2, input.minutes))) * 60;

  // Deterministic ordering: prefer moves not done recently, then stable by id
  const sorted = [...allowed].sort((a, b) => {
    const aRecent = recentSet.has(a.id) ? 1 : 0;
    const bRecent = recentSet.has(b.id) ? 1 : 0;
    if (aRecent !== bRecent) return aRecent - bRecent;
    return a.id.localeCompare(b.id);
  });

  const picked: MoveDefinition[] = [];
  const usedGroups = new Set<string>();
  let totalSeconds = 0;

  // First pass: diversify movement groups
  for (const move of sorted) {
    if (picked.length >= maxMoves) break;
    if (usedGroups.has(move.group)) continue;
    const target = move.targets[isComeback ? "starter" : input.level];
    const secs = estimateMoveSeconds(move, target) + 15;
    if (totalSeconds + secs <= maxSeconds || picked.length < 2) {
      picked.push(move);
      usedGroups.add(move.group);
      totalSeconds += secs;
    }
  }

  // Second pass: fill remaining slots if needed
  for (const move of sorted) {
    if (picked.length >= maxMoves) break;
    if (picked.some((p) => p.id === move.id)) continue;
    const target = move.targets[isComeback ? "starter" : input.level];
    const secs = estimateMoveSeconds(move, target) + 15;
    if (totalSeconds + secs <= maxSeconds || picked.length < 2) {
      picked.push(move);
      totalSeconds += secs;
    }
  }

  const moves: PlannedMove[] = picked.map((move) => ({
    moveId: move.id,
    target: move.targets[isComeback ? "starter" : input.level],
    unit: move.unit,
    effort: isComeback ? "easy" : "steady",
  }));

  return {
    headline: isComeback ? "Good to see you" : "Small set, steady pace",
    reason: isComeback
      ? "Two gentle moves to ease back in."
      : "Picked from our starter sets to fit your time and space.",
    moves,
    origin: "fallback",
  };
}
