"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Delete,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { QuickListUser, ROLE_LABELS } from "@/components/types";

type LoginTab = "PIN" | "EMAIL";

const DEMO_HINTS = [
  { role: "Diretoria", pin: "1111", email: "diretoria@mrwick.demo" },
  { role: "Financeiro", pin: "2222", email: "financeiro@mrwick.demo" },
  { role: "Auditoria Comercial", pin: "3333", email: "" },
  { role: "Consultora B", pin: "4444", email: "" },
  { role: "Consultora C", pin: "5555", email: "" },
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
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col justify-center py-8 px-4 sm:px-6">
      <div className="max-w-4xl w-full mx-auto">
        {/* Cabecalho da Marca */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-[#1C1917] text-[#FAF7F2] border border-[#A68A5B]/50 mb-3">
            <span className="font-serif font-bold text-[#A68A5B]">W</span>
            <span className="text-xs uppercase tracking-[0.2em]">MR. WICK OS</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            Acesso Operacional da Loja
          </h1>
          <p className="text-sm italic text-[#A68A5B] mt-1">
            O classico resiste ao tempo. Rua Dr. Jose Mariano, 651, Garanhuns/PE
          </p>
        </div>

        {/* Cartao Principal */}
        <div className="bg-white border border-[#D6CFC2] rounded-2xl shadow-sm overflow-hidden">
          {/* Abas */}
          <div className="grid grid-cols-2 border-b border-[#D6CFC2] bg-[#F3ECE1]">
            <button
              type="button"
              onClick={() => {
                setActiveTab("PIN");
                setErrorMsg(null);
              }}
              className={`py-4 px-4 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                activeTab === "PIN"
                  ? "bg-white text-[#1C1917] border-b-2 border-[#A68A5B]"
                  : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              <KeyRound className="w-4 h-4 text-[#A68A5B]" />
              <span>Tablet / Loja (PIN Rapido)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("EMAIL");
                setErrorMsg(null);
              }}
              className={`py-4 px-4 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                activeTab === "EMAIL"
                  ? "bg-white text-[#1C1917] border-b-2 border-[#A68A5B]"
                  : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              <Mail className="w-4 h-4 text-[#A68A5B]" />
              <span>Acesso Remoto (Diretoria / Financeiro)</span>
            </button>
          </div>

          <div className="p-5 sm:p-8">
            {errorMsg ? (
              <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-lg bg-[#FEE2E2] border border-[#991B1B]/30 text-[#991B1B] text-sm">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            ) : null}

            {activeTab === "PIN" ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Grade de Colaboradores */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-[#57534E]">
                      1. Selecione seu Operador
                    </h2>
                    <span className="text-xs text-[#78716C]">
                      {users.length} ativos
                    </span>
                  </div>

                  {loadingUsers ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[1, 2, 3, 4].map((idx) => (
                        <div
                          key={idx}
                          className="h-20 rounded-xl bg-[#F3ECE1] animate-pulse border border-[#D6CFC2]"
                        />
                      ))}
                    </div>
                  ) : users.length === 0 ? (
                    <div className="p-6 rounded-xl border border-[#D6CFC2] bg-[#FAF7F2] text-sm text-[#57534E]">
                      Nenhum colaborador ativo encontrado. Execute o seed do banco para ambiente demo.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                            className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer min-h-[72px] flex items-start justify-between gap-2 ${
                              selected
                                ? "bg-[#1C1917] text-[#FAF7F2] border-[#A68A5B] ring-2 ring-[#A68A5B]/40"
                                : "bg-[#FAF7F2] text-[#1C1917] border-[#D6CFC2] hover:border-[#A68A5B]"
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-sm truncate">{u.name}</p>
                              <p
                                className={`text-xs mt-0.5 truncate ${
                                  selected ? "text-[#A68A5B]" : "text-[#57534E]"
                                }`}
                              >
                                {ROLE_LABELS[u.role] ?? u.role}
                              </p>
                              <p
                                className={`text-[11px] truncate ${
                                  selected ? "text-[#D6CFC2]" : "text-[#78716C]"
                                }`}
                              >
                                {u.departmentName}
                              </p>
                            </div>
                            {selected ? (
                              <CheckCircle2 className="w-5 h-5 text-[#A68A5B] shrink-0" />
                            ) : (
                              <UserCheck className="w-4 h-4 text-[#A8A29E] shrink-0" />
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
                  className="lg:col-span-5 bg-[#FAF7F2] border border-[#D6CFC2] rounded-xl p-5 space-y-4"
                >
                  <div>
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-[#57534E]">
                      2. Digite seu PIN (4 a 6 digitos)
                    </h2>
                    {selectedUser ? (
                      <p className="text-xs text-[#1C1917] mt-1 font-medium">
                        Operador: <span className="text-[#A68A5B]">{selectedUser.name}</span>
                      </p>
                    ) : null}
                  </div>

                  {/* Display de pontos + fallback teclado */}
                  <div className="bg-white border border-[#D6CFC2] rounded-lg px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {[0, 1, 2, 3, 4, 5].map((idx) => (
                        <span
                          key={idx}
                          className={`w-3.5 h-3.5 rounded-full border transition-colors ${
                            idx < pin.length
                              ? "bg-[#1C1917] border-[#1C1917]"
                              : "bg-transparent border-[#D6CFC2]"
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
                        const clean = e.target.value.replace(/\D/g, "").slice(0, 6);
                        setPin(clean);
                        setErrorMsg(null);
                      }}
                      placeholder="PIN"
                      aria-label="PIN numerico"
                      className="w-24 text-right font-mono text-sm bg-transparent outline-none text-[#1C1917]"
                    />
                  </div>

                  {/* Teclado Touch */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
                      <button
                        key={digit}
                        type="button"
                        onClick={() => handleDigit(digit)}
                        className="h-14 rounded-xl bg-white border border-[#D6CFC2] hover:bg-[#F3ECE1] active:scale-[0.98] text-xl font-semibold text-[#1C1917] transition cursor-pointer shadow-xs"
                      >
                        {digit}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleClearPin}
                      className="h-14 rounded-xl bg-[#F3ECE1] border border-[#D6CFC2] hover:bg-[#e7dfd2] text-xs font-semibold text-[#57534E] transition cursor-pointer"
                    >
                      Limpar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDigit("0")}
                      className="h-14 rounded-xl bg-white border border-[#D6CFC2] hover:bg-[#F3ECE1] active:scale-[0.98] text-xl font-semibold text-[#1C1917] transition cursor-pointer shadow-xs"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      onClick={handleBackspace}
                      className="h-14 rounded-xl bg-[#F3ECE1] border border-[#D6CFC2] hover:bg-[#e7dfd2] flex items-center justify-center text-[#57534E] transition cursor-pointer"
                      aria-label="Apagar ultimo digito"
                    >
                      <Delete className="w-5 h-5" />
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !selectedUserId || pin.length < 4}
                    className="w-full h-12 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-[#FAF7F2] font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                  >
                    <Lock className="w-4 h-4 text-[#A68A5B]" />
                    <span>{submitting ? "Validando PIN..." : "Entrar no Sistema"}</span>
                  </button>
                </form>
              </div>
            ) : (
              <form onSubmit={submitEmailLogin} className="max-w-md mx-auto space-y-4 py-2">
                <div className="text-center mb-4">
                  <ShieldCheck className="w-8 h-8 text-[#A68A5B] mx-auto mb-2" />
                  <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                    Acesso Executivo e Financeiro
                  </h2>
                  <p className="text-xs text-[#57534E] mt-1">
                    Utilize seu e-mail corporativo e senha para acesso remoto.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
                    E-mail
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="diretoria@mrwick.demo"
                    required
                    className="w-full h-11 px-3.5 rounded-lg border border-[#D6CFC2] bg-[#FAF7F2] text-sm focus:outline-none focus:border-[#A68A5B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
                    Senha
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Digite sua senha"
                    required
                    className="w-full h-11 px-3.5 rounded-lg border border-[#D6CFC2] bg-[#FAF7F2] text-sm focus:outline-none focus:border-[#A68A5B]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-[#FAF7F2] font-semibold text-sm transition cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Autenticando..." : "Acessar Painel Executivo"}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Dica Discreta apenas em ambiente demo */}
        {isDemoEnv ? (
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => setShowDemoHints((prev) => !prev)}
              className="text-xs text-[#78716C] hover:text-[#1C1917] underline underline-offset-4 cursor-pointer"
            >
              {showDemoHints
                ? "Ocultar credenciais do ambiente demo"
                : "Ambiente Demo: visualizar PINs e acessos de demonstracao"}
            </button>

            {showDemoHints ? (
              <div className="mt-3 max-w-2xl mx-auto bg-[#F3ECE1] border border-[#D6CFC2] rounded-xl p-4 text-left text-xs text-[#44403C]">
                <p className="font-semibold text-[#1C1917] mb-2">
                  Credenciais de demonstracao (dados sanitizados):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {DEMO_HINTS.map((item) => (
                    <div
                      key={item.pin}
                      className="flex items-center justify-between bg-white/70 px-2.5 py-1.5 rounded border border-[#D6CFC2]"
                    >
                      <span>{item.role}</span>
                      <span className="font-mono font-semibold text-[#1C1917]">
                        PIN {item.pin}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[#57534E]">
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
