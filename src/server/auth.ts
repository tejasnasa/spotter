import { createHash, randomBytes } from "node:crypto";

export const GUEST_COOKIE_NAME = "spotter_guest";
export const GUEST_COOKIE_MAX_AGE_SECONDS = 90 * 24 * 60 * 60; // 90 days

export function generateGuestToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashGuestToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
