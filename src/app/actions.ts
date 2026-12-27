"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { buildSetWithAi } from "@/server/ai/build-set";
import {
  createRealCrewInvite,
  createGuestWithDemoCrew,
  deleteGuestData,
  joinCrewViaInvite,
} from "@/server/crews";
import { getDb } from "@/server/db/client";
import { aiCalls, users } from "@/server/db/schema";
import { checkDailyNoteSafety } from "@/server/safety";
import { clearGuestCookie, createGuestTokenForUser, getSessionUser } from "@/server/session";
import { createOrGetTodaySet, finishSetMove } from "@/server/sets";
import { claimSpot, requestSpot } from "@/server/spots";
import { type Level, type Place } from "@/content/moves";

const startSchema = z.object({
  nickname: z.string().trim().min(1).max(24),
  level: z.enum(["starter", "easy", "steady"]),
  minutes: z.coerce.number().int().min(2).max(10),
  place: z.enum(["bedroom", "living_room", "desk"]),
  timezone: z.string().min(1).default("Asia/Kolkata"),
});

export async function startGuestAction(formData: FormData) {
  const parsed = startSchema.safeParse({
    nickname: formData.get("nickname") ?? "Mover",
    level: formData.get("level") ?? "starter",
    minutes: formData.get("minutes") ?? 5,
    place: formData.get("place") ?? "bedroom",
    timezone: formData.get("timezone") ?? "Asia/Kolkata",
  });

  if (!parsed.success) {
    redirect("/start?error=invalid");
  }

  const db = getDb();
  const { guest, crew } = await createGuestWithDemoCrew(db, parsed.data);
  await createGuestTokenForUser(guest.id);

  let crewId = crew.id;
  const inviteCode = String(formData.get("invite") ?? "").trim();
  if (inviteCode) {
    const joined = await joinCrewViaInvite(db, guest.id, inviteCode).catch(() => null);
    if (joined) {
      crewId = joined.crewId;
    }
  }

  await createTodaySetForUser(db, guest, crewId, "");
  revalidatePath("/today");
  redirect("/today");
}

type Db = ReturnType<typeof getDb>;

async function createTodaySetForUser(
  db: Db,
  user: { id: string; level: string; minutes: number; place: string },
  crewId: string,
  note: string,
) {
  const result = await buildSetWithAi({
    level: user.level as Level,
    minutes: user.minutes,
    place: user.place as Place,
    recentMoveIds: [],
    note,
  });

  await db.insert(aiCalls).values({
    userId: user.id,
    purpose: "build_set",
    outcome: result.outcome,
    durationMs: result.durationMs,
    tokens: result.tokens,
  });

  await createOrGetTodaySet(db, user.id, crewId, new Date(), {
    headline: result.plan.headline,
    reason: result.plan.reason,
    moves: result.plan.moves.map((m) => ({
      moveId: m.moveId,
      target: m.target,
      unit: m.unit,
    })),
    origin: result.plan.origin,
  });
}

export async function buildTodaySetAction(formData: FormData) {
  const user = await getSessionUser();
  if (!user) redirect("/start");

  const note = String(formData.get("note") ?? "").slice(0, 140);
  const safety = checkDailyNoteSafety(note);
  if (safety.blocked) {
    redirect("/today?safety=1");
  }

  const db = getDb();
  await createTodaySetForUser(db, user, user.crewId, note);

  revalidatePath("/today");
  redirect("/today");
}

export async function finishMoveAction(setMoveId: string, repsDone: number) {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const db = getDb();
  const res = await finishSetMove(db, user.id, setMoveId, repsDone);
  revalidatePath("/today");
  revalidatePath("/crew");
  return { ok: true, ...res };
}

export async function requestSpotAction(setId: string) {
  const user = await getSessionUser();
  if (!user) redirect("/start");

  const db = getDb();
  try {
    await requestSpot(db, user.id, setId);
  } catch {
    // Already requested or not enough unfinished moves
  }
  revalidatePath("/today");
  revalidatePath("/crew");
  redirect("/today");
}

export async function claimSpotAction(spotRequestId: string) {
  const user = await getSessionUser();
  if (!user) redirect("/start");

  const db = getDb();
  const res = await claimSpot(db, user.id, spotRequestId);
  revalidatePath("/crew");
  revalidatePath("/today");
  if (!res.ok) {
    redirect("/crew?claimed=taken");
  }
  redirect(`/move/${res.request.setId}`);
}

export async function skipDemoDaysAction() {
  const user = await getSessionUser();
  if (!user || !user.isDemoCrew) return;

  const db = getDb();
  await db
    .update(users)
    .set({ demoDayOffset: sql`${users.demoDayOffset} + 3` })
    .where(eq(users.id, user.id));

  revalidatePath("/today");
  revalidatePath("/you");
  redirect("/today");
}

export async function updatePreferencesAction(formData: FormData) {
  const user = await getSessionUser();
  if (!user) redirect("/start");

  const nickname = String(formData.get("nickname") ?? user.nickname).trim().slice(0, 24);
  const level = String(formData.get("level") ?? user.level);
  const minutes = Math.min(10, Math.max(2, Number(formData.get("minutes") ?? user.minutes) || 5));
  const place = String(formData.get("place") ?? user.place);

  const db = getDb();
  await db
    .update(users)
    .set({
      nickname: nickname || user.nickname,
      level: ["starter", "easy", "steady"].includes(level) ? level : user.level,
      minutes,
      place: ["bedroom", "living_room", "desk"].includes(place) ? place : user.place,
    })
    .where(eq(users.id, user.id));

  revalidatePath("/you");
  revalidatePath("/today");
}

export async function createInviteAction() {
  const user = await getSessionUser();
  if (!user) redirect("/start");

  const db = getDb();
  const { code } = await createRealCrewInvite(db, user.id, `${user.nickname}'s Crew`);
  revalidatePath("/crew");
  revalidatePath("/today");
  redirect(`/crew?invite=${encodeURIComponent(code)}`);
}

export async function deleteMyDataAction() {
  const user = await getSessionUser();
  if (user) {
    const db = getDb();
    await deleteGuestData(db, user.id);
  }
  await clearGuestCookie();
  redirect("/");
}
