"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Delete,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { BrandLockup } from "@/components/BrandMark";
import { QuickListUser, ROLE_LABELS } from "@/components/types";

type LoginTab = "PIN" | "EMAIL";

const DEMO_HINTS = [
  { role: "Diretoria", pin: "1111", email: "diretoria@mrwick.demo" },
  { role: "Financeiro", pin: "2222", email: "financeiro@mrwick.demo" },
  { role: "Auditoria Comercial", pin: "3333", email: "" },
  { role: "Consultor(a) Vendas", pin: "4444", email: "" },
  { role: "Comercial Online", pin: "5555", email: "" },
  { role: "Mestre Alfaiate", pin: "6666", email: "" },
];

export default function LoginPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<LoginTab>("PIN");
  const [users, setUsers] = useState<QuickListUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [pin, setPin] = useState<string>("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showDemoHints, setShowDemoHints] = useState(false);
  const [isDemoEnv, setIsDemoEnv] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function fetchUsers() {
      try {
        const res = await fetch("/api/users/quick-list", { cache: "no-store" });
        const demoHost =
          process.env.NEXT_PUBLIC_DEMO_MODE === "true" ||
          (typeof window !== "undefined" &&
            (window.location.hostname === "localhost" ||
              window.location.hostname === "127.0.0.1" ||
              window.location.hostname.includes("vercel.app")));

        if (!res.ok) {
          if (!cancelled) setIsDemoEnv(demoHost);
          return;
        }
        const data = (await res.json()) as { users?: QuickListUser[] };
        if (!cancelled && data.users) {
          setUsers(data.users);
          if (data.users.length > 0) {
            setSelectedUserId(data.users[0].id);
          }
          setIsDemoEnv(
            demoHost ||
              data.users.some((u) => u.name.toLowerCase().includes("demo")),
          );
        }
      } catch {
        if (!cancelled) {
          setErrorMsg("Nao foi possivel carregar a lista de colaboradores.");
        }
      } finally {
        if (!cancelled) {
          setLoadingUsers(false);
        }
      }
    }
    void fetchUsers();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedUser = users.find((u) => u.id === selectedUserId) ?? null;

  function handleDigit(digit: string) {
    setErrorMsg(null);
    setPin((prev) => (prev.length < 6 ? prev + digit : prev));
  }

  function handleBackspace() {
    setErrorMsg(null);
    setPin((prev) => prev.slice(0, -1));
  }

  function handleClearPin() {
    setErrorMsg(null);
    setPin("");
  }

  async function submitPinLogin(e?: React.FormEvent) {
    e?.preventDefault();
    if (!selectedUserId) {
      setErrorMsg("Selecione um colaborador antes de digitar o PIN.");
      return;
    }
    if (pin.length < 4 || pin.length > 6) {
      setErrorMsg("O PIN deve ter entre 4 e 6 digitos.");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedUserId, pin }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "PIN invalido. Tente novamente.");
        setPin("");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("Erro de conexao ao autenticar por PIN.");
    } finally {
      setSubmitting(false);
    }
  }

  async function submitEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg("Informe e-mail e senha.");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Credenciais invalidas.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMsg("Erro de conexao ao autenticar por e-mail.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between py-6 sm:py-10 px-4 sm:px-6 relative overflow-hidden">
      {/* Glow atmosferico editorial */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-[#083A18]/45 blur-[120px]"
        aria-hidden="true"
      />

      <div className="max-w-5xl w-full mx-auto relative z-10 space-y-8">
        {/* Topbar minimalista estilo editorial */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <BrandLockup subtitle="Flagship Alfaiataria e Gestao" />
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.09] text-[11px] font-mono uppercase tracking-[0.14em] text-[#9CA8A1]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C6F135]" />
              Garanhuns / PE
            </span>
          </div>
        </div>

        {/* Hero Editorial estilo modelo 1 */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#083A18]/70 border border-[#C6F135]/30 text-[11px] font-mono uppercase tracking-[0.18em] text-[#C6F135]">
              <span>Sistema Operacional de Loja</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.04em] leading-[0.98] text-[#F4F6F4]">
              Precisao.{" "}
              <span className="text-[#C6F135]">Disciplina.</span>{" "}
              Resultado.
            </h1>
            <p className="text-sm sm:text-base text-[#9CA8A1] max-w-2xl leading-relaxed">
              O classico resiste ao tempo. Selecione seu operador ou utilize acesso executivo para gerenciar ordens de ajuste, auditoria 08h00 e liberacao financeira.
            </p>
          </div>

          <div className="hidden lg:flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#121715]/90 border border-white/[0.09] shrink-0">
            <div className="w-8 h-8 dot-accent-grid rounded-md opacity-80" />
            <div className="text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-[#F4F6F4]">
                Cadeia de Custodia
              </p>
              <p className="text-[11px] text-[#9CA8A1]">
                5 Etapas + 3 Vias A4 + QR
              </p>
            </div>
          </div>
        </div>

        {/* Container Principal */}
        <div className="editorial-card overflow-hidden">
          {/* Abas em Pilula */}
          <div className="p-3 sm:p-4 border-b border-white/[0.08] bg-[#0F1412] flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab("PIN");
                setErrorMsg(null);
              }}
              className={`flex-1 min-h-[46px] px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                activeTab === "PIN"
                  ? "bg-[#C6F135] text-[#0A0D0C] shadow-sm"
                  : "bg-white/[0.04] text-[#9CA8A1] hover:text-[#F4F6F4] hover:bg-white/[0.08]"
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>Tablet / Loja (PIN Rapido)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("EMAIL");
                setErrorMsg(null);
              }}
              className={`flex-1 min-h-[46px] px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                activeTab === "EMAIL"
                  ? "bg-[#C6F135] text-[#0A0D0C] shadow-sm"
                  : "bg-white/[0.04] text-[#9CA8A1] hover:text-[#F4F6F4] hover:bg-white/[0.08]"
              }`}
            >
              <Mail className="w-4 h-4" />
              <span>Acesso Remoto (Diretoria / Financeiro)</span>
            </button>
          </div>

          <div className="p-5 sm:p-8">
            {errorMsg ? (
              <div className="mb-6 flex items-start gap-2.5 p-4 rounded-xl bg-rose-500/15 border border-rose-400/35 text-[#FCA5A5] text-sm">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            ) : null}

            {activeTab === "PIN" ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                {/* Grade de Colaboradores */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-mono uppercase tracking-[0.18em] text-[#9CA8A1]">
                      01. Selecione seu Operador
                    </h2>
                    <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.08] text-[#C6F135] tabular-nums">
                      {users.length} ativos
                    </span>
                  </div>

                  {loadingUsers ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[1, 2, 3, 4].map((idx) => (
                        <div
                          key={idx}
                          className="h-20 rounded-2xl bg-white/[0.04] animate-pulse border border-white/[0.08]"
                        />
                      ))}
                    </div>
                  ) : users.length === 0 ? (
                    <div className="p-6 rounded-2xl border border-white/[0.08] bg-white/[0.03] text-sm text-[#9CA8A1]">
                      Nenhum colaborador ativo encontrado. Execute o seed do banco para ambiente demo.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {users.map((u) => {
                        const selected = u.id === selectedUserId;
                        return (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => {
                              setSelectedUserId(u.id);
                              setErrorMsg(null);
                            }}
                            className={`text-left p-4 rounded-2xl border transition-all duration-150 cursor-pointer min-h-[78px] flex items-start justify-between gap-3 active:scale-[0.99] ${
                              selected
                                ? "bg-[#083A18]/80 text-[#F4F6F4] border-[#C6F135] ring-2 ring-[#C6F135]/25 shadow-lg"
                                : "bg-[#161C19] text-[#F4F6F4] border-white/[0.08] hover:border-white/25 hover:bg-[#1B231F]"
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-sm tracking-[-0.01em] truncate">
                                {u.name}
                              </p>
                              <p
                                className={`text-xs mt-0.5 font-medium truncate ${
                                  selected ? "text-[#C6F135]" : "text-[#9CA8A1]"
                                }`}
                              >
                                {ROLE_LABELS[u.role] ?? u.role}
                              </p>
                              <p className="text-[11px] text-[#6E7B74] truncate mt-0.5">
                                {u.departmentName}
                              </p>
                            </div>
                            {selected ? (
                              <CheckCircle2 className="w-5 h-5 text-[#C6F135] shrink-0" />
                            ) : (
                              <UserCheck className="w-4 h-4 text-[#6E7B74] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Teclado Numerico Touch */}
                <form
                  onSubmit={submitPinLogin}
                  className="lg:col-span-5 editorial-card-elevated p-5 sm:p-6 space-y-5"
                >
                  <div>
                    <h2 className="text-xs font-mono uppercase tracking-[0.18em] text-[#9CA8A1]">
                      02. Digite seu PIN (4 a 6 digitos)
                    </h2>
                    {selectedUser ? (
                      <p className="text-sm text-[#F4F6F4] mt-1.5 font-semibold">
                        Operador:{" "}
                        <span className="text-[#C6F135]">
                          {selectedUser.name}
                        </span>
                      </p>
                    ) : null}
                  </div>

                  {/* Display de pontos + input teclado */}
                  <div className="bg-[#0A0D0C] border border-white/[0.12] rounded-xl px-4 py-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      {[0, 1, 2, 3, 4, 5].map((idx) => (
                        <span
                          key={idx}
                          className={`w-3.5 h-3.5 rounded-full border transition-all duration-150 ${
                            idx < pin.length
                              ? "bg-[#C6F135] border-[#C6F135] scale-110 shadow-[0_0_10px_rgba(198,241,53,0.45)]"
                              : "bg-transparent border-white/20"
                          }`}
                        />
                      ))}
                    </div>
                    <input
                      type="password"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      value={pin}
                      onChange={(e) => {
                        const clean = e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 6);
                        setPin(clean);
                        setErrorMsg(null);
                      }}
                      placeholder="PIN"
                      aria-label="PIN numerico"
                      className="w-24 text-right font-mono text-sm bg-transparent outline-none text-[#F4F6F4] placeholder:text-[#6E7B74]"
                    />
                  </div>

                  {/* Teclado Touch Fitts's Law >= 56px */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(
                      (digit) => (
                        <button
                          key={digit}
                          type="button"
                          onClick={() => handleDigit(digit)}
                          className="h-14 rounded-xl bg-[#111614] border border-white/[0.1] hover:border-[#C6F135]/50 hover:bg-[#1A221E] active:scale-[0.96] text-xl font-bold tabular-nums text-[#F4F6F4] transition-all cursor-pointer"
                        >
                          {digit}
                        </button>
                      ),
                    )}
                    <button
                      type="button"
                      onClick={handleClearPin}
                      className="h-14 rounded-xl bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.09] text-xs font-semibold uppercase tracking-wider text-[#9CA8A1] transition-all cursor-pointer"
                    >
                      Limpar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDigit("0")}
                      className="h-14 rounded-xl bg-[#111614] border border-white/[0.1] hover:border-[#C6F135]/50 hover:bg-[#1A221E] active:scale-[0.96] text-xl font-bold tabular-nums text-[#F4F6F4] transition-all cursor-pointer"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      onClick={handleBackspace}
                      className="h-14 rounded-xl bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.09] flex items-center justify-center text-[#9CA8A1] transition-all cursor-pointer"
                      aria-label="Apagar ultimo digito"
                    >
                      <Delete className="w-5 h-5" />
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !selectedUserId || pin.length < 4}
                    className="btn-volt w-full h-13 text-xs uppercase tracking-[0.12em] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Lock className="w-4 h-4" />
                    <span>
                      {submitting ? "Validando PIN..." : "Entrar no Sistema"}
                    </span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            ) : (
              <form
                onSubmit={submitEmailLogin}
                className="max-w-md mx-auto space-y-5 py-4"
              >
                <div className="text-center space-y-2 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#083A18] border border-[#C6F135]/30 flex items-center justify-center mx-auto">
                    <ShieldCheck className="w-6 h-6 text-[#C6F135]" />
                  </div>
                  <h2 className="text-2xl font-bold tracking-[-0.03em] text-[#F4F6F4]">
                    Acesso Executivo e Financeiro
                  </h2>
                  <p className="text-xs text-[#9CA8A1]">
                    Utilize seu e-mail corporativo e senha para acesso remoto.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-[#9CA8A1] mb-1.5">
                    E-mail Corporativo
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="diretoria@mrwick.demo"
                    required
                    className="editorial-input w-full h-12 px-4 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-[#9CA8A1] mb-1.5">
                    Senha
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Digite sua senha"
                    required
                    className="editorial-input w-full h-12 px-4 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-volt w-full h-13 text-xs uppercase tracking-[0.12em] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <span>
                    {submitting
                      ? "Autenticando..."
                      : "Acessar Painel Executivo"}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Dica Discreta apenas em ambiente demo */}
        {isDemoEnv ? (
          <div className="text-center">
            <button
              type="button"
              onClick={() => setShowDemoHints((prev) => !prev)}
              className="text-xs text-[#9CA8A1] hover:text-[#C6F135] underline underline-offset-4 cursor-pointer transition-colors"
            >
              {showDemoHints
                ? "Ocultar credenciais do ambiente demo"
                : "Ambiente Demo: visualizar PINs e acessos de demonstracao"}
            </button>

            {showDemoHints ? (
              <div className="mt-4 max-w-2xl mx-auto editorial-card p-5 text-left text-xs text-[#9CA8A1]">
                <p className="font-semibold text-[#F4F6F4] mb-3">
                  Credenciais de demonstracao (dados sanitizados):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DEMO_HINTS.map((item) => (
                    <div
                      key={item.pin}
                      className="flex items-center justify-between bg-white/[0.04] px-3 py-2 rounded-xl border border-white/[0.08]"
                    >
                      <span>{item.role}</span>
                      <span className="font-mono font-bold text-[#C6F135]">
                        PIN {item.pin}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11px] text-[#6E7B74]">
                  Acesso remoto demo: diretoria@mrwick.demo ou financeiro@mrwick.demo (consulte a senha seed no README).
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
