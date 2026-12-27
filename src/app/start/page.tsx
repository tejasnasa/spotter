import { startGuestAction } from "@/app/actions";
import { PhoneFrame } from "@/components/phone-frame";
import { TimezoneField } from "@/components/timezone-field";
import { SpotterButton } from "@/components/ui/button";
import { SpotterCard } from "@/components/ui/card";
import { COPY } from "@/content/copy";

export default async function StartPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string }>;
}) {
  const params = await searchParams;
  const inviteCode = params.invite?.trim() ?? "";

  return (
    <PhoneFrame>
      <main className="flex flex-1 flex-col overflow-y-auto px-5 py-6">
        <header className="mb-6 space-y-1">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-lime)]">
            {COPY.brand.name}
          </p>
          <h1 className="text-2xl font-bold">{COPY.onboarding.title}</h1>
          <p className="text-sm text-[var(--color-muted)]">{COPY.onboarding.subtitle}</p>
        </header>

        <form action={startGuestAction} className="flex flex-1 flex-col gap-4">
          <TimezoneField />
          {inviteCode && <input type="hidden" name="invite" value={inviteCode} />}

          <SpotterCard className="space-y-2">
            <label htmlFor="nickname" className="block text-sm font-semibold">
              {COPY.onboarding.nicknameLabel}
            </label>
            <input
              id="nickname"
              name="nickname"
              type="text"
              required
              maxLength={24}
              autoComplete="off"
              placeholder="e.g. Sunny, Jo, K"
              className="w-full min-h-[44px] rounded-[12px] border border-[var(--color-hairline)] bg-black/40 px-3 text-sm text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus-visible:outline-2 focus-visible:outline-[var(--color-lime)]"
            />
            <p className="text-xs text-[var(--color-muted)]">{COPY.onboarding.nicknameHint}</p>
          </SpotterCard>

          <SpotterCard className="space-y-2.5">
            <p className="text-sm font-semibold">{COPY.onboarding.levelQuestion}</p>
            <div className="grid grid-cols-1 gap-2">
              {[
                { value: "starter", label: "Just starting", desc: "Gentle reps, no rush" },
                { value: "easy", label: "Moving sometimes", desc: "Comfortable light pace" },
                { value: "steady", label: "Feeling steady", desc: "Ready for fuller sets" },
              ].map((opt, idx) => (
                <label
                  key={opt.value}
                  className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-[12px] border border-[var(--color-hairline)] bg-white/[0.02] px-3 py-2 has-[:checked]:border-[var(--color-lime)] has-[:checked]:bg-[var(--color-lime)]/10"
                >
                  <input
                    type="radio"
                    name="level"
                    value={opt.value}
                    defaultChecked={idx === 0}
                    className="accent-[#B7FF00]"
                  />
                  <span>
                    <span className="block text-sm font-semibold">{opt.label}</span>
                    <span className="block text-xs text-[var(--color-muted)]">{opt.desc}</span>
                  </span>
                </label>
              ))}
            </div>
          </SpotterCard>

          <SpotterCard className="space-y-2.5">
            <p className="text-sm font-semibold">{COPY.onboarding.minutesQuestion}</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "3", label: "3 min" },
                { value: "5", label: "5 min" },
                { value: "10", label: "10 min" },
              ].map((opt, idx) => (
                <label
                  key={opt.value}
                  className="flex min-h-[44px] cursor-pointer items-center justify-center rounded-[12px] border border-[var(--color-hairline)] bg-white/[0.02] px-3 text-sm font-semibold has-[:checked]:border-[var(--color-lime)] has-[:checked]:bg-[var(--color-lime)]/10 has-[:checked]:text-[var(--color-lime)]"
                >
                  <input
                    type="radio"
                    name="minutes"
                    value={opt.value}
                    defaultChecked={idx === 1}
                    className="sr-only"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </SpotterCard>

          <SpotterCard className="space-y-2.5">
            <p className="text-sm font-semibold">{COPY.onboarding.placeQuestion}</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: "bedroom", label: "Bedroom" },
                { value: "living_room", label: "Living room" },
                { value: "desk", label: "By desk" },
              ].map((opt, idx) => (
                <label
                  key={opt.value}
                  className="flex min-h-[44px] cursor-pointer items-center justify-center rounded-[12px] border border-[var(--color-hairline)] bg-white/[0.02] px-2 text-center text-xs font-semibold has-[:checked]:border-[var(--color-lime)] has-[:checked]:bg-[var(--color-lime)]/10 has-[:checked]:text-[var(--color-lime)]"
                >
                  <input
                    type="radio"
                    name="place"
                    value={opt.value}
                    defaultChecked={idx === 0}
                    className="sr-only"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </SpotterCard>

          <div className="mt-auto pt-2">
            <SpotterButton type="submit" variant="primary">
              {COPY.onboarding.submitCta}
            </SpotterButton>
          </div>
        </form>
      </main>
    </PhoneFrame>
  );
}
