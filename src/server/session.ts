import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import {
  generateGuestToken,
  GUEST_COOKIE_MAX_AGE_SECONDS,
  GUEST_COOKIE_NAME,
  hashGuestToken,
} from "./auth";
import { getDb } from "./db/client";
import { crewMembers, crews, guestTokens, users } from "./db/schema";

export interface SessionUser {
  id: string;
  nickname: string;
  kind: string;
  level: string;
  minutes: number;
  place: string;
  timezone: string;
  demoDayOffset: number;
  crewId: string;
  crewName: string;
  isDemoCrew: boolean;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(GUEST_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashGuestToken(rawToken);
  const db = getDb();
  const now = new Date();

  const rows = await db
    .select({
      id: users.id,
      nickname: users.nickname,
      kind: users.kind,
      level: users.level,
      minutes: users.minutes,
      place: users.place,
      timezone: users.timezone,
      demoDayOffset: users.demoDayOffset,
      crewId: crews.id,
      crewName: crews.name,
      isDemoCrew: crews.isDemo,
    })
    .from(guestTokens)
    .innerJoin(users, eq(guestTokens.userId, users.id))
    .innerJoin(crewMembers, eq(crewMembers.userId, users.id))
    .innerJoin(crews, eq(crews.id, crewMembers.crewId))
    .where(and(eq(guestTokens.tokenHash, tokenHash), gt(guestTokens.expiresAt, now)))
    .limit(1);

  return rows[0] ?? null;
}

export async function setGuestCookie(rawToken: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(GUEST_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: GUEST_COOKIE_MAX_AGE_SECONDS,
  });
}

export async function clearGuestCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(GUEST_COOKIE_NAME);
}

export async function createGuestTokenForUser(userId: string): Promise<string> {
  const rawToken = generateGuestToken();
  const tokenHash = hashGuestToken(rawToken);
  const expiresAt = new Date(Date.now() + GUEST_COOKIE_MAX_AGE_SECONDS * 1000);
  const db = getDb();
  await db.insert(guestTokens).values({ tokenHash, userId, expiresAt });
  await setGuestCookie(rawToken);
  return rawToken;
}
