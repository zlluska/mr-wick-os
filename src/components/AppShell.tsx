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
      <div className="min-h-screen bg-[#F6F4EE] flex flex-col items-center justify-center p-6">
        <div className="atelier-card-strong px-8 py-7 text-center max-w-xs w-full">
          <div className="flex justify-center mb-4">
            <BrandLockup compact />
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#EDE8DC] overflow-hidden border border-[#16211A]/20">
            <div className="h-full w-1/2 bg-[#083A18] animate-pulse rounded-full" />
          </div>
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#516056] mt-3">
            Carregando bancada
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4EE] text-[#16211A]">
      <header className="no-print sticky top-0 z-40 bg-[#F6F4EE]/95 backdrop-blur-md border-b-[1.5px] border-[#16211A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16 sm:h-[72px] gap-3">
            <Link href="/dashboard" className="group focus:outline-none">
              <BrandLockup />
            </Link>

            {/* Navegacao Desktop */}
            <nav
              aria-label="Navegacao principal"
              className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-[#EDE8DC] border-[1.5px] border-[#16211A]"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
                      active
                        ? "bg-[#083A18] text-[#F6F4EE] shadow-xs"
                        : "text-[#516056] hover:text-[#16211A] hover:bg-white/60"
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
                <div className="hidden md:flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white border-[1.5px] border-[#16211A]">
                  <span className="w-2 h-2 rounded-full bg-[#083A18] shrink-0" />
                  <div className="leading-tight text-right">
                    <p className="text-xs font-bold text-[#16211A] truncate max-w-[140px]">
                      {currentUser.name}
                    </p>
                    <p className="text-[10px] text-[#516056] truncate max-w-[155px]">
                      {ROLE_LABELS[currentUser.role] ?? currentUser.role}
                    </p>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-[#083A18] shrink-0" />
                </div>
              ) : null}

              <button
                type="button"
                onClick={handleSwitchOperator}
                disabled={switchingOperator}
                className="btn-forest inline-flex items-center gap-1.5 px-4 min-h-[42px] text-xs cursor-pointer disabled:opacity-60"
                title="Trocar Operador via PIN"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#D9F25C]" />
                <span className="hidden sm:inline">
                  {switchingOperator ? "Saindo..." : "Trocar PIN"}
                </span>
                <span className="sm:hidden">PIN</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="lg:hidden btn-paper min-h-[42px] min-w-[42px] flex items-center justify-center cursor-pointer"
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
          <div className="hidden sm:flex items-center justify-between py-2 border-t border-[#D7D0C1] text-[11px] text-[#516056]">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D9F25C] text-[#16211A] border border-[#16211A] font-mono font-semibold text-[10px] uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-[#083A18]" />
                Fase 1 Ativa: Core + Alfaiataria
              </span>
              <span className="text-[#CFC7B5]">/</span>
              <span className="text-[#516056] font-mono text-[10px] uppercase tracking-wider">
                Proximos modulos: Tarefas Konclui · CAVABEM · CRM · Jarvis IA
              </span>
            </div>
            {currentUser?.unitName ? (
              <span className="text-[11px] text-[#516056]">
                Unidade:{" "}
                <strong className="text-[#16211A] font-semibold">
                  {currentUser.unitName}
                </strong>
              </span>
            ) : null}
          </div>
        </div>

        {/* Menu Mobile / Tablet */}
        {mobileMenuOpen ? (
          <div className="lg:hidden border-t-[1.5px] border-[#16211A] bg-[#FFFFFF] px-4 py-4 space-y-3">
            {currentUser ? (
              <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-[#EDE8DC] border border-[#16211A]/20">
                <div>
                  <p className="text-sm font-bold text-[#16211A]">
                    {currentUser.name}
                  </p>
                  <p className="text-xs text-[#516056]">
                    {ROLE_LABELS[currentUser.role] ?? currentUser.role}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSwitchOperator}
                  className="inline-flex items-center gap-1.5 text-xs text-[#083A18] font-bold"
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
                    className={`flex items-center gap-2.5 px-4 min-h-[44px] rounded-xl text-sm font-semibold border transition-colors ${
                      active
                        ? "bg-[#083A18] text-[#F6F4EE] border-[#083A18]"
                        : "bg-[#F6F4EE] text-[#16211A] border-[#D7D0C1] hover:bg-[#EDE8DC]"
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
