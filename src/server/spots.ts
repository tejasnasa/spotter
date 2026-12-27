import { and, eq, gt, isNull, lt } from "drizzle-orm";
import { MOVES_BY_ID, type Level } from "@/content/moves";
import { type DbClient } from "./db/client";
import { crewMembers, setMoves, sets, spotRequests, users } from "./db/schema";

const STALE_CLAIM_MS = 2 * 60 * 60 * 1000; // 2 hours
const DEMO_RESPOND_MS = 8 * 1000; // 8 seconds

export async function requestSpot(
  db: DbClient,
  requesterId: string,
  setId: string,
) {
  return db.transaction(async (tx) => {
    const [targetSet] = await tx
      .select()
      .from(sets)
      .where(and(eq(sets.id, setId), eq(sets.userId, requesterId)))
      .limit(1);

    if (!targetSet) {
      throw new Error("Set not found");
    }

    const existing = await tx
      .select()
      .from(spotRequests)
      .where(eq(spotRequests.setId, setId))
      .limit(1);

    if (existing[0]) {
      throw new Error("A spot was already requested for this set");
    }

    const unfinished = await tx
      .select()
      .from(setMoves)
      .where(
        and(
          eq(setMoves.setId, setId),
          eq(setMoves.assignedTo, requesterId),
          isNull(setMoves.finishedAt),
        ),
      )
      .orderBy(setMoves.position);

    if (unfinished.length < 2) {
      throw new Error("You need at least two unfinished moves to hand one over");
    }

    const [created] = await tx
      .insert(spotRequests)
      .values({
        setId,
        requesterId,
        crewId: targetSet.crewId,
        status: "open",
      })
      .returning();

    return {
      request: created,
      keepMove: unfinished[0],
      handOffMoves: unfinished.slice(1),
    };
  });
}

export async function claimSpot(
  db: DbClient,
  claimerId: string,
  spotRequestId: string,
  now: Date = new Date(),
) {
  return db.transaction(async (tx) => {
    const [member] = await tx
      .select({ crewId: crewMembers.crewId })
      .from(crewMembers)
      .where(eq(crewMembers.userId, claimerId))
      .limit(1);

    if (!member) {
      return { ok: false as const, reason: "Not in a crew" };
    }

    const [claimed] = await tx
      .update(spotRequests)
      .set({
        status: "claimed",
        claimedBy: claimerId,
        claimedAt: now,
      })
      .where(
        and(
          eq(spotRequests.id, spotRequestId),
          eq(spotRequests.status, "open"),
          eq(spotRequests.crewId, member.crewId),
        ),
      )
      .returning();

    if (!claimed || claimed.requesterId === claimerId) {
      return { ok: false as const, reason: "Already claimed or unavailable" };
    }

    const [claimer] = await tx
      .select({ level: users.level })
      .from(users)
      .where(eq(users.id, claimerId))
      .limit(1);

    const claimerLevel = (claimer?.level ?? "starter") as Level;

    // Reassign all but the requester's first unfinished move to the claimer, rescaled
    const unfinished = await tx
      .select()
      .from(setMoves)
      .where(
        and(
          eq(setMoves.setId, claimed.setId),
          eq(setMoves.assignedTo, claimed.requesterId),
          isNull(setMoves.finishedAt),
        ),
      )
      .orderBy(setMoves.position);

    const toHandOff = unfinished.slice(1);
    for (const m of toHandOff) {
      const def = MOVES_BY_ID[m.moveId];
      const newTarget = def ? def.targets[claimerLevel] : m.target;
      await tx
        .update(setMoves)
        .set({ assignedTo: claimerId, target: newTarget })
        .where(eq(setMoves.id, m.id));
    }

    return { ok: true as const, request: claimed, movedCount: toHandOff.length };
  });
}

export async function releaseStaleClaims(db: DbClient, crewId: string, now: Date = new Date()) {
  const cutoff = new Date(now.getTime() - STALE_CLAIM_MS);
  await db
    .update(spotRequests)
    .set({ status: "open", claimedBy: null, claimedAt: null })
    .where(
      and(
        eq(spotRequests.crewId, crewId),
        eq(spotRequests.status, "claimed"),
        lt(spotRequests.claimedAt, cutoff),
      ),
    );
}

export async function maybeAutoFulfillDemoSpot(
  db: DbClient,
  crewId: string,
  requesterId: string,
  now: Date = new Date(),
) {
  const cutoff = new Date(now.getTime() - DEMO_RESPOND_MS);

  const openRequests = await db
    .select()
    .from(spotRequests)
    .where(
      and(
        eq(spotRequests.crewId, crewId),
        eq(spotRequests.requesterId, requesterId),
        eq(spotRequests.status, "open"),
        lt(spotRequests.createdAt, cutoff),
      ),
    )
    .limit(1);

  const req = openRequests[0];
  if (!req) return false;

  const demoFriends = await db
    .select({ id: users.id })
    .from(crewMembers)
    .innerJoin(users, eq(users.id, crewMembers.userId))
    .where(and(eq(crewMembers.crewId, crewId), eq(users.kind, "demo")))
    .limit(1);

  const friend = demoFriends[0];
  if (!friend) return false;

  const claimResult = await claimSpot(db, friend.id, req.id, now);
  if (!claimResult.ok) return false;

  // Complete the handed-off moves as the demo friend
  const friendMoves = await db
    .select()
    .from(setMoves)
    .where(
      and(
        eq(setMoves.setId, req.setId),
        eq(setMoves.assignedTo, friend.id),
        isNull(setMoves.finishedAt),
      ),
    );

  const { finishSetMove } = await import("./sets");
  for (const m of friendMoves) {
    await finishSetMove(db, friend.id, m.id, m.target, now);
  }

  await db
    .update(spotRequests)
    .set({ status: "done", replyCode: "got_you" })
    .where(and(eq(spotRequests.id, req.id), gt(spotRequests.claimedAt, new Date(0))));

  return true;
}
