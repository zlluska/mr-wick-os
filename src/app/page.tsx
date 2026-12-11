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
    <div className="min-h-screen bg-[#0A0D0C] flex items-center justify-center p-6">
      <div className="max-w-sm w-full editorial-card p-8 text-center space-y-5">
        <div className="flex justify-center">
          <BrandLockup />
        </div>
        <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
          <div className="h-full w-1/2 bg-[#C6F135] animate-pulse rounded-full" />
        </div>
        <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#9CA8A1]">
          Verificando sessao do operador
        </p>
      </div>
    </div>
  );
}
