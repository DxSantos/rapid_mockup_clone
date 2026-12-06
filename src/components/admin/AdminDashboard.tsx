"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, FolderOpen, RefreshCw, ShieldCheck, Users } from "lucide-react";
import type { PlanId } from "@/lib/types";
import { AdminCatalog } from "./AdminCatalog";
import { AdminPlans } from "./AdminPlans";

type Role = "user" | "admin";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  plan: PlanId;
  role: Role;
  exportsThisMonth: number;
  credits: number;
  createdAt: string;
  projects: number;
}

interface Stats {
  users: number;
  projects: number;
  exports: number;
  byPlan: Record<PlanId, number>;
  exportsByFormat: Record<"png" | "mp4" | "glb" | "link", number>;
}

const PLAN_LABEL: Record<PlanId, string> = {
  free: "Grátis",
  professional: "Profissional",
  enterprise: "Empresarial",
};

/** Painel administrativo: métricas agregadas e gestão de usuários/planos. */
export function AdminDashboard({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<"overview" | "catalog" | "plans">("overview");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersResponse, statsResponse] = await Promise.all([
        fetch("/api/admin/users", { cache: "no-store" }),
        fetch("/api/admin/stats", { cache: "no-store" }),
      ]);
      const usersPayload = (await usersResponse.json()) as { ok: boolean; data?: AdminUser[]; error?: string };
      const statsPayload = (await statsResponse.json()) as { ok: boolean; data?: Stats; error?: string };
      if (!usersPayload.ok || !usersPayload.data) throw new Error(usersPayload.error ?? "Falha ao carregar usuários.");
      if (!statsPayload.ok || !statsPayload.data) throw new Error(statsPayload.error ?? "Falha ao carregar métricas.");
      setUsers(usersPayload.data);
      setStats(statsPayload.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar o painel.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function updateUser(id: string, patch: { plan?: PlanId; role?: Role }) {
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const payload = (await response.json()) as { ok: boolean; data?: AdminUser; error?: string };
      if (!response.ok || !payload.ok || !payload.data) throw new Error(payload.error ?? "Não foi possível atualizar.");
      setUsers((list) => list.map((item) => (item.id === id ? { ...item, ...payload.data } : item)));
      setNotice("Usuário atualizado com sucesso.");
      void load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao atualizar usuário.");
    }
  }

  const cards = [
    { label: "Usuários", value: stats?.users ?? 0, icon: Users },
    { label: "Projetos", value: stats?.projects ?? 0, icon: FolderOpen },
    { label: "Exportações", value: stats?.exports ?? 0, icon: Download },
    { label: "Admins", value: users.filter((u) => u.role === "admin").length, icon: ShieldCheck },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">Administração</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Painel da plataforma</h1>
          <p className="mt-1 text-sm text-slate-500">Gerencie usuários, planos e acompanhe o uso.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className="flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Atualizar
          </button>
          <Link
            href="/"
            className="flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Link>
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="admin-error">
          {error}
        </p>
      )}
      {notice && (
        <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700" data-testid="admin-notice">
          {notice}
        </p>
      )}

      <div className="mt-6 flex gap-1 border-b border-slate-200" data-testid="admin-tabs">
        <button
          type="button"
          data-testid="admin-tab-overview"
          onClick={() => setTab("overview")}
          className={`-mb-px border-b-2 px-4 py-2 text-sm font-bold transition ${
            tab === "overview" ? "border-violet-600 text-violet-700" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          Visão geral
        </button>
        <button
          type="button"
          data-testid="admin-tab-catalog"
          onClick={() => setTab("catalog")}
          className={`-mb-px border-b-2 px-4 py-2 text-sm font-bold transition ${
            tab === "catalog" ? "border-violet-600 text-violet-700" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          Catálogo
        </button>
        <button
          type="button"
          data-testid="admin-tab-plans"
          onClick={() => setTab("plans")}
          className={`-mb-px border-b-2 px-4 py-2 text-sm font-bold transition ${
            tab === "plans" ? "border-violet-600 text-violet-700" : "border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          Planos e uso
        </button>
      </div>

      {tab === "overview" && (
        <>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <card.icon className="h-5 w-5 text-violet-600" />
            <p className="mt-3 text-2xl font-bold text-slate-900">{card.value}</p>
            <p className="text-xs font-semibold text-slate-500">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Usuários por plano</h2>
          <div className="mt-4 flex flex-col gap-2">
            {(Object.keys(PLAN_LABEL) as PlanId[]).map((plan) => (
              <div key={plan} className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-600">{PLAN_LABEL[plan]}</span>
                <span className="font-bold text-slate-900">{stats?.byPlan[plan] ?? 0}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Exportações por formato</h2>
          <div className="mt-4 flex flex-col gap-2">
            {(Object.keys({ png: 0, mp4: 0, glb: 0, link: 0 }) as Array<"png" | "mp4" | "glb" | "link">).map((format) => (
              <div key={format} className="flex items-center justify-between text-sm">
                <span className="font-medium uppercase text-slate-600">{format}</span>
                <span className="font-bold text-slate-900">{stats?.exportsByFormat[format] ?? 0}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm" data-testid="admin-users-table">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-bold">Usuário</th>
                <th className="px-4 py-3 font-bold">Plano</th>
                <th className="px-4 py-3 font-bold">Papel</th>
                <th className="px-4 py-3 font-bold">Projetos</th>
                <th className="px-4 py-3 font-bold">Exports</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t border-slate-100">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{user.name}</p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Plano de ${user.name}`}
                      value={user.plan}
                      onChange={(event) => void updateUser(user.id, { plan: event.target.value as PlanId })}
                      className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-700"
                    >
                      {(Object.keys(PLAN_LABEL) as PlanId[]).map((plan) => (
                        <option key={plan} value={plan}>
                          {PLAN_LABEL[plan]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Papel de ${user.name}`}
                      value={user.role}
                      disabled={user.id === currentUserId}
                      onChange={(event) => void updateUser(user.id, { role: event.target.value as Role })}
                      className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-700 disabled:opacity-60"
                    >
                      <option value="user">Usuário</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-700">{user.projects}</td>
                  <td className="px-4 py-3 font-semibold text-slate-700">{user.exportsThisMonth}</td>
                </tr>
              ))}
              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    Nenhum usuário cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {tab === "catalog" && <AdminCatalog />}
      {tab === "plans" && <AdminPlans />}
    </div>
  );
}
