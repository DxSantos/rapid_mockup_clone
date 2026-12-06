"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Crown, Download, FolderOpen, KeyRound, Loader2, LogOut, ShieldCheck, Sparkles, User as UserIcon } from "lucide-react";
import { PLANS, useApp } from "@/store/appStore";
import { PLAN_NAMES } from "@/lib/types";
import { fetchSession, updateProfile } from "@/lib/apiClient";

export default function MinhaContaPage() {
  const router = useRouter();
  const { user, usage, projects, setUser } = useApp();
  const plan = PLANS.find((p) => p.id === user.plan) ?? PLANS[0];
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; message: string } | null>(null);

  // Sincroniza o perfil exibido com a sessão real do servidor (quando houver),
  // evitando manter nome/plano do usuário local de demonstração.
  useEffect(() => {
    let active = true;
    void fetchSession().then((session) => {
      if (!active || !session) return;
      setUser({ name: session.name, email: session.email, plan: session.plan, role: session.role });
      setName(session.name);
    });
    return () => {
      active = false;
    };
  }, [setUser]);

  const changePlan = (nextPlan: (typeof PLANS)[number]["id"]) => {
    setUser({ ...user, plan: nextPlan });
    void fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: nextPlan }),
    }).catch(() => undefined);
  };

  const handleProfileSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const updated = await updateProfile({
        name: name.trim(),
        ...(newPassword ? { currentPassword, newPassword } : {}),
      });
      setUser({ name: updated.name, email: updated.email, plan: updated.plan, role: updated.role });
      setCurrentPassword("");
      setNewPassword("");
      setEditing(false);
      setFeedback({ kind: "ok", message: "Perfil atualizado com sucesso." });
    } catch (err) {
      setFeedback({ kind: "error", message: err instanceof Error ? err.message : "Falha ao salvar o perfil." });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    if (typeof window !== "undefined") window.localStorage.removeItem("dl-mockups-store");
    router.push("/entrar");
    router.refresh();
  };

  const stats = [
    { label: "Projetos salvos", value: `${projects.length} / ${plan.projectsLimit}`, icon: FolderOpen },
    { label: "Exports este mês", value: `${usage.exportsThisMonth} / ${plan.exportsLimit}`, icon: Download },
    { label: "Créditos de IA", value: String(usage.credits), icon: Sparkles },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-20 pt-8 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-5">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-2xl font-bold text-white">
            {user.name
              .split(" ")
              .map((n) => n[0])
              .join("")}
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-600">Minha Conta</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{user.name}</h1>
            <p className="mt-1 text-sm text-slate-500">{user.email}</p>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <s.icon className="h-5 w-5 text-violet-600" />
              <p className="mt-2 text-xl font-bold text-slate-900">{s.value}</p>
              <p className="text-xs font-semibold text-slate-500">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border border-slate-200 p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Crown className="h-5 w-5 text-amber-500" /> Plano {PLAN_NAMES[user.plan]}
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {user.plan === "free"
              ? "Biblioteca básica, 3 exportações/mês e 5 projetos."
              : user.plan === "professional"
                ? "Biblioteca ampliada, 30 exportações/mês, exportação 2K, vídeos e links 3D."
                : "Recursos empresariais ilimitados e gestão de usuários."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {PLANS.filter((p) => p.id !== user.plan).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => changePlan(p.id)}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-violet-300 hover:text-violet-700"
              >
                Assinar {p.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/recuperar-senha"
            className="flex h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <KeyRound className="h-4 w-4 text-slate-400" /> Recuperar senha
          </Link>
          <button
            type="button"
            data-testid="edit-profile"
            onClick={() => {
              setEditing((value) => !value);
              setFeedback(null);
            }}
            className="flex h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <UserIcon className="h-4 w-4 text-slate-400" /> Editar perfil
          </button>
          {user.role === "admin" && (
            <a href="/admin" className="flex h-11 items-center gap-2 rounded-xl border border-violet-300 px-4 text-sm font-bold text-violet-700 hover:bg-violet-50">
              <ShieldCheck className="h-4 w-4 text-violet-500" /> Painel administrativo
            </a>
          )}
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex h-11 items-center gap-2 rounded-xl border border-red-200 px-4 text-sm font-bold text-red-600 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" /> Sair da conta
          </button>
        </div>

        {feedback && (
          <p
            data-testid="profile-feedback"
            className={`mt-4 rounded-xl px-3 py-2 text-sm font-medium ${
              feedback.kind === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
            }`}
          >
            {feedback.message}
          </p>
        )}

        {editing && (
          <form
            onSubmit={(event) => void handleProfileSave(event)}
            className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-6"
          >
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <UserIcon className="h-5 w-5 text-violet-600" /> Editar perfil
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Atualize seu nome. Para trocar a senha, informe a senha atual e a nova senha.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
                Nome
                <input
                  data-testid="profile-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  minLength={2}
                  autoComplete="name"
                  className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
                E-mail
                <input
                  value={user.email}
                  readOnly
                  className="h-11 rounded-xl border border-slate-200 bg-slate-100 px-3 text-sm text-slate-500"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
                Senha atual
                <input
                  data-testid="profile-current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  autoComplete="current-password"
                  placeholder="Obrigatória para trocar a senha"
                  className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
                Nova senha
                <input
                  data-testid="profile-new-password"
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  minLength={newPassword ? 8 : undefined}
                  autoComplete="new-password"
                  placeholder="Mínimo de 8 caracteres"
                  className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
                />
              </label>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="submit"
                data-testid="profile-save"
                disabled={saving}
                className="flex h-11 items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-bold text-white hover:bg-violet-700 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Salvar alterações
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setCurrentPassword("");
                  setNewPassword("");
                  setFeedback(null);
                }}
                className="flex h-11 items-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
