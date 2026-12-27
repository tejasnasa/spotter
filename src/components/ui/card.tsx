import type { ReactNode } from "react";

export function SpotterCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`spotter-card p-4 ${className}`}>{children}</div>;
}
