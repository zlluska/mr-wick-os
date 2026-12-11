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
  Scissors,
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
    <div className="min-h-screen bg-[#F6F4EE] text-[#16211A] flex flex-col justify-between py-6 sm:py-10 px-4 sm:px-6">
      <div className="max-w-5xl w-full mx-auto space-y-8">
        {/* Cabecalho editorial da loja */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b-[1.5px] border-[#16211A]">
          <BrandLockup subtitle="Flagship Garanhuns / PE" />
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EDE8DC] border-[1.5px] border-[#16211A] text-xs font-semibold text-[#16211A]">
            <Scissors className="w-3.5 h-3.5 text-[#083A18]" />
            <span>Bancada de Alfaiataria</span>
          </div>
        </div>

        {/* Titulo com personalidade Playful (Bricolage Grotesque) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-3">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.03em] leading-[1.02] text-[#16211A]">
              Cada ajuste no{" "}
              <span className="inline-block px-3 py-0.5 rounded-2xl bg-[#D9F25C] border-[1.5px] border-[#16211A] text-[#083A18] -rotate-1">
                ponto certo.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-[#516056] max-w-2xl leading-relaxed">
              O classico resiste ao tempo. Escolha seu nome no balcao para abrir ordens de ajuste, conferir a auditoria das 08h00 e imprimir as 3 vias.
            </p>
          </div>
        </div>

        {/* Cartao Principal */}
        <div className="atelier-card-strong overflow-hidden">
          {/* Abas */}
          <div className="p-3 sm:p-4 border-b-[1.5px] border-[#16211A] bg-[#EDE8DC] flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab("PIN");
                setErrorMsg(null);
              }}
              className={`flex-1 min-h-[46px] px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 border-[1.5px] transition-all cursor-pointer ${
                activeTab === "PIN"
                  ? "bg-[#083A18] text-[#F6F4EE] border-[#16211A] shadow-[2px_2px_0px_#16211A]"
                  : "bg-white text-[#516056] border-[#CFC7B5] hover:text-[#16211A] hover:border-[#16211A]"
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
              className={`flex-1 min-h-[46px] px-4 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 border-[1.5px] transition-all cursor-pointer ${
                activeTab === "EMAIL"
                  ? "bg-[#083A18] text-[#F6F4EE] border-[#16211A] shadow-[2px_2px_0px_#16211A]"
                  : "bg-white text-[#516056] border-[#CFC7B5] hover:text-[#16211A] hover:border-[#16211A]"
              }`}
            >
              <Mail className="w-4 h-4" />
              <span>Acesso Remoto (Diretoria / Financeiro)</span>
            </button>
          </div>

          <div className="p-5 sm:p-8 bg-white">
            {errorMsg ? (
              <div className="mb-6 flex items-start gap-2.5 p-4 rounded-2xl bg-[#FEE2E2] border-[1.5px] border-[#991B1B] text-[#991B1B] text-sm font-medium">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            ) : null}

            {activeTab === "PIN" ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                {/* Grade de Colaboradores */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold text-[#16211A]">
                      Quem esta atendendo agora?
                    </h2>
                    <span className="text-xs font-mono font-semibold px-3 py-1 rounded-full bg-[#EDE8DC] border border-[#16211A]/25 text-[#16211A] tabular-nums">
                      {users.length} ativos
                    </span>
                  </div>

                  {loadingUsers ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[1, 2, 3, 4].map((idx) => (
                        <div
                          key={idx}
                          className="h-20 rounded-2xl bg-[#EDE8DC] animate-pulse border border-[#CFC7B5]"
                        />
                      ))}
                    </div>
                  ) : users.length === 0 ? (
                    <div className="p-6 rounded-2xl border border-[#CFC7B5] bg-[#F6F4EE] text-sm text-[#516056]">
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
                            className={`text-left p-4 rounded-2xl border-[1.5px] transition-all duration-150 cursor-pointer min-h-[78px] flex items-start justify-between gap-3 ${
                              selected
                                ? "bg-[#083A18] text-[#F6F4EE] border-[#16211A] shadow-[3px_3px_0px_#16211A] -translate-x-0.5 -translate-y-0.5"
                                : "bg-[#FBF9F5] text-[#16211A] border-[#CFC7B5] hover:border-[#16211A] hover:bg-[#F6F4EE]"
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-display font-bold text-base tracking-[-0.01em] truncate">
                                {u.name}
                              </p>
                              <p
                                className={`text-xs mt-0.5 font-medium truncate ${
                                  selected ? "text-[#D9F25C]" : "text-[#083A18]"
                                }`}
                              >
                                {ROLE_LABELS[u.role] ?? u.role}
                              </p>
                              <p
                                className={`text-[11px] truncate mt-0.5 ${
                                  selected ? "text-[#D7E4DB]" : "text-[#76847B]"
                                }`}
                              >
                                {u.departmentName}
                              </p>
                            </div>
                            {selected ? (
                              <CheckCircle2 className="w-5 h-5 text-[#D9F25C] shrink-0" />
                            ) : (
                              <UserCheck className="w-4 h-4 text-[#76847B] shrink-0" />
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
                  className="lg:col-span-5 atelier-card-soft p-5 sm:p-6 space-y-5"
                >
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#16211A]">
                      Digite seu PIN
                    </h2>
                    {selectedUser ? (
                      <p className="text-xs text-[#516056] mt-1">
                        Operador selecionado:{" "}
                        <strong className="text-[#083A18]">
                          {selectedUser.name}
                        </strong>
                      </p>
                    ) : null}
                  </div>

                  {/* Display de pontos + input */}
                  <div className="bg-white border-[1.5px] border-[#16211A] rounded-2xl px-4 py-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      {[0, 1, 2, 3, 4, 5].map((idx) => (
                        <span
                          key={idx}
                          className={`w-3.5 h-3.5 rounded-full border-[1.5px] transition-all duration-150 ${
                            idx < pin.length
                              ? "bg-[#083A18] border-[#083A18] scale-110"
                              : "bg-transparent border-[#CFC7B5]"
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
                      placeholder="4 a 6 dig."
                      aria-label="PIN numerico"
                      className="w-24 text-right font-mono text-sm bg-transparent outline-none text-[#16211A] placeholder:text-[#76847B]"
                    />
                  </div>

                  {/* Teclado Touch */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(
                      (digit) => (
                        <button
                          key={digit}
                          type="button"
                          onClick={() => handleDigit(digit)}
                          className="h-14 rounded-2xl bg-white border-[1.5px] border-[#16211A] shadow-[2px_2px_0px_#CFC7B5] hover:bg-[#D9F25C]/40 active:translate-x-[1px] active:translate-y-[1px] text-xl font-display font-bold tabular-nums text-[#16211A] transition-all cursor-pointer"
                        >
                          {digit}
                        </button>
                      ),
                    )}
                    <button
                      type="button"
                      onClick={handleClearPin}
                      className="h-14 rounded-2xl bg-[#F6F4EE] border-[1.5px] border-[#CFC7B5] hover:border-[#16211A] text-xs font-semibold text-[#516056] transition-all cursor-pointer"
                    >
                      Limpar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDigit("0")}
                      className="h-14 rounded-2xl bg-white border-[1.5px] border-[#16211A] shadow-[2px_2px_0px_#CFC7B5] hover:bg-[#D9F25C]/40 active:translate-x-[1px] active:translate-y-[1px] text-xl font-display font-bold tabular-nums text-[#16211A] transition-all cursor-pointer"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      onClick={handleBackspace}
                      className="h-14 rounded-2xl bg-[#F6F4EE] border-[1.5px] border-[#CFC7B5] hover:border-[#16211A] flex items-center justify-center text-[#516056] transition-all cursor-pointer"
                      aria-label="Apagar ultimo digito"
                    >
                      <Delete className="w-5 h-5" />
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !selectedUserId || pin.length < 4}
                    className="btn-forest w-full h-13 text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Lock className="w-4 h-4 text-[#D9F25C]" />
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
                  <div className="w-12 h-12 rounded-2xl bg-[#083A18] border-[1.5px] border-[#16211A] flex items-center justify-center mx-auto shadow-[2px_2px_0px_#16211A]">
                    <ShieldCheck className="w-6 h-6 text-[#D9F25C]" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#16211A]">
                    Acesso Executivo e Financeiro
                  </h2>
                  <p className="text-xs text-[#516056]">
                    Utilize seu e-mail corporativo e senha para acesso remoto.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#516056] mb-1.5">
                    E-mail Corporativo
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="diretoria@mrwick.demo"
                    required
                    className="atelier-input w-full h-12 px-4 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#516056] mb-1.5">
                    Senha
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Digite sua senha"
                    required
                    className="atelier-input w-full h-12 px-4 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-forest w-full h-13 text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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
              className="text-xs font-medium text-[#516056] hover:text-[#083A18] underline underline-offset-4 cursor-pointer transition-colors"
            >
              {showDemoHints
                ? "Ocultar credenciais do ambiente demo"
                : "Ambiente Demo: visualizar PINs e acessos de demonstracao"}
            </button>

            {showDemoHints ? (
              <div className="mt-4 max-w-2xl mx-auto atelier-card p-5 text-left text-xs text-[#516056]">
                <p className="font-bold text-[#16211A] mb-3">
                  Credenciais de demonstracao (dados sanitizados):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DEMO_HINTS.map((item) => (
                    <div
                      key={item.pin}
                      className="flex items-center justify-between bg-[#F6F4EE] px-3 py-2 rounded-xl border border-[#CFC7B5]"
                    >
                      <span>{item.role}</span>
                      <span className="font-mono font-bold text-[#083A18]">
                        PIN {item.pin}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11px] text-[#76847B]">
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
