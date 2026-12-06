"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Lock, Mail } from "lucide-react";
import { requestPasswordReset, resetPassword, type PasswordResetRequest } from "@/lib/apiClient";
import { Logo } from "../Logo";

const inputClass =
  "h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100";

/**
 * Recuperação de senha em duas etapas: pedir o link por e-mail e definir
 * uma nova senha a partir do token recebido.
 */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [result, setResult] = useState<PasswordResetRequest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      setResult(await requestPasswordReset(email));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível iniciar a recuperação.");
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
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">Recuperar senha</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Esqueceu sua senha?</h1>
        <p className="mt-2 text-sm text-slate-500">
          Informe o e-mail da sua conta e enviaremos as instruções para criar uma nova senha.
        </p>

        {result ? (
          <div className="mt-6 flex flex-col gap-4">
            <p
              data-testid="forgot-message"
              className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {result.message}
            </p>
            {result.resetToken && (
              <div className="rounded-2xl border border-dashed border-violet-300 bg-violet-50 px-4 py-3 text-xs text-violet-700">
                <p className="font-bold">Modo de demonstração</p>
                <p className="mt-1">O envio de e-mail ainda não está integrado. Use o link abaixo para redefinir.</p>
                <Link
                  data-testid="forgot-reset-link"
                  href={`/redefinir-senha?token=${encodeURIComponent(result.resetToken)}`}
                  className="mt-2 inline-flex font-bold text-violet-700 underline"
                >
                  Abrir link de redefinição
                </Link>
              </div>
            )}
            <Link href="/entrar" className="text-center text-sm font-bold text-violet-600 hover:text-violet-700">
              Voltar para o login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
              E-mail
              <span className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  data-testid="forgot-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoComplete="email"
                  placeholder="voce@empresa.com"
                  className={inputClass}
                />
              </span>
            </label>

            {error && (
              <p
                data-testid="forgot-error"
                className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </p>
            )}

            <button
              type="submit"
              data-testid="forgot-submit"
              disabled={loading}
              className="mt-2 flex h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-700 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              Enviar instruções
            </button>

            <Link href="/entrar" className="mt-1 text-center text-sm font-bold text-violet-600 hover:text-violet-700">
              Voltar para o login
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("As senhas não conferem.");
      return;
    }
    setLoading(true);
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível redefinir a senha.");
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
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">Nova senha</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          {token ? "Crie uma nova senha" : "Link de recuperação inválido"}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {token
            ? "Escolha uma senha com pelo menos 8 caracteres. O link só pode ser usado uma vez."
            : "Este link está incompleto ou expirou. Solicite uma nova recuperação de senha."}
        </p>

        {!token && (
          <Link
            href="/recuperar-senha"
            className="mt-6 flex h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-700"
          >
            Solicitar novo link
          </Link>
        )}

        {token && done && (
          <div className="mt-6 flex flex-col gap-4">
            <p
              data-testid="reset-message"
              className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> Senha alterada com sucesso. Entre com a nova senha.
            </p>
            <Link
              href="/entrar"
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-700"
            >
              <ArrowRight className="h-4 w-4" /> Ir para o login
            </Link>
          </div>
        )}

        {token && !done && (
          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
              Nova senha
              <span className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  data-testid="reset-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className={inputClass}
                />
              </span>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
              Confirmar nova senha
              <span className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  data-testid="reset-confirm"
                  type="password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className={inputClass}
                />
              </span>
            </label>

            {error && (
              <p
                data-testid="reset-error"
                className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </p>
            )}

            <button
              type="submit"
              data-testid="reset-submit"
              disabled={loading}
              className="mt-2 flex h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-700 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              Redefinir senha
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
