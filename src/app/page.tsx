"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { BrandLockup } from "@/components/BrandMark";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    async function checkAuth() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!cancelled) {
          router.replace(res.ok ? "/dashboard" : "/login");
        }
      } catch {
        if (!cancelled) {
          router.replace("/login");
        }
      }
    }
    checkAuth();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <div className="min-h-screen bg-[#F6F4EE] flex items-center justify-center p-6">
      <div className="max-w-sm w-full atelier-card-strong p-8 text-center space-y-5">
        <div className="flex justify-center">
          <BrandLockup />
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#EDE8DC] overflow-hidden border border-[#16211A]/20">
          <div className="h-full w-1/2 bg-[#083A18] animate-pulse rounded-full" />
        </div>
        <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#516056]">
          Abrindo bancada operacional
        </p>
      </div>
    </div>
  );
}
