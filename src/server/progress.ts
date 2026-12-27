/**
 * Calculates steps earned for a move.
 * Every move is worth 10 steps, spread over its reps.
 * Zero reps earns 0 steps. Never exceeds 10.
 */
export function computeStepsForMove(repsDone: number, target: number): number {
  if (target <= 0 || repsDone <= 0) return 0;
  const ratio = Math.min(1, repsDone / target);
  return Math.min(10, Math.max(0, Math.round(ratio * 10)));
}
