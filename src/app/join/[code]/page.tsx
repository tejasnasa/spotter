import Link from "next/link";
import { PhoneFrame } from "@/components/phone-frame";
import { SpotterCard } from "@/components/ui/card";
import { lookupActiveInvite } from "@/server/crews";
import { getDb } from "@/server/db/client";

export const dynamic = "force-dynamic";

export default async function JoinPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const db = getDb();
  const invite = await lookupActiveInvite(db, code).catch(() => null);

  return (
    <PhoneFrame>
      <main className="flex flex-1 flex-col justify-between px-6 py-10">
        <div className="space-y-4 pt-12">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-lime)]">
            Spotter
          </p>
          {invite ? (
            <>
              <h1 className="text-3xl font-bold leading-tight">
                {invite.inviterName} wants you in their corner
              </h1>
              <SpotterCard className="space-y-1">
                <p className="text-sm font-semibold">{invite.crewName}</p>
                <p className="text-xs text-[var(--color-muted)]">
                  {invite.memberCount} / 6 members
                </p>
              </SpotterCard>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold">This invite isn&apos;t active</h1>
              <p className="text-sm text-[var(--color-muted)]">
                It may have expired or been replaced. You can still start your own crew in one tap.
              </p>
            </>
          )}
        </div>

        <Link
          href={invite && invite.memberCount < 6 ? `/start?invite=${encodeURIComponent(code)}` : "/start"}
          className="flex min-h-[50px] w-full items-center justify-center rounded-[14px] bg-[var(--color-lime)] px-5 py-3 text-[15px] font-bold text-[var(--color-on-lime)]"
        >
          {invite && invite.memberCount < 6 ? "Join the crew" : "Start Spotter"}
        </Link>
      </main>
    </PhoneFrame>
  );
}
