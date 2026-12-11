"use client";

import React from "react";

interface BrandMarkProps {
  className?: string;
  variant?: "forest" | "volt" | "mono";
}

export function BrandMark({
  className = "w-9 h-9",
  variant = "forest",
}: BrandMarkProps) {
  const bgClass =
    variant === "volt"
      ? "bg-[#C6F135] text-[#0A0D0C]"
      : variant === "mono"
        ? "bg-[#1C1917] text-[#FAF7F2]"
        : "bg-[#083A18] text-[#F4F6F4] border border-[#C6F135]/35";

  return (
    <div
      className={`${className} rounded-xl flex items-center justify-center shrink-0 shadow-sm ${bgClass}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-[62%] h-[62%]"
      >
        <path
          d="M14 14L28 24M14 14V50L34 36V28L18 39V22L30 30L46 19V42L36 49M50 50L36 40"
          stroke="currentColor"
          strokeWidth="5.2"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      </svg>
    </div>
  );
}

export function BrandLockup({
  subtitle = "O classico resiste ao tempo.",
  compact = false,
}: {
  subtitle?: string;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <BrandMark className={compact ? "w-9 h-9" : "w-10 h-10"} />
      <div className="leading-tight min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-sans text-base sm:text-lg font-extrabold tracking-[-0.03em] text-[#F4F6F4] uppercase">
            MR. WICK
          </span>
          <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] px-2 py-0.5 rounded-full bg-[#C6F135]/15 text-[#C6F135] border border-[#C6F135]/35">
            OS
          </span>
        </div>
        {!compact ? (
          <p className="hidden sm:block text-[11px] text-[#9CA8A1] truncate mt-0.5">
            {subtitle}
          </p>
        ) : null}
      </div>
    </div>
  );
}
