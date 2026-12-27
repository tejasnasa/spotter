import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { deleteMyDataAction, skipDemoDaysAction, updatePreferencesAction } from "@/app/actions";
import { BottomBar } from "@/components/bottom-bar";
import { PhoneFrame } from "@/components/phone-frame";
import { SpotterButton } from "@/components/ui/button";
import { SpotterCard } from "@/components/ui/card";
import { COPY } from "@/content/copy";
import { getDb } from "@/server/db/client";
import { progressEvents } from "@/server/db/schema";
import { getSessionUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function YouPage() {
  const user = await getSessionUser();
  if (!user) redirect("/start");

  const db = getDb();
  const [totalRow] = await db
    .select({ total: sql<number>`coalesce(sum(${progressEvents.steps}), 0)::int` })
    .from(progressEvents)
    .where(eq(progressEvents.userId, user.id));

  return (
    <PhoneFrame>
      <main className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 pb-28 pt-6">
        <header>
          <h1 className="text-2xl font-bold">{COPY.you.title}</h1>
          <p className="text-xs text-[var(--color-muted)]">{COPY.you.cookieNote}</p>
        </header>

        <SpotterCard className="flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--color-muted)]">{COPY.you.totalStepsLabel}</p>
            <p className="text-3xl font-bold tabular-nums text-[var(--color-lime)]">
              {totalRow?.total ?? 0}
            </p>
          </div>
          <span className="text-xs text-[var(--color-muted)]">{user.timezone}</span>
        </SpotterCard>

        <form action={updatePreferencesAction} className="space-y-3">
          <SpotterCard className="space-y-3">
            <div>
              <label htmlFor="nickname" className="block text-xs font-semibold text-[var(--color-muted)]">
                Nickname
              </label>
              <input
                id="nickname"
                name="nickname"
                defaultValue={user.nickname}
                maxLength={24}
                className="mt-1 w-full min-h-[44px] rounded-[12px] border border-[var(--color-hairline)] bg-black/40 px-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="level" className="block text-xs font-semibold text-[var(--color-muted)]">
                  Level
                </label>
                <select
                  id="level"
                  name="level"
                  defaultValue={user.level}
                  className="mt-1 w-full min-h-[44px] rounded-[12px] border border-[var(--color-hairline)] bg-[#0E1410] px-2 text-sm"
                >
                  <option value="starter">Just starting</option>
                  <option value="easy">Moving sometimes</option>
                  <option value="steady">Feeling steady</option>
                </select>
              </div>
              <div>
                <label htmlFor="minutes" className="block text-xs font-semibold text-[var(--color-muted)]">
                  Minutes
                </label>
                <input
                  id="minutes"
                  name="minutes"
                  type="number"
                  min={2}
                  max={10}
                  defaultValue={user.minutes}
                  className="mt-1 w-full min-h-[44px] rounded-[12px] border border-[var(--color-hairline)] bg-black/40 px-3 text-sm"
                />
              </div>
            </div>

            <SpotterButton type="submit" variant="primary">
              {COPY.you.saveCta}
            </SpotterButton>
          </SpotterCard>
        </form>

        {user.isDemoCrew && (
          <form action={skipDemoDaysAction}>
            <SpotterButton type="submit" variant="secondary">
              {COPY.you.demoSkipCta}
            </SpotterButton>
          </form>
        )}

        <form action={deleteMyDataAction} className="pt-2">
          <SpotterButton type="submit" variant="ghost" className="w-full text-red-300 hover:text-red-200">
            {COPY.you.deleteCta}
          </SpotterButton>
        </form>

        <p className="text-center text-[11px] text-[var(--color-muted)]">
          {COPY.safety.disclaimer}
        </p>
      </main>
      <BottomBar />
    </PhoneFrame>
  );
}
