"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { finishMoveAction } from "@/app/actions";
import { RouteDot } from "@/components/route-dot";
import { SpotterButton } from "@/components/ui/button";
import { SpotterCard } from "@/components/ui/card";

export interface PlayerMoveItem {
  id: string;
  moveId: string;
  name: string;
  cue: string;
  easierVersion: string;
  target: number;
  unit: "reps" | "seconds";
  finished: boolean;
}

interface PlayerProps {
  moves: PlayerMoveItem[];
  crewSteps: number;
  routeTarget: number;
}

export function GuidedPlayer({ moves, crewSteps, routeTarget }: PlayerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const initialIndex = Math.max(
    0,
    moves.findIndex((m) => !m.finished),
  );
  const [index, setIndex] = useState(initialIndex);
  const [showEasier, setShowEasier] = useState(false);
  const [reps, setReps] = useState<number>(moves[initialIndex]?.target ?? 0);
  const [stepsEarnedTotal, setStepsEarnedTotal] = useState(0);

  const current = moves[index];
  if (!current || moves.every((m) => m.finished)) {
    return (
      <div className="flex flex-1 flex-col justify-between p-6">
        <div className="space-y-4 pt-12 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-lime)]">
            Done
          </p>
          <h1 className="text-3xl font-bold">Nice showing up</h1>
          <p className="text-sm text-[var(--color-muted)]">
            Your reps moved the crew dot forward.
            {stepsEarnedTotal > 0 && (
              <span className="block pt-1 font-semibold text-[var(--color-lime)]">
                +{stepsEarnedTotal} points for your crew
              </span>
            )}
          </p>
          <SpotterCard className="mt-6">
            <RouteDot
              from={crewSteps}
              to={crewSteps + stepsEarnedTotal}
              target={routeTarget}
            />
          </SpotterCard>
        </div>
        <SpotterButton variant="primary" onClick={() => router.push("/today")}>
          Back to Today
        </SpotterButton>
      </div>
    );
  }

  const previewSteps =
    current.target > 0 ? Math.min(10, Math.round((reps / current.target) * 10)) : 0;

  function handleSave(finalReps: number) {
    startTransition(async () => {
      const res = await finishMoveAction(current.id, finalReps);
      const added = res.ok && "steps" in res ? (res.steps ?? 0) : 0;
      setStepsEarnedTotal((prev) => prev + added);
      if (index + 1 < moves.length) {
        const nextIdx = index + 1;
        setIndex(nextIdx);
        setReps(moves[nextIdx].target);
        setShowEasier(false);
      } else {
        setIndex(moves.length);
      }
    });
  }

  function handleEndHere() {
    startTransition(async () => {
      const res = await finishMoveAction(current.id, reps);
      let total = res.ok && "steps" in res ? (res.steps ?? 0) : 0;
      for (const m of moves.slice(index + 1)) {
        if (m.finished) continue;
        const r = await finishMoveAction(m.id, 0);
        if (r.ok && "steps" in r) total += r.steps ?? 0;
      }
      setStepsEarnedTotal((prev) => prev + total);
      setIndex(moves.length);
    });
  }

  return (
    <div className="flex flex-1 flex-col justify-between px-5 py-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-[var(--color-muted)]">
          <span>
            Move {index + 1} of {moves.length}
          </span>
          <button
            type="button"
            onClick={() => router.push("/today")}
            className="min-h-[36px] px-2 text-[var(--color-muted)] hover:text-[var(--color-text)]"
          >
            Close
          </button>
        </div>

        <SpotterCard className="space-y-1 py-3">
          <RouteDot
            from={crewSteps + stepsEarnedTotal}
            to={crewSteps + stepsEarnedTotal + previewSteps}
            target={routeTarget}
          />
          <p className="text-center text-xs tabular-nums text-[var(--color-muted)]">
            +{previewSteps} points for this move
          </p>
        </SpotterCard>

        <div className="space-y-2 pt-2 text-center">
          <h1 className="text-2xl font-bold">{current.name}</h1>
          <p className="text-sm leading-relaxed text-[var(--color-muted)]">
            {showEasier ? current.easierVersion : current.cue}
          </p>
          <button
            type="button"
            onClick={() => setShowEasier((s) => !s)}
            className="inline-flex min-h-[36px] items-center rounded-full border border-[var(--color-hairline)] px-3 text-xs font-semibold text-[var(--color-lime)]"
          >
            {showEasier ? "Show standard cue" : "Show easier version"}
          </button>
        </div>

        <SpotterCard className="flex flex-col items-center gap-3 py-6">
          <p className="text-xs uppercase tracking-widest text-[var(--color-muted)]">
            {current.unit === "seconds" ? "Seconds done" : "Reps done"}
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              aria-label="Decrease count"
              onClick={() => setReps((r) => Math.max(0, r - 1))}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--color-hairline)] bg-white/[0.04] text-xl font-bold"
            >
              −
            </button>
            <span className="min-w-[64px] text-center text-5xl font-bold tabular-nums">
              {reps}
            </span>
            <button
              type="button"
              aria-label="Increase count"
              onClick={() => setReps((r) => r + 1)}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--color-hairline)] bg-white/[0.04] text-xl font-bold"
            >
              +
            </button>
          </div>
          <p className="text-xs text-[var(--color-muted)]">
            Target: {current.target} {current.unit}
          </p>
        </SpotterCard>
      </div>

      <div className="space-y-2.5 pt-4">
        <SpotterButton
          variant="primary"
          disabled={isPending}
          onClick={() => handleSave(reps)}
        >
          {isPending ? "Saving..." : "Done"}
        </SpotterButton>
        <SpotterButton
          variant="ghost"
          className="w-full"
          disabled={isPending}
          onClick={handleEndHere}
        >
          End here for today
        </SpotterButton>
      </div>
    </div>
  );
}
