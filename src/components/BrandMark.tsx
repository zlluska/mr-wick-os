"use client";

import React from "react";

interface BrandMarkProps {
  className?: string;
  variant?: "forest" | "paper";
}

export function BrandMark({
  className = "w-10 h-10",
  variant = "forest",
}: BrandMarkProps) {
  const bgClass =
    variant === "paper"
      ? "bg-[#FFFFFF] text-[#083A18] border-[1.5px] border-[#16211A]"
      : "bg-[#083A18] text-[#F6F4EE] border-[1.5px] border-[#16211A]";

  return (
    <div
      className={`${className} rounded-2xl flex items-center justify-center shrink-0 shadow-[2px_2px_0px_#16211A] ${bgClass}`}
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
          <span className="font-display text-lg sm:text-xl font-extrabold tracking-[-0.03em] text-[#16211A]">
            Mr. WICK
          </span>
          <span className="text-[10px] font-mono font-bold uppercase tracking-[0.12em] px-2 py-0.5 rounded-full bg-[#D9F25C] text-[#16211A] border border-[#16211A]">
            OS
          </span>
        </div>
        {!compact ? (
          <p className="hidden sm:block text-[11px] text-[#516056] truncate mt-0.5">
            {subtitle}
          </p>
        ) : null}
      </div>
    </div>
  );
}
