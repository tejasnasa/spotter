import { notFound, redirect } from "next/navigation";
import { and, eq, sql } from "drizzle-orm";
import { GuidedPlayer } from "@/components/player";
import { PhoneFrame } from "@/components/phone-frame";
import { MOVES_BY_ID } from "@/content/moves";
import { getDb } from "@/server/db/client";
import { progressEvents, routes, setMoves, sets } from "@/server/db/schema";
import { getSessionUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function MovePage({
  params,
}: {
  params: Promise<{ setId: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/start");

  const { setId } = await params;
  const db = getDb();

  const [targetSet] = await db
    .select()
    .from(sets)
    .where(and(eq(sets.id, setId), eq(sets.crewId, user.crewId)))
    .limit(1);

  if (!targetSet) notFound();

  const assignedMoves = await db
    .select()
    .from(setMoves)
    .where(and(eq(setMoves.setId, setId), eq(setMoves.assignedTo, user.id)))
    .orderBy(setMoves.position);

  const [progressRow] = await db
    .select({ total: sql<number>`coalesce(sum(${progressEvents.steps}), 0)::int` })
    .from(progressEvents)
    .where(eq(progressEvents.crewId, user.crewId));

  const [routeRow] = await db
    .select()
    .from(routes)
    .where(eq(routes.crewId, user.crewId))
    .limit(1);

  const playerMoves = assignedMoves.map((m) => {
    const def = MOVES_BY_ID[m.moveId];
    return {
      id: m.id,
      moveId: m.moveId,
      name: def?.name ?? m.moveId,
      cue: def?.cue ?? "Move smoothly at your own pace.",
      easierVersion: def?.easierVersion ?? "Take a smaller range or pause as needed.",
      target: m.target,
      unit: m.unit as "reps" | "seconds",
      finished: m.finishedAt !== null,
    };
  });

  return (
    <PhoneFrame>
      <GuidedPlayer
        moves={playerMoves}
        crewSteps={progressRow?.total ?? 0}
        routeTarget={routeRow?.targetSteps ?? 120}
      />
    </PhoneFrame>
  );
}
