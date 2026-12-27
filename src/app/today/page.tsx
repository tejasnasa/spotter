import Link from "next/link";
import { redirect } from "next/navigation";
import { and, eq, sql } from "drizzle-orm";
import { buildTodaySetAction, requestSpotAction } from "@/app/actions";
import { BottomBar } from "@/components/bottom-bar";
import { PhoneFrame } from "@/components/phone-frame";
import { RouteDot } from "@/components/route-dot";
import { SpotterButton } from "@/components/ui/button";
import { SpotterCard } from "@/components/ui/card";
import { COPY } from "@/content/copy";
import { MOVES_BY_ID } from "@/content/moves";
import { isAiLive } from "@/server/ai/build-set";
import { localDate } from "@/server/clock";
import { getDb } from "@/server/db/client";
import { progressEvents, routes, setMoves, sets, spotRequests } from "@/server/db/schema";
import { getSessionUser } from "@/server/session";
import { isComebackDay } from "@/server/sets";

export const dynamic = "force-dynamic";

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ safety?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/start");

  const params = await searchParams;
  const db = getDb();
  const todayStr = localDate(user);

  const [todaySet] = await db
    .select()
    .from(sets)
    .where(and(eq(sets.userId, user.id), eq(sets.localDate, todayStr)))
    .limit(1);

  const comeback = !todaySet ? await isComebackDay(db, user.id, todayStr) : todaySet.kind === "comeback";

  const moves = todaySet
    ? await db
        .select()
        .from(setMoves)
        .where(eq(setMoves.setId, todaySet.id))
        .orderBy(setMoves.position)
    : [];

  const [spotReq] = todaySet
    ? await db
        .select()
        .from(spotRequests)
        .where(eq(spotRequests.setId, todaySet.id))
        .limit(1)
    : [];

  const [progressRow] = await db
    .select({ total: sql<number>`coalesce(sum(${progressEvents.steps}), 0)::int` })
    .from(progressEvents)
    .where(eq(progressEvents.crewId, user.crewId));

  const [routeRow] = await db
    .select()
    .from(routes)
    .where(eq(routes.crewId, user.crewId))
    .limit(1);

  const totalSteps = progressRow?.total ?? 0;
  const routeTarget = routeRow?.targetSteps ?? 120;
  const myMoves = moves.filter((m) => m.assignedTo === user.id);
  const myUnfinished = myMoves.filter((m) => !m.finishedAt);
  const keptMoveName = myUnfinished[0]
    ? (MOVES_BY_ID[myUnfinished[0].moveId]?.name ?? myUnfinished[0].moveId)
    : null;
  const aiLive = isAiLive();

  return (
    <PhoneFrame>
      <main className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 pb-28 pt-6">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-lime)]">
              {COPY.brand.name}
            </p>
            <h1 className="text-2xl font-bold">
              {comeback
                ? COPY.today.comebackTitle
                : todaySet?.status === "done"
                  ? COPY.today.doneTitle
                  : `Hey, ${user.nickname}`}
            </h1>
          </div>
          {user.isDemoCrew && (
            <span className="rounded-full border border-[var(--color-hairline)] bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-muted)]">
              {COPY.crew.demoLabel}
            </span>
          )}
        </header>

        <SpotterCard className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">{routeRow?.name ?? "Weekly route"}</span>
            <span className="tabular-nums text-[var(--color-muted)]">
              {totalSteps} / {routeTarget} points
            </span>
          </div>
          <RouteDot from={Math.max(0, totalSteps - 5)} to={totalSteps} target={routeTarget} />
          <p className="text-[11px] leading-relaxed text-[var(--color-muted)]">
            {user.isDemoCrew
              ? `${COPY.today.crewMovesDot} Demo friends are simulated.`
              : COPY.today.crewMovesDot}
          </p>
        </SpotterCard>

        {params.safety === "1" && (
          <SpotterCard className="space-y-1.5 border-[var(--color-lime)]/40">
            <p className="text-sm font-bold text-[var(--color-lime)]">
              {COPY.safety.warningTitle}
            </p>
            <p className="text-xs leading-relaxed text-[var(--color-muted)]">
              {COPY.safety.warningBody}
            </p>
          </SpotterCard>
        )}

        {!todaySet && (
          <form action={buildTodaySetAction} className="space-y-3">
            <SpotterCard className="space-y-2">
              <p className="text-base font-bold">
                {comeback ? COPY.today.comebackTitle : COPY.today.noSetTitle}
              </p>
              <p className="text-sm text-[var(--color-muted)]">
                {comeback ? COPY.today.comebackSubtitle : COPY.today.noSetSubtitle}
              </p>
              {aiLive && (
                <div className="pt-2">
                  <label htmlFor="note" className="block text-xs font-semibold text-[var(--color-muted)]">
                    {COPY.today.noteLabel}
                  </label>
                  <textarea
                    id="note"
                    name="note"
                    rows={2}
                    maxLength={140}
                    placeholder={COPY.today.notePlaceholder}
                    className="mt-1.5 w-full rounded-[12px] border border-[var(--color-hairline)] bg-black/40 p-2.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus-visible:outline-2 focus-visible:outline-[var(--color-lime)]"
                  />
                  <p className="mt-1 text-[11px] text-[var(--color-muted)]">
                    {COPY.today.notePrivacy}
                  </p>
                </div>
              )}
            </SpotterCard>
            <SpotterButton type="submit" variant="primary">
              {COPY.today.buildSetCta}
            </SpotterButton>
          </form>
        )}

        {todaySet && (
          <div className="space-y-3">
            <SpotterCard className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold">{todaySet.headline}</h2>
                  <p className="text-xs text-[var(--color-muted)]">{todaySet.reason}</p>
                </div>
                <span className="shrink-0 rounded-full border border-[var(--color-hairline)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-muted)]">
                  {todaySet.origin === "ai" ? COPY.today.originAi : COPY.today.originFallback}
                </span>
              </div>

              <ul className="space-y-2">
                {moves.map((m) => {
                  const def = MOVES_BY_ID[m.moveId];
                  const handedOff = m.assignedTo !== user.id;
                  return (
                    <li
                      key={m.id}
                      className="flex items-center justify-between rounded-[12px] border border-[var(--color-hairline)] bg-white/[0.02] px-3 py-2.5"
                    >
                      <span className="text-sm font-medium">
                        {def?.name ?? m.moveId}
                        {handedOff && (
                          <span className="ml-2 text-xs text-[var(--color-lime)]">
                            Crew
                          </span>
                        )}
                      </span>
                      <span className="text-xs tabular-nums text-[var(--color-muted)]">
                        {m.finishedAt ? "Done" : `${m.target} ${m.unit}`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </SpotterCard>

            {spotReq && (
              <SpotterCard className="space-y-1 border-[var(--color-lime)]/30">
                <p className="text-sm font-semibold text-[var(--color-lime)]">
                  {spotReq.status === "done"
                    ? COPY.today.spotCarriedLine
                    : spotReq.status === "claimed"
                      ? COPY.today.spotClaimedLine
                      : COPY.today.spotWaitingTitle}
                </p>
                {spotReq.status === "open" && keptMoveName && (
                  <p className="text-xs leading-relaxed text-[var(--color-muted)]">
                    {COPY.today.spotWaitingBodyPrefix} {keptMoveName}.{" "}
                    {COPY.today.spotWaitingBodySuffix}
                  </p>
                )}
              </SpotterCard>
            )}

            {todaySet.status !== "done" ? (
              <div className="space-y-2.5">
                <Link
                  href={`/move/${todaySet.id}`}
                  className="flex min-h-[50px] w-full items-center justify-center rounded-[14px] bg-[var(--color-lime)] px-5 py-3 text-[15px] font-bold text-[var(--color-on-lime)] transition hover:brightness-95"
                >
                  {myUnfinished.length < myMoves.length
                    ? COPY.today.continueSetCta
                    : COPY.today.startSetCta}
                </Link>

                {!spotReq && myUnfinished.length >= 2 && (
                  <div className="space-y-1.5">
                    <form action={requestSpotAction.bind(null, todaySet.id)}>
                      <SpotterButton type="submit" variant="secondary">
                        {COPY.today.spotCta}
                      </SpotterButton>
                    </form>
                    <p className="text-center text-xs leading-relaxed text-[var(--color-muted)]">
                      {COPY.today.spotHint}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/crew"
                className="flex min-h-[50px] w-full items-center justify-center rounded-[14px] bg-[var(--color-lime)] px-5 py-3 text-[15px] font-bold text-[var(--color-on-lime)] transition hover:brightness-95"
              >
                {COPY.today.helpFriendCta}
              </Link>
            )}
          </div>
        )}
      </main>
      <BottomBar />
    </PhoneFrame>
  );
}
