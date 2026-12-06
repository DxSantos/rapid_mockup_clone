"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Loader2, Lock, Mail, User as UserIcon } from "lucide-react";
import { useApp } from "@/store/appStore";
import { Logo } from "../Logo";

interface Props {
  mode: "login" | "register";
  next?: string;
}

interface ApiUser {
  name: string;
  email: string;
  plan: "free" | "professional" | "enterprise";
  role: "user" | "admin";
}

/**
 * Formulário de autenticação compartilhado entre login e cadastro.
 * Em caso de sucesso, sincroniza o usuário no store local e redireciona.
 */
export function AuthForm({ mode, next }: Props) {
  const router = useRouter();
  const setUser = useApp((state) => state.setUser);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isRegister = mode === "register";
  const target = next && next.startsWith("/") ? next : "/";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch(isRegister ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isRegister ? { name, email, password } : { email, password }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { ok: boolean; data?: ApiUser; error?: string }
        | null;
      if (!response.ok || !payload?.ok || !payload.data) {
        throw new Error(payload?.error ?? "Não foi possível concluir. Tente novamente.");
      }
      setUser({ name: payload.data.name, email: payload.data.email, plan: payload.data.plan, role: payload.data.role });
      router.push(target);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-10">
      <Link href="/" className="mx-auto">
        <Logo />
      </Link>
      <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
          {isRegister ? "Criar conta" : "Bem-vindo de volta"}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          {isRegister ? "Comece a criar agora" : "Entre na sua conta"}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {isRegister
            ? "Crie sua conta para salvar projetos e exportar em alta resolução."
            : "Acesse seus projetos, mockups e exportações."}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
          {isRegister && (
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
              Nome completo
              <span className="relative">
                <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  data-testid="auth-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  minLength={2}
                  autoComplete="name"
                  placeholder="Seu nome"
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </span>
            </label>
          )}
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
            E-mail
            <span className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                data-testid="auth-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoComplete="email"
                placeholder="voce@empresa.com"
                className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </span>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
            Senha
            <span className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                data-testid="auth-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={isRegister ? 8 : 1}
                autoComplete={isRegister ? "new-password" : "current-password"}
                placeholder="••••••••"
                className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />
            </span>
          </label>

          {error && (
            <p
              data-testid="auth-error"
              className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
            </p>
          )}

          <button
            type="submit"
            data-testid="auth-submit"
            disabled={loading}
            className="mt-2 flex h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-700 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            {isRegister ? "Criar conta" : "Entrar"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          {isRegister ? "Já tem uma conta?" : "Ainda não tem conta?"}{" "}
          <Link
            href={isRegister ? "/entrar" : "/criar-conta"}
            className="font-bold text-violet-600 hover:text-violet-700"
          >
            {isRegister ? "Entrar" : "Criar conta"}
          </Link>
        </p>
      </div>

      <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs text-slate-500">
        <p className="font-bold text-slate-600">Contas de demonstração</p>
        <p className="mt-1">Admin: admin@dlmockups.com · admin123</p>
        <p>Cliente: ana@studio.com · demo1234</p>
      </div>
    </div>
  );
}
