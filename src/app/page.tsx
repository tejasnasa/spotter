import Link from "next/link";
import { redirect } from "next/navigation";
import { PhoneFrame } from "@/components/phone-frame";
import { RouteDot } from "@/components/route-dot";
import { SpotterCard } from "@/components/ui/card";
import { COPY } from "@/content/copy";
import { getSessionUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser().catch(() => null);
  if (user) {
    redirect("/today");
  }

  return (
    <PhoneFrame>
      <main className="flex flex-1 flex-col justify-between px-6 py-10">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-lime)]">
            {COPY.brand.name}
          </p>
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <h1 className="text-4xl font-bold leading-tight tracking-tight">
              {COPY.brand.promise}
            </h1>
            <p className="text-[15px] leading-relaxed text-[var(--color-muted)]">
              {COPY.brand.subtitle}
            </p>
          </div>

          <SpotterCard className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--color-muted)]">
              <span>This week&apos;s crew route</span>
              <span className="tabular-nums text-[var(--color-lime)]">Moving</span>
            </div>
            <RouteDot from={20} to={64} target={100} />
          </SpotterCard>
        </div>

        <div className="space-y-3">
          <Link
            href="/start"
            className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] bg-[var(--color-lime)] px-5 py-3 text-[15px] font-bold text-[var(--color-on-lime)] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-lime)]"
          >
            {COPY.brand.startCta}
          </Link>
          <p className="text-center text-xs text-[var(--color-muted)]">
            No sign-up needed. Works right away with a demo crew.
          </p>
        </div>
      </main>
    </PhoneFrame>
  );
}
