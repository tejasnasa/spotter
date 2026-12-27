import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { progressEvents, spotRequests } from "@/server/db/schema";
import { getSessionUser } from "@/server/session";
import { maybeAutoFulfillDemoSpot, releaseStaleClaims } from "@/server/spots";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const db = getDb();
  await releaseStaleClaims(db, user.crewId);

  let demoResponded = false;
  if (user.isDemoCrew) {
    demoResponded = await maybeAutoFulfillDemoSpot(db, user.crewId, user.id);
  }

  const [progressRow] = await db
    .select({ total: sql<number>`coalesce(sum(${progressEvents.steps}), 0)::int` })
    .from(progressEvents)
    .where(eq(progressEvents.crewId, user.crewId));

  const openSpots = await db
    .select({
      id: spotRequests.id,
      requesterId: spotRequests.requesterId,
      status: spotRequests.status,
      replyCode: spotRequests.replyCode,
    })
    .from(spotRequests)
    .where(and(eq(spotRequests.crewId, user.crewId)));

  return NextResponse.json({
    ok: true,
    totalSteps: progressRow?.total ?? 0,
    demoResponded,
    spots: openSpots,
  });
}
