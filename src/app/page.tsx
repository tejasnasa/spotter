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

          <SpotterCard className="space-y-3.5">
            <p className="text-sm font-semibold">{COPY.brand.howTitle}</p>
            <ol className="space-y-2.5">
              {COPY.brand.howSteps.map((step, idx) => (
                <li key={idx} className="flex gap-3 text-sm leading-relaxed text-[var(--color-muted)]">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-lime)]/15 text-[11px] font-bold text-[var(--color-lime)]">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <div className="pt-1">
              <RouteDot from={0} to={0} target={120} />
              <p className="text-center text-[11px] text-[var(--color-muted)]">
                {COPY.brand.howDotCaption}
              </p>
            </div>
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
            {COPY.brand.demoNote}
          </p>
        </div>
      </main>
    </PhoneFrame>
  );
}
