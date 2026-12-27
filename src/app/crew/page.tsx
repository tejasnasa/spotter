import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, ne, sql } from "drizzle-orm";
import { claimSpotAction, createInviteAction } from "@/app/actions";
import { BottomBar } from "@/components/bottom-bar";
import { PhoneFrame } from "@/components/phone-frame";
import { RouteDot } from "@/components/route-dot";
import { SpotterButton } from "@/components/ui/button";
import { SpotterCard } from "@/components/ui/card";
import { COPY } from "@/content/copy";
import { getDb } from "@/server/db/client";
import { crewMembers, progressEvents, routes, spotRequests, users } from "@/server/db/schema";
import { getSessionUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function CrewPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string; claimed?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/start");

  const params = await searchParams;
  const db = getDb();

  const members = await db
    .select({
      id: users.id,
      nickname: users.nickname,
      kind: users.kind,
    })
    .from(crewMembers)
    .innerJoin(users, eq(users.id, crewMembers.userId))
    .where(eq(crewMembers.crewId, user.crewId));

  const [progressRow] = await db
    .select({ total: sql<number>`coalesce(sum(${progressEvents.steps}), 0)::int` })
    .from(progressEvents)
    .where(eq(progressEvents.crewId, user.crewId));

  const [routeRow] = await db
    .select()
    .from(routes)
    .where(eq(routes.crewId, user.crewId))
    .limit(1);

  const openRequests = await db
    .select({
      id: spotRequests.id,
      requesterName: users.nickname,
      requesterKind: users.kind,
    })
    .from(spotRequests)
    .innerJoin(users, eq(users.id, spotRequests.requesterId))
    .where(
      and(
        eq(spotRequests.crewId, user.crewId),
        eq(spotRequests.status, "open"),
        ne(spotRequests.requesterId, user.id),
      ),
    );

  const totalSteps = progressRow?.total ?? 0;
  const routeTarget = routeRow?.targetSteps ?? 120;

  let inviteUrl: string | null = null;
  if (params.invite) {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
    inviteUrl = host ? `${proto}://${host}/join/${params.invite}` : `/join/${params.invite}`;
  }

  return (
    <PhoneFrame>
      <main className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 pb-28 pt-6">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">{COPY.crew.title}</h1>
            <p className="text-xs text-[var(--color-muted)]">{user.crewName}</p>
          </div>
          <form action={createInviteAction}>
            <SpotterButton type="submit" variant="pill">
              {COPY.crew.inviteCta}
            </SpotterButton>
          </form>
        </header>

        {inviteUrl && (
          <SpotterCard className="space-y-1 border-[var(--color-lime)]/40">
            <p className="text-xs font-bold text-[var(--color-lime)]">{COPY.crew.inviteReady}</p>
            <p className="break-all text-xs text-[var(--color-text)]">{inviteUrl}</p>
            <p className="text-[11px] text-[var(--color-muted)]">{COPY.crew.inviteHint}</p>
          </SpotterCard>
        )}

        {params.claimed === "taken" && (
          <SpotterCard>
            <p className="text-sm text-[var(--color-muted)]">{COPY.spot.alreadyClaimed}</p>
          </SpotterCard>
        )}

        <SpotterCard className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold">{routeRow?.name ?? "Weekly route"}</span>
            <span className="text-xs tabular-nums text-[var(--color-muted)]">
              {totalSteps} / {routeTarget} points
            </span>
          </div>
          <p className="text-xs text-[var(--color-muted)]">
            {routeRow?.tagline ?? "Every rep moves the dot forward."}
          </p>
          <RouteDot from={Math.max(0, totalSteps - 5)} to={totalSteps} target={routeTarget} />
          <p className="text-[11px] text-[var(--color-muted)]">{COPY.crew.routeExplain}</p>
        </SpotterCard>

        {openRequests.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-[var(--color-lime)]">
              {COPY.crew.openRequestsTitle}
            </h2>
            <p className="text-xs text-[var(--color-muted)]">{COPY.crew.openRequestsHint}</p>
            {openRequests.map((req) => (
              <SpotterCard key={req.id} className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">
                    {req.requesterName}
                    {req.requesterKind === "demo" && (
                      <span className="ml-1.5 text-[10px] font-semibold text-[var(--color-muted)]">
                        {COPY.crew.demoLabel}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-[var(--color-muted)]">{COPY.crew.requestLine}</p>
                </div>
                <form action={claimSpotAction.bind(null, req.id)}>
                  <SpotterButton type="submit" variant="pill">
                    {COPY.spot.claimCta}
                  </SpotterButton>
                </form>
              </SpotterCard>
            ))}
          </section>
        )}

        <section className="space-y-2">
          <h2 className="text-sm font-bold">Members ({members.length}/6)</h2>
          <SpotterCard className="space-y-2.5">
            {members.map((m) => (
              <div key={m.id} className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-lime)]/15 text-xs font-bold text-[var(--color-lime)]">
                  {m.nickname.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{m.nickname}</span>
                  {m.kind === "demo" && (
                    <span className="rounded-full border border-[var(--color-hairline)] px-2 py-0.5 text-[10px] text-[var(--color-muted)]">
                      {COPY.crew.demoLabel}
                    </span>
                  )}
                  {m.id === user.id && (
                    <span className="text-xs text-[var(--color-muted)]">(you)</span>
                  )}
                </div>
              </div>
            ))}
          </SpotterCard>
          {user.isDemoCrew && (
            <p className="text-xs text-[var(--color-muted)]">{COPY.crew.demoNotice}</p>
          )}
        </section>
      </main>
      <BottomBar />
    </PhoneFrame>
  );
}
