"use client";

import { Button, type ButtonProps } from "@ui-sdk/react/button";

type Variant = "primary" | "secondary" | "pill" | "ghost";

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "w-full min-h-[50px] rounded-[14px] bg-[var(--color-lime)] px-5 py-3 text-[15px] font-bold text-[var(--color-on-lime)] hover:brightness-95 active:scale-[0.99] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-lime)] disabled:opacity-50",
  secondary:
    "w-full min-h-[48px] rounded-[14px] border border-[var(--color-hairline)] bg-white/[0.04] px-5 py-3 text-[15px] font-semibold text-[var(--color-text)] hover:bg-white/[0.08] active:scale-[0.99] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-lime)] disabled:opacity-50",
  pill:
    "inline-flex min-h-[40px] items-center justify-center rounded-full bg-[var(--color-lime)] px-4 py-1.5 text-sm font-bold text-[var(--color-on-lime)] hover:brightness-95 active:scale-[0.98] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-lime)] disabled:opacity-50",
  ghost:
    "inline-flex min-h-[44px] items-center justify-center rounded-[14px] px-3 py-2 text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-text)] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-lime)]",
};

export interface SpotterButtonProps extends ButtonProps {
  variant?: Variant;
}

export function SpotterButton({
  variant = "primary",
  className = "",
  ...props
}: SpotterButtonProps) {
  return (
    <Button
      className={`${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}
