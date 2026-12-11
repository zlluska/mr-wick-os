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
import { BrandLockup } from "./BrandMark";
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
  { href: "/alfaiataria?tab=audit08h", label: "Auditoria 08h", icon: ClipboardCheck, match: "audit08h" },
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
      // Prossegue para troca de operador mesmo em erro de rede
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
      return (
        pathname === "/alfaiataria" ||
        (pathname.startsWith("/alfaiataria/") &&
          !pathname.startsWith("/alfaiataria/romaneio"))
      );
    }
    if (item.match === "/dashboard") {
      return pathname === "/dashboard";
    }
    return false;
  }

  if (effectiveLoadingAuth) {
    return (
      <div className="min-h-screen bg-[#0A0D0C] flex flex-col items-center justify-center p-6">
        <div className="editorial-card px-8 py-7 text-center max-w-xs w-full">
          <div className="flex justify-center mb-4">
            <BrandLockup compact />
          </div>
          <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
            <div className="h-full w-1/2 bg-[#C6F135] animate-pulse rounded-full" />
          </div>
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#9CA8A1] mt-3">
            Sincronizando sessao
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col text-[#F4F6F4]">
      <header className="no-print sticky top-0 z-40 bg-[#0A0D0C]/85 backdrop-blur-xl border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16 sm:h-[72px] gap-3">
            <Link href="/dashboard" className="group focus:outline-none">
              <BrandLockup />
            </Link>

            {/* Navegacao Desktop em Pilula */}
            <nav
              aria-label="Navegacao principal"
              className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-white/[0.04] border border-white/[0.08]"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all duration-150 ${
                      active
                        ? "bg-[#C6F135] text-[#0A0D0C] shadow-sm"
                        : "text-[#9CA8A1] hover:text-[#F4F6F4] hover:bg-white/[0.06]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Operador + Troca Rapida */}
            <div className="flex items-center gap-2 sm:gap-3">
              {currentUser ? (
                <div className="hidden md:flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08]">
                  <span className="w-2 h-2 rounded-full bg-[#C6F135] shrink-0" />
                  <div className="leading-tight text-right">
                    <p className="text-xs font-semibold text-[#F4F6F4] truncate max-w-[140px]">
                      {currentUser.name}
                    </p>
                    <p className="text-[10px] text-[#9CA8A1] truncate max-w-[155px]">
                      {ROLE_LABELS[currentUser.role] ?? currentUser.role}
                    </p>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-[#C6F135] shrink-0" />
                </div>
              ) : null}

              <button
                type="button"
                onClick={handleSwitchOperator}
                disabled={switchingOperator}
                className="btn-volt inline-flex items-center gap-1.5 px-4 min-h-[42px] text-xs cursor-pointer disabled:opacity-60"
                title="Trocar Operador via PIN"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {switchingOperator ? "Saindo..." : "Trocar PIN"}
                </span>
                <span className="sm:hidden">PIN</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="lg:hidden btn-glass min-h-[42px] min-w-[42px] flex items-center justify-center cursor-pointer"
                aria-label="Abrir menu"
              >
                {mobileMenuOpen ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>

          {/* Barra secundaria de contexto */}
          <div className="hidden sm:flex items-center justify-between py-2 border-t border-white/[0.06] text-[11px] text-[#9CA8A1]">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#083A18]/80 text-[#C6F135] border border-[#C6F135]/25 font-mono text-[10px] uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C6F135]" />
                Fase 1 Ativa: Core + Alfaiataria
              </span>
              <span className="text-white/20">/</span>
              <span className="text-[#6E7B74] font-mono text-[10px] uppercase tracking-wider">
                Roadmap: Tarefas Konclui · CAVABEM · CRM · Jarvis IA
              </span>
            </div>
            {currentUser?.unitName ? (
              <span className="text-[11px] text-[#9CA8A1]">
                Unidade:{" "}
                <strong className="text-[#F4F6F4] font-semibold">
                  {currentUser.unitName}
                </strong>
              </span>
            ) : null}
          </div>
        </div>

        {/* Menu Mobile / Tablet */}
        {mobileMenuOpen ? (
          <div className="lg:hidden border-t border-white/[0.08] bg-[#121715] px-4 py-4 space-y-3">
            {currentUser ? (
              <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <div>
                  <p className="text-sm font-semibold text-[#F4F6F4]">
                    {currentUser.name}
                  </p>
                  <p className="text-xs text-[#9CA8A1]">
                    {ROLE_LABELS[currentUser.role] ?? currentUser.role}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSwitchOperator}
                  className="inline-flex items-center gap-1.5 text-xs text-[#C6F135] font-semibold"
                >
                  <LogOut className="w-4 h-4" />
                  Sair
                </button>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 px-4 min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
                      active
                        ? "bg-[#C6F135] text-[#0A0D0C]"
                        : "bg-white/[0.04] text-[#F4F6F4] hover:bg-white/[0.08]"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : null}
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 print-container">
        {children}
      </main>
    </div>
  );
}
