"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { COPY } from "@/content/copy";

const NAV_ITEMS = [
  { href: "/today", label: COPY.nav.today },
  { href: "/crew", label: COPY.nav.crew },
  { href: "/you", label: COPY.nav.you },
] as const;

export function BottomBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="spotter-glass fixed bottom-4 left-1/2 z-40 flex w-[calc(var(--frame-w)-32px)] max-w-[358px] -translate-x-1/2 items-center justify-around rounded-full px-2 py-1.5"
    >
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-[44px] flex-1 items-center justify-center rounded-full px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-lime)] ${
              active
                ? "bg-[var(--color-lime)]/15 text-[var(--color-lime)]"
                : "text-[var(--color-muted)] hover:text-[var(--color-text)]"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
