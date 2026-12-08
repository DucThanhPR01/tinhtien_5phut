import { useId } from "react";
import { cn } from "@/lib/utils";

/** App logo: a stopwatch with "5" and a yellow 5-minute arc. Mirrors public/logo.svg (the favicon). */
export function Logo({ className }: { className?: string }) {
  const gradient = useId();
  return (
    <svg viewBox="0 0 64 64" className={cn("h-8 w-8", className)} role="img" aria-label="Tính tiền 5 phút">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f97316" />
          <stop offset="1" stopColor="#f43f5e" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradient})`} />
      <rect x="28" y="9" width="8" height="6" rx="2" fill="#fff" />
      <circle cx="32" cy="35" r="17" fill="none" stroke="#fff" strokeWidth="4" />
      <path d="M32 18 A17 17 0 0 1 40.5 20.28" fill="none" stroke="#fde047" strokeWidth="5" strokeLinecap="round" />
      <text
        x="32"
        y="42.5"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
        fontSize="21"
        fontWeight="900"
        fill="#fff"
      >
        5
      </text>
    </svg>
  );
}
