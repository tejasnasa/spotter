import { and, desc, eq, isNotNull } from "drizzle-orm";
import { buildFallbackSet } from "./ai/fallback";
import { daysBetweenDates, localDate } from "./clock";
import { type DbClient } from "./db/client";
import { progressEvents, setMoves, sets, users } from "./db/schema";
import { computeStepsForMove } from "./progress";
import { type Level, type Place } from "@/content/moves";

export async function isComebackDay(
  db: DbClient,
  userId: string,
  todayStr: string,
): Promise<boolean> {
  const lastFinished = await db
    .select({ localDate: sets.localDate })
    .from(setMoves)
    .innerJoin(sets, eq(sets.id, setMoves.setId))
    .where(and(eq(setMoves.assignedTo, userId), isNotNull(setMoves.finishedAt)))
    .orderBy(desc(sets.localDate))
    .limit(1);

  if (!lastFinished[0]) return false;
  return daysBetweenDates(lastFinished[0].localDate, todayStr) >= 3;
}

export async function createOrGetTodaySet(
  db: DbClient,
  userId: string,
  crewId: string,
  now: Date = new Date(),
  overridePlan?: {
    headline: string;
    reason: string;
    moves: { moveId: string; target: number; unit: "reps" | "seconds" }[];
    origin: "ai" | "fallback";
  },
) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) throw new Error("User not found");

  const todayStr = localDate(user, now);

  const existing = await db
    .select()
    .from(sets)
    .where(and(eq(sets.userId, userId), eq(sets.localDate, todayStr)))
    .limit(1);

  if (existing[0]) {
    const moves = await db
      .select()
      .from(setMoves)
      .where(eq(setMoves.setId, existing[0].id))
      .orderBy(setMoves.position);
    return { set: existing[0], moves };
  }

  const comeback = await isComebackDay(db, userId, todayStr);
  const recentRows = await db
    .select({ moveId: setMoves.moveId })
    .from(setMoves)
    .innerJoin(sets, eq(sets.id, setMoves.setId))
    .where(eq(sets.userId, userId))
    .orderBy(desc(sets.localDate))
    .limit(12);

  const plan =
    overridePlan ??
    buildFallbackSet({
      level: user.level as Level,
      minutes: user.minutes,
      place: user.place as Place,
      recentMoveIds: recentRows.map((r) => r.moveId),
      kind: comeback ? "comeback" : "daily",
    });

  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(sets)
      .values({
        userId,
        crewId,
        localDate: todayStr,
        kind: comeback ? "comeback" : "daily",
        origin: plan.origin,
        headline: plan.headline,
        reason: plan.reason,
        status: "ready",
      })
      .onConflictDoNothing()
      .returning();

    const targetSet =
      created ??
      (
        await tx
          .select()
          .from(sets)
          .where(and(eq(sets.userId, userId), eq(sets.localDate, todayStr)))
          .limit(1)
      )[0];

    if (created) {
      await tx.insert(setMoves).values(
        plan.moves.map((m, idx) => ({
          setId: targetSet.id,
          position: idx,
          moveId: m.moveId,
          target: m.target,
          unit: m.unit,
          assignedTo: userId,
        })),
      );
    }

    const moves = await tx
      .select()
      .from(setMoves)
      .where(eq(setMoves.setId, targetSet.id))
      .orderBy(setMoves.position);

    return { set: targetSet, moves };
  });
}

export async function finishSetMove(
  db: DbClient,
  userId: string,
  setMoveId: string,
  repsDone: number,
  now: Date = new Date(),
) {
  return db.transaction(async (tx) => {
    const rows = await tx
      .select({
        id: setMoves.id,
        setId: setMoves.setId,
        target: setMoves.target,
        assignedTo: setMoves.assignedTo,
        finishedAt: setMoves.finishedAt,
        crewId: sets.crewId,
        setUserId: sets.userId,
      })
      .from(setMoves)
      .innerJoin(sets, eq(sets.id, setMoves.setId))
      .where(eq(setMoves.id, setMoveId))
      .limit(1);

    const row = rows[0];
    if (!row || row.assignedTo !== userId) {
      throw new Error("Move not assigned to you");
    }

    if (row.finishedAt) {
      return { alreadyFinished: true, steps: 0, setId: row.setId };
    }

    const safeReps = Math.max(0, Math.round(repsDone));
    const steps = computeStepsForMove(safeReps, row.target);

    await tx
      .update(setMoves)
      .set({ repsDone: safeReps, finishedAt: now })
      .where(eq(setMoves.id, setMoveId));

    await tx
      .insert(progressEvents)
      .values({
        crewId: row.crewId,
        userId,
        setMoveId,
        steps,
      })
      .onConflictDoNothing();

    // Check if requester's own assigned moves are all done
    const remaining = await tx
      .select({ id: setMoves.id })
      .from(setMoves)
      .where(
        and(
          eq(setMoves.setId, row.setId),
          eq(setMoves.assignedTo, row.setUserId),
        ),
      );

    const finishedRemaining = await tx
      .select({ id: setMoves.id })
      .from(setMoves)
      .where(
        and(
          eq(setMoves.setId, row.setId),
          eq(setMoves.assignedTo, row.setUserId),
          isNotNull(setMoves.finishedAt),
        ),
      );

    if (remaining.length > 0 && remaining.length === finishedRemaining.length) {
      await tx
        .update(sets)
        .set({ status: "done" })
        .where(eq(sets.id, row.setId));
    }

    return { alreadyFinished: false, steps, setId: row.setId };
  });
}
