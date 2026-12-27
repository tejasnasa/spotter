import { randomBytes } from "node:crypto";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { type DbClient } from "./db/client";
import {
  crewMembers,
  crews,
  invites,
  progressEvents,
  routes,
  setMoves,
  sets,
  spotRequests,
  users,
} from "./db/schema";
import { localDate, weekStartForDate } from "./clock";

const DEMO_FRIENDS = [
  { nickname: "Mika", level: "easy", minutes: 5, place: "bedroom" },
  { nickname: "Dev", level: "starter", minutes: 5, place: "living_room" },
  { nickname: "Sam", level: "steady", minutes: 8, place: "desk" },
] as const;

const ROUTE_NAMES = [
  { name: "Chai Break", tagline: "A short stretch before chai." },
  { name: "Rooftop Breeze", tagline: "A few light reps above the noise." },
  { name: "Corner Stretch", tagline: "Small moves add up fast." },
  { name: "Sunday Hill", tagline: "Gentle climb, no rush." },
] as const;

export function pickRouteName(index = 0) {
  return ROUTE_NAMES[Math.abs(index) % ROUTE_NAMES.length];
}

export function generateInviteCode(): string {
  return randomBytes(6).toString("base64url");
}

export interface OnboardingInput {
  nickname: string;
  level: "starter" | "easy" | "steady";
  minutes: number;
  place: "bedroom" | "living_room" | "desk";
  timezone: string;
}

export async function createGuestWithDemoCrew(
  db: DbClient,
  input: OnboardingInput,
  now: Date = new Date(),
) {
  return db.transaction(async (tx) => {
    const [guest] = await tx
      .insert(users)
      .values({
        nickname: input.nickname.trim().slice(0, 24) || "Mover",
        kind: "guest",
        level: input.level,
        minutes: Math.min(10, Math.max(2, Math.round(input.minutes))),
        place: input.place,
        timezone: input.timezone || "Asia/Kolkata",
      })
      .returning();

    const [crew] = await tx
      .insert(crews)
      .values({
        name: `${guest.nickname}'s demo crew`,
        isDemo: true,
      })
      .returning();

    await tx.insert(crewMembers).values({
      crewId: crew.id,
      userId: guest.id,
    });

    const demoUsers = await tx
      .insert(users)
      .values(
        DEMO_FRIENDS.map((f) => ({
          nickname: f.nickname,
          kind: "demo",
          level: f.level,
          minutes: f.minutes,
          place: f.place,
          timezone: guest.timezone,
        })),
      )
      .returning();

    await tx.insert(crewMembers).values(
      demoUsers.map((u) => ({
        crewId: crew.id,
        userId: u.id,
      })),
    );

    const todayStr = localDate(guest, now);
    const weekStart = weekStartForDate(todayStr);
    const routeMeta = pickRouteName(0);

    await tx.insert(routes).values({
      crewId: crew.id,
      weekStart,
      name: routeMeta.name,
      tagline: routeMeta.tagline,
      targetSteps: 120,
      origin: "fallback",
    });

    // Seed one open spot request from a demo friend so the visitor can help immediately
    const mika = demoUsers[0];
    if (mika) {
      const [demoSet] = await tx
        .insert(sets)
        .values({
          userId: mika.id,
          crewId: crew.id,
          localDate: todayStr,
          kind: "daily",
          origin: "fallback",
          headline: "Short legs & reach",
          reason: "Demo friend Mika asked for a hand with two quick moves.",
          status: "ready",
        })
        .returning();

      await tx.insert(setMoves).values([
        {
          setId: demoSet.id,
          position: 0,
          moveId: "calf_raise",
          target: 10,
          unit: "reps",
          assignedTo: mika.id,
          repsDone: 10,
          finishedAt: now,
        },
        {
          setId: demoSet.id,
          position: 1,
          moveId: "wall_pushup",
          target: 6,
          unit: "reps",
          assignedTo: mika.id,
        },
        {
          setId: demoSet.id,
          position: 2,
          moveId: "standing_side_reach",
          target: 8,
          unit: "reps",
          assignedTo: mika.id,
        },
      ]);

      await tx.insert(spotRequests).values({
        setId: demoSet.id,
        requesterId: mika.id,
        crewId: crew.id,
        status: "open",
      });
    }

    return { guest, crew };
  });
}

export async function deleteGuestData(db: DbClient, userId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const memberships = await tx
      .select({ crewId: crewMembers.crewId, isDemo: crews.isDemo })
      .from(crewMembers)
      .innerJoin(crews, eq(crews.id, crewMembers.crewId))
      .where(eq(crewMembers.userId, userId));

    for (const m of memberships) {
      if (m.isDemo) {
        // Delete all demo users in this crew, then the crew itself
        const members = await tx
          .select({ userId: crewMembers.userId, kind: users.kind })
          .from(crewMembers)
          .innerJoin(users, eq(users.id, crewMembers.userId))
          .where(eq(crewMembers.crewId, m.crewId));

        for (const member of members) {
          if (member.kind === "demo") {
            await tx.delete(users).where(eq(users.id, member.userId));
          }
        }
        await tx.delete(crews).where(eq(crews.id, m.crewId));
      }
    }

    await tx.delete(users).where(eq(users.id, userId));
  });
}

export async function createRealCrewInvite(
  db: DbClient,
  userId: string,
  crewName: string,
  now: Date = new Date(),
) {
  return db.transaction(async (tx) => {
    const current = await tx
      .select({ crewId: crewMembers.crewId, isDemo: crews.isDemo })
      .from(crewMembers)
      .innerJoin(crews, eq(crews.id, crewMembers.crewId))
      .where(eq(crewMembers.userId, userId))
      .limit(1);

    let targetCrewId = current[0]?.crewId;

    if (current[0]?.isDemo) {
      const oldCrewId = current[0].crewId;
      // Clear demo progress, sets, and day skips for this guest
      await tx.delete(progressEvents).where(eq(progressEvents.userId, userId));
      await tx.delete(sets).where(eq(sets.userId, userId));
      await tx.update(users).set({ demoDayOffset: 0 }).where(eq(users.id, userId));
      await tx.delete(crewMembers).where(eq(crewMembers.userId, userId));

      // Remove demo crew and its fictional users
      const demoMembers = await tx
        .select({ userId: crewMembers.userId, kind: users.kind })
        .from(crewMembers)
        .innerJoin(users, eq(users.id, crewMembers.userId))
        .where(eq(crewMembers.crewId, oldCrewId));

      for (const dm of demoMembers) {
        if (dm.kind === "demo") {
          await tx.delete(users).where(eq(users.id, dm.userId));
        }
      }
      await tx.delete(crews).where(eq(crews.id, oldCrewId));

      const [newCrew] = await tx
        .insert(crews)
        .values({ name: crewName.trim().slice(0, 32) || "Our Crew", isDemo: false })
        .returning();

      await tx.insert(crewMembers).values({
        crewId: newCrew.id,
        userId,
      });

      const [userRow] = await tx
        .select({ timezone: users.timezone, demoDayOffset: users.demoDayOffset })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      const weekStart = weekStartForDate(localDate(userRow ?? { timezone: "Asia/Kolkata", demoDayOffset: 0 }, now));
      const routeMeta = pickRouteName(1);
      await tx.insert(routes).values({
        crewId: newCrew.id,
        weekStart,
        name: routeMeta.name,
        tagline: routeMeta.tagline,
        targetSteps: 120,
        origin: "fallback",
      });

      targetCrewId = newCrew.id;
    }

    if (!targetCrewId) {
      throw new Error("No crew found for user");
    }

    const code = generateInviteCode();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    await tx.insert(invites).values({
      code,
      crewId: targetCrewId,
      createdBy: userId,
      expiresAt,
    });

    return { code, crewId: targetCrewId };
  });
}

export async function joinCrewViaInvite(
  db: DbClient,
  userId: string,
  code: string,
  now: Date = new Date(),
) {
  return db.transaction(async (tx) => {
    const [invite] = await tx
      .select({
        crewId: invites.crewId,
        crewName: crews.name,
        memberCount: sql<number>`(select count(*)::int from crew_members cm where cm.crew_id = ${invites.crewId})`,
      })
      .from(invites)
      .innerJoin(crews, eq(crews.id, invites.crewId))
      .where(and(eq(invites.code, code), isNull(invites.revokedAt), gt(invites.expiresAt, now)))
      .limit(1);

    if (!invite || invite.memberCount >= 6) {
      return null;
    }

    // Drop the guest's starter demo crew so they land straight in the invited crew
    const memberships = await tx
      .select({ crewId: crewMembers.crewId, isDemo: crews.isDemo })
      .from(crewMembers)
      .innerJoin(crews, eq(crews.id, crewMembers.crewId))
      .where(eq(crewMembers.userId, userId));

    for (const m of memberships) {
      if (!m.isDemo) continue;
      const demoMembers = await tx
        .select({ userId: crewMembers.userId, kind: users.kind })
        .from(crewMembers)
        .innerJoin(users, eq(users.id, crewMembers.userId))
        .where(eq(crewMembers.crewId, m.crewId));
      for (const dm of demoMembers) {
        if (dm.kind === "demo") {
          await tx.delete(users).where(eq(users.id, dm.userId));
        }
      }
      await tx.delete(crews).where(eq(crews.id, m.crewId));
    }

    await tx.delete(progressEvents).where(eq(progressEvents.userId, userId));
    await tx.delete(sets).where(eq(sets.userId, userId));
    await tx.update(users).set({ demoDayOffset: 0 }).where(eq(users.id, userId));
    await tx.delete(crewMembers).where(eq(crewMembers.userId, userId));
    await tx.insert(crewMembers).values({ crewId: invite.crewId, userId });

    return { crewId: invite.crewId, crewName: invite.crewName };
  });
}

export async function lookupActiveInvite(
  db: DbClient,
  code: string,
  now: Date = new Date(),
) {
  const rows = await db
    .select({
      code: invites.code,
      crewId: invites.crewId,
      crewName: crews.name,
      inviterName: users.nickname,
      expiresAt: invites.expiresAt,
      memberCount: sql<number>`(select count(*)::int from crew_members cm where cm.crew_id = ${invites.crewId})`,
    })
    .from(invites)
    .innerJoin(crews, eq(crews.id, invites.crewId))
    .innerJoin(users, eq(users.id, invites.createdBy))
    .where(and(eq(invites.code, code), isNull(invites.revokedAt), gt(invites.expiresAt, now)))
    .limit(1);

  return rows[0] ?? null;
}
