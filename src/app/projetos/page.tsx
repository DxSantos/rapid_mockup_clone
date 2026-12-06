"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Cloud, FolderOpen, Palette, Plus, RefreshCw, Trash2 } from "lucide-react";
import { PLANS, useApp } from "@/store/appStore";
import { useCatalog } from "@/lib/useCatalog";
import {
  deleteCloudProject,
  fetchSession,
  listCloudProjects,
  type CloudProject,
} from "@/lib/apiClient";

export default function MeusProjetosPage() {
  const { projects, user } = useApp();
  const { mockups } = useCatalog();
  const findMockup = (id?: string) => (id ? mockups.find((mockup) => mockup.id === id) : undefined);
  const isPro = user.plan === "professional" || user.plan === "enterprise";
  const [cloudProjects, setCloudProjects] = useState<CloudProject[]>([]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [hasSession, setHasSession] = useState(false);

  const loadCloud = useCallback(async () => {
    setCloudLoading(true);
    setCloudError(null);
    try {
      const session = await fetchSession();
      setHasSession(Boolean(session));
      if (!session) {
        setCloudProjects([]);
        return;
      }
      setCloudProjects(await listCloudProjects());
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : "Não foi possível carregar os projetos na nuvem.");
    } finally {
      setCloudLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCloud();
  }, [loadCloud]);

  const removeCloud = async (id: string) => {
    setCloudError(null);
    try {
      await deleteCloudProject(id);
      setCloudProjects((list) => list.filter((project) => project.id !== id));
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : "Não foi possível excluir o projeto.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-8 lg:px-8">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">Meus Projetos</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Projetos salvos</h1>
        </div>
        <Link href="/editor/novo" className="flex h-12 items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-bold text-white shadow-lg shadow-violet-600/25 hover:bg-violet-700">
          <Plus className="h-4 w-4" /> Novo projeto
        </Link>
      </div>
      {projects.length === 0 ? (
        <div className="mt-16 flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
          <FolderOpen className="h-12 w-12 text-slate-300" />
          <h2 className="mt-4 text-lg font-bold text-slate-900">Nenhum projeto ainda</h2>
          <p className="mt-1 text-sm text-slate-500">Crie seu primeiro mockup personalizado.</p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {projects.map((p) => {
            const mockup = findMockup(p.mockupId);
            return (
              <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-lg font-bold text-slate-900">{p.name}</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {mockup ? `${mockup.name} · ` : ""}Atualizado em {p.updatedAt}
                    </p>
                  </div>
                  {p.artwork && (
                    <span className="shrink-0 rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-bold text-violet-600">
                      Com arte
                    </span>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">Plano {user.plan}</span>
                  {isPro ? <span className="text-xs font-bold text-emerald-600">Ilimitado</span> : <span className="text-xs font-bold text-amber-600">Limite de {PLANS[0].projectsLimit}</span>}
                </div>
                {mockup && (
                  <Link
                    href={`/editor/${mockup.id}?projeto=${p.id}`}
                    data-testid={`continue-${p.id}`}
                    className="mt-4 flex h-11 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 text-sm font-bold text-violet-700 transition hover:bg-violet-100"
                  >
                    <Palette className="h-4 w-4" /> Continuar editando <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}

      {hasSession && (
        <section className="mt-12" data-testid="cloud-projects">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">Sincronizado</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Projetos na nuvem</h2>
            </div>
            <button
              type="button"
              onClick={() => void loadCloud()}
              className="flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-4 w-4 ${cloudLoading ? "animate-spin" : ""}`} /> Atualizar
            </button>
          </div>

          {cloudError && (
            <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{cloudError}</p>
          )}

          {cloudLoading ? (
            <p className="mt-6 text-sm text-slate-500">Carregando projetos...</p>
          ) : cloudProjects.length === 0 ? (
            <div className="mt-6 flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <Cloud className="h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm text-slate-500">
                Nenhum projeto na nuvem ainda. Abra um mockup e clique em Salvar.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              {cloudProjects.map((project) => {
                const mockup = findMockup(project.mockupId);
                return (
                  <div key={project.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-lg font-bold text-slate-900">{project.name}</h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {mockup ? `${mockup.name} · ` : ""}
                          Atualizado em {new Date(project.updatedAt).toLocaleDateString("pt-BR")}
                        </p>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-600">
                        <Cloud className="h-3 w-3" /> Nuvem
                      </span>
                    </div>
                    <div className="mt-4 flex items-center gap-2">
                      {mockup && (
                        <Link
                          href={`/editor/${mockup.id}?projeto=cloud_${project.id}`}
                          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 text-sm font-bold text-violet-700 transition hover:bg-violet-100"
                        >
                          <Palette className="h-4 w-4" /> Continuar editando <ArrowRight className="h-4 w-4" />
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => void removeCloud(project.id)}
                        aria-label={`Excluir ${project.name}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-200 text-red-500 transition hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
