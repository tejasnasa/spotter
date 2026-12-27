"use client";

interface RouteDotProps {
  from: number;
  to: number;
  target: number;
  className?: string;
}

export function RouteDot({ from, to, target, className = "" }: RouteDotProps) {
  const safeTarget = Math.max(target, 1);
  const ratio = Math.max(0, Math.min(1, to / safeTarget));
  const prevRatio = Math.max(0, Math.min(1, from / safeTarget));
  const cx = 16 + ratio * 288;
  const prevCx = 16 + prevRatio * 288;

  return (
    <svg
      viewBox="0 0 320 44"
      className={`h-11 w-full ${className}`}
      role="img"
      aria-label={`Crew progress: ${to} of ${target} points`}
    >
      <line
        x1="16"
        y1="22"
        x2="304"
        y2="22"
        stroke="rgb(255 255 255 / 0.14)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <line
        x1="16"
        y1="22"
        x2={cx}
        y2="22"
        stroke="#B7FF00"
        strokeWidth="4"
        strokeLinecap="round"
        style={{ transition: "x2 500ms cubic-bezier(0.22, 1, 0.36, 1)" }}
      />
      {from !== to && (
        <circle cx={prevCx} cy="22" r="4" fill="#B7FF00" fillOpacity="0.35" />
      )}
      <circle
        cx={cx}
        cy="22"
        r="11"
        fill="#B7FF00"
        fillOpacity="0.22"
        style={{ transition: "cx 500ms cubic-bezier(0.22, 1, 0.36, 1)" }}
      />
      <circle
        cx={cx}
        cy="22"
        r="6"
        fill="#B7FF00"
        style={{ transition: "cx 500ms cubic-bezier(0.22, 1, 0.36, 1)" }}
      />
    </svg>
  );
}
