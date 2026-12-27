import { notFound } from "next/navigation";
import { PhoneFrame } from "@/components/phone-frame";
import { RouteDot } from "@/components/route-dot";
import { SpotterButton } from "@/components/ui/button";
import { SpotterCard } from "@/components/ui/card";
import { COPY } from "@/content/copy";

export default function DevKitPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <PhoneFrame>
      <div className="flex-1 overflow-y-auto px-5 py-6 space-y-5">
        <header className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-lime)]">
            Spotter Kit
          </p>
          <h1 className="text-2xl font-bold">{COPY.brand.promise}</h1>
        </header>

        <SpotterCard className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Route progress</span>
            <span className="text-sm tabular-nums text-[var(--color-muted)]">42 / 100</span>
          </div>
          <RouteDot from={30} to={42} target={100} />
        </SpotterCard>

        <div className="space-y-3">
          <SpotterButton variant="primary">Primary action</SpotterButton>
          <SpotterButton variant="secondary">Secondary action</SpotterButton>
          <div className="flex items-center gap-3">
            <SpotterButton variant="pill">Invite</SpotterButton>
            <SpotterButton variant="ghost">End here</SpotterButton>
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
}
