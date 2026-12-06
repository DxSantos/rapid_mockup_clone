"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Download, FolderOpen, RefreshCw, Save, Users } from "lucide-react";
import type { PlanId } from "@/lib/types";

interface PlanLimits {
  exports: number;
  projects: number;
}

interface RecentExport {
  id: string;
  format: "png" | "mp4" | "glb" | "link";
  mockupId: string | null;
  mockupName: string;
  userEmail: string;
  userName: string;
  createdAt: string;
}

interface AdminPlansResponse {
  limits: Record<PlanId, PlanLimits>;
  usage: {
    users: number;
    projects: number;
    totalExports: number;
    monthExports: number;
    usersByPlan: Record<PlanId, number>;
    exportsByPlan: Record<PlanId, number>;
  };
  recentExports: RecentExport[];
}

interface DraftPlan {
  exports: string;
  projects: string;
}

const PLAN_IDS: PlanId[] = ["free", "professional", "enterprise"];
const PLAN_LABEL: Record<PlanId, string> = {
  free: "Grátis",
  professional: "Profissional",
  enterprise: "Empresarial",
};
const inputClass =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100";

/** Configuração de limites por plano, consumo e exportações recentes. */
export function AdminPlans() {
  const [data, setData] = useState<AdminPlansResponse | null>(null);
  const [draft, setDraft] = useState<Record<PlanId, DraftPlan> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const apply = useCallback((response: AdminPlansResponse) => {
    setData(response);
    setDraft({
      free: { exports: String(response.limits.free.exports), projects: String(response.limits.free.projects) },
      professional: {
        exports: String(response.limits.professional.exports),
        projects: String(response.limits.professional.projects),
      },
      enterprise: {
        exports: String(response.limits.enterprise.exports),
        projects: String(response.limits.enterprise.projects),
      },
    });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/plans", { cache: "no-store" });
      const payload = (await response.json()) as { ok: boolean; data?: AdminPlansResponse; error?: string };
      if (!response.ok || !payload.ok || !payload.data) throw new Error(payload.error ?? "Falha ao carregar os planos.");
      apply(payload.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar os planos.");
    } finally {
      setLoading(false);
    }
  }, [apply]);

  useEffect(() => {
    void load();
  }, [load]);

  async function savePlans() {
    if (!draft) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      for (const id of PLAN_IDS) {
        const exports = Number(draft[id].exports);
        const projects = Number(draft[id].projects);
        if (!Number.isFinite(exports) || !Number.isFinite(projects) || exports < 1 || projects < 1) {
          throw new Error("Informe limites maiores que zero para todos os planos.");
        }
        const response = await fetch("/api/admin/plans", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, exports: Math.trunc(exports), projects: Math.trunc(projects) }),
        });
        const payload = (await response.json()) as { ok: boolean; error?: string };
        if (!response.ok || !payload.ok) throw new Error(payload.error ?? "Não foi possível salvar os limites.");
      }
      setNotice("Limites dos planos atualizados.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar os limites.");
    } finally {
      setSaving(false);
    }
  }

  const usageCards = [
    { label: "Usuários", value: data?.usage.users ?? 0, icon: Users },
    { label: "Projetos", value: data?.usage.projects ?? 0, icon: FolderOpen },
    { label: "Exportações totais", value: data?.usage.totalExports ?? 0, icon: Download },
    { label: "Exportações no mês", value: data?.usage.monthExports ?? 0, icon: RefreshCw },
  ];

  return (
    <div data-testid="admin-plans" className="mt-6">
      {error && (
        <p data-testid="admin-plans-error" className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}
      {notice && (
        <p data-testid="admin-plans-notice" className="mb-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {notice}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {usageCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <card.icon className="h-5 w-5 text-violet-600" />
            <p className="mt-3 text-2xl font-bold text-slate-900">{card.value}</p>
            <p className="text-xs font-semibold text-slate-500">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Limites por plano</h2>
            <p className="text-xs text-slate-500">
              Aplicados imediatamente nas rotas de projetos e exportações. As cotas de exportação são mensais.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void load()}
              className="flex h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Atualizar
            </button>
            <button
              type="button"
              data-testid="admin-plans-save"
              onClick={() => void savePlans()}
              disabled={saving || !draft}
              className="flex h-10 items-center gap-2 rounded-lg bg-violet-600 px-4 text-sm font-bold text-white hover:bg-violet-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" /> {saving ? "Salvando…" : "Salvar limites"}
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {PLAN_IDS.map((id) => (
            <div key={id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">{PLAN_LABEL[id]}</h3>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-500">
                  {data?.usage.usersByPlan[id] ?? 0} usuários
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {data?.usage.exportsByPlan[id] ?? 0} exportações registradas
              </p>
              {draft && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Exports/mês
                    <input
                      data-testid={`admin-plan-${id}-exports`}
                      type="number"
                      min={1}
                      value={draft[id].exports}
                      onChange={(event) =>
                        setDraft({ ...draft, [id]: { ...draft[id], exports: event.target.value } })
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Projetos
                    <input
                      data-testid={`admin-plan-${id}-projects`}
                      type="number"
                      min={1}
                      value={draft[id].projects}
                      onChange={(event) =>
                        setDraft({ ...draft, [id]: { ...draft[id], projects: event.target.value } })
                      }
                      className={inputClass}
                    />
                  </label>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4">
          <h2 className="text-sm font-bold text-slate-900">Exportações recentes</h2>
          <p className="text-xs text-slate-500">Últimos 20 registros de todos os usuários.</p>
        </div>
        <div className="overflow-x-auto">
          <table data-testid="admin-exports-table" className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-bold">Usuário</th>
                <th className="px-4 py-3 font-bold">Mockup</th>
                <th className="px-4 py-3 font-bold">Formato</th>
                <th className="px-4 py-3 font-bold">Data</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recentExports ?? []).map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{item.userName}</p>
                    <p className="text-xs text-slate-500">{item.userEmail}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{item.mockupName}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-bold uppercase text-violet-700">
                      {item.format}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(item.createdAt).toLocaleString("pt-BR")}
                  </td>
                </tr>
              ))}
              {!loading && (data?.recentExports.length ?? 0) === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                    Nenhuma exportação registrada.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
