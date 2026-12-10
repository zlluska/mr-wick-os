"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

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
    <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-6">
      <div className="max-w-md w-full border border-[#D6CFC2] bg-[#F3ECE1] rounded-2xl p-8 text-center shadow-sm">
        <div className="w-14 h-14 mx-auto rounded-lg bg-[#1C1917] border border-[#A68A5B] flex items-center justify-center text-[#A68A5B] font-serif text-2xl font-bold mb-4">
          W
        </div>
        <h1 className="font-serif text-3xl font-semibold text-[#1C1917] tracking-wide">
          MR. WICK OS
        </h1>
        <p className="text-sm italic text-[#A68A5B] mt-1">
          O classico resiste ao tempo.
        </p>
        <p className="text-xs text-[#57534E] mt-5">
          Verificando sessao do operador...
        </p>
      </div>
    </div>
  );
}
