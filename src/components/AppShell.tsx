"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ClipboardCheck,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Scissors,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { AuthUser, ROLE_LABELS } from "./types";

interface AppShellProps {
  children: React.ReactNode;
  user?: AuthUser | null;
  requireAuth?: boolean;
  onUserLoaded?: (user: AuthUser) => void;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, match: "/dashboard" },
  { href: "/alfaiataria", label: "Alfaiataria", icon: Scissors, match: "/alfaiataria" },
  { href: "/alfaiataria/romaneio", label: "Romaneio", icon: FileSpreadsheet, match: "/alfaiataria/romaneio" },
  { href: "/alfaiataria?tab=audit08h", label: "Auditoria 08h00", icon: ClipboardCheck, match: "audit08h" },
  { href: "/alfaiataria?tab=finance", label: "Financeiro", icon: Wallet, match: "finance" },
];

export default function AppShell({
  children,
  user: externalUser,
  requireAuth = true,
  onUserLoaded,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [fetchedUser, setFetchedUser] = useState<AuthUser | null>(null);
  const [loadingAuth, setLoadingAuth] = useState<boolean>(!externalUser && requireAuth);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [switchingOperator, setSwitchingOperator] = useState(false);

  const currentUser = externalUser ?? fetchedUser;
  const effectiveLoadingAuth = externalUser ? false : loadingAuth;

  useEffect(() => {
    if (externalUser) {
      return;
    }

    let cancelled = false;
    async function loadMe() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok) {
          if (requireAuth && !cancelled) {
            router.replace("/login");
          }
          return;
        }
        const data = (await res.json()) as { user?: AuthUser };
        if (!cancelled && data.user) {
          setFetchedUser(data.user);
          onUserLoaded?.(data.user);
        }
      } catch {
        if (requireAuth && !cancelled) {
          router.replace("/login");
        }
      } finally {
        if (!cancelled) {
          setLoadingAuth(false);
        }
      }
    }

    void loadMe();
    return () => {
      cancelled = true;
    };
  }, [externalUser, requireAuth, router, onUserLoaded]);

  async function handleSwitchOperator() {
    setSwitchingOperator(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignora erro de rede e prossegue para troca de operador
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  function isNavActive(item: (typeof NAV_ITEMS)[number]) {
    if (item.match === "/alfaiataria/romaneio") {
      return pathname.startsWith("/alfaiataria/romaneio");
    }
    if (item.match === "/alfaiataria") {
      return pathname === "/alfaiataria" || (pathname.startsWith("/alfaiataria/") && !pathname.startsWith("/alfaiataria/romaneio"));
    }
    if (item.match === "/dashboard") {
      return pathname === "/dashboard";
    }
    return false;
  }

  if (effectiveLoadingAuth) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex flex-col items-center justify-center p-6">
        <div className="border border-[#D6CFC2] bg-[#F3ECE1] px-8 py-6 rounded-xl text-center shadow-sm">
          <p className="font-serif text-2xl font-semibold tracking-wide text-[#1C1917]">
            MR. WICK
          </p>
          <p className="text-xs uppercase tracking-[0.2em] text-[#A68A5B] mt-1">
            Carregando sessao operacional...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1917]">
      <header className="no-print sticky top-0 z-40 bg-[#1C1917] text-[#FAF7F2] border-b border-[#A68A5B]/40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16 gap-3">
            {/* Marca Mr. WICK */}
            <div className="flex items-center gap-3 min-w-0">
              <Link href="/dashboard" className="flex items-center gap-3 group">
                <div className="w-9 h-9 rounded-md border border-[#A68A5B] bg-[#292524] flex items-center justify-center text-[#A68A5B] font-serif font-bold text-lg tracking-tight group-hover:bg-[#A68A5B] group-hover:text-[#1C1917] transition-colors">
                  W
                </div>
                <div className="leading-tight">
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-lg sm:text-xl font-semibold tracking-wider text-[#FAF7F2]">
                      MR. WICK
                    </span>
                    <span className="text-[10px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded bg-[#A68A5B]/20 text-[#A68A5B] border border-[#A68A5B]/40">
                      OS
                    </span>
                  </div>
                  <p className="hidden sm:block text-[11px] italic text-[#D6CFC2]">
                    O classico resiste ao tempo.
                  </p>
                </div>
              </Link>
            </div>

            {/* Navegacao Desktop */}
            <nav className="hidden lg:flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#A68A5B] text-[#1C1917] font-semibold"
                        : "text-[#F3ECE1] hover:bg-white/10"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Operador Atual + Trocar Operador */}
            <div className="flex items-center gap-2 sm:gap-3">
              {currentUser ? (
                <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
                  <ShieldCheck className="w-4 h-4 text-[#A68A5B] shrink-0" />
                  <div className="leading-tight text-right">
                    <p className="text-xs font-semibold text-[#FAF7F2] truncate max-w-[150px]">
                      {currentUser.name}
                    </p>
                    <p className="text-[10px] text-[#D6CFC2] truncate max-w-[160px]">
                      {ROLE_LABELS[currentUser.role] ?? currentUser.role}
                      {currentUser.departmentName ? ` | ${currentUser.departmentName}` : ""}
                    </p>
                  </div>
                </div>
              ) : null}

              <button
                type="button"
                onClick={handleSwitchOperator}
                disabled={switchingOperator}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md bg-[#A68A5B] hover:bg-[#b89b6a] text-[#1C1917] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                title="Trocar Operador via PIN"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {switchingOperator ? "Saindo..." : "Trocar Operador (PIN)"}
                </span>
                <span className="sm:hidden">PIN</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="lg:hidden p-2 rounded-md text-[#FAF7F2] hover:bg-white/10 min-h-[40px] min-w-[40px] flex items-center justify-center"
                aria-label="Abrir menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Barra secundaria: Modulos Futuros */}
          <div className="hidden sm:flex items-center justify-between py-1.5 border-t border-white/10 text-[11px] text-[#D6CFC2]">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[#A68A5B] font-semibold uppercase tracking-wider text-[10px]">
                Fase 1 Ativa:
              </span>
              <span className="px-2 py-0.5 rounded bg-[#1F6E4A]/30 text-[#A7F3D0] border border-[#1F6E4A]/50">
                Core + Alfaiataria e Ajustes
              </span>
              <span className="text-white/30">|</span>
              <span className="text-[#D6CFC2]/80">
                Em breve: Tarefas, CAVABEM, CRM, Jarvis IA
              </span>
            </div>
            {currentUser?.unitName ? (
              <span className="text-[11px] text-[#D6CFC2]">
                Unidade: <strong className="text-[#FAF7F2]">{currentUser.unitName}</strong>
              </span>
            ) : null}
          </div>
        </div>

        {/* Menu Mobile / Tablet */}
        {mobileMenuOpen ? (
          <div className="lg:hidden border-t border-white/10 bg-[#1C1917] px-4 py-3 space-y-2">
            {currentUser ? (
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/5 border border-white/10">
                <div>
                  <p className="text-sm font-semibold text-[#FAF7F2]">{currentUser.name}</p>
                  <p className="text-xs text-[#D6CFC2]">
                    {ROLE_LABELS[currentUser.role] ?? currentUser.role}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSwitchOperator}
                  className="inline-flex items-center gap-1 text-xs text-[#A68A5B] font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  Sair
                </button>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-md text-sm font-medium ${
                      active
                        ? "bg-[#A68A5B] text-[#1C1917] font-semibold"
                        : "text-[#F3ECE1] hover:bg-white/10"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
            <p className="text-[11px] text-[#D6CFC2]/80 pt-1">
              Em breve: Tarefas, CAVABEM, CRM, Jarvis IA
            </p>
          </div>
        ) : null}
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 print-container">
        {children}
      </main>
    </div>
  );
}
