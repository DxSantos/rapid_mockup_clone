"use client";

import Link from "next/link";
import { ArrowRight, Coffee, CupSoda, Download, FolderOpen, Frame, Gift, KeyRound, Layers, LayoutGrid, NotebookPen, Package, Plus, Shirt, Sparkles, TrendingUp } from "lucide-react";
import { useCatalog } from "@/lib/useCatalog";
import { PLANS, useApp } from "@/store/appStore";
import { PLAN_NAMES } from "@/lib/types";
import { ProductArt } from "./ProductArt";

export function Dashboard() {
  const { user, usage, projects, setCategory } = useApp();
  const { mockups, categories } = useCatalog();
  const plan = PLANS.find((p) => p.id === user.plan) ?? PLANS[0];
  const countFor = (category: string) => mockups.filter((mockup) => mockup.category === category).length;

  const stats = [
    { label: "Mockups no catálogo", value: String(mockups.length), icon: Layers, href: "/biblioteca" },
    { label: "Projetos salvos", value: String(projects.length), icon: FolderOpen, href: "/projetos" },
    { label: "Exports este mês", value: `${usage.exportsThisMonth}/${plan.exportsLimit}`, icon: Download, href: "/conta" },
    { label: "Créditos de IA", value: String(usage.credits), icon: Sparkles, href: "/conta" },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-8 lg:px-8">
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-900 to-violet-950 px-6 py-14 text-white lg:px-10">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-fuchsia-600/20 blur-3xl" />
        <div className="relative max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-violet-200">
            <Sparkles className="h-3.5 w-3.5" /> Mockups 2D &amp; 3D
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight lg:text-5xl">Apresente seus produtos como nunca antes.</h1>
          <p className="mt-4 text-base text-slate-300 lg:text-lg">
            Aplique artes, ajuste áreas de impressão e apresente canecas, camisetas e kits em 3D real — direto do navegador.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => (window.location.href = "/editor/novo")} className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-slate-100">
              <Plus className="h-4 w-4" /> Criar Mockup
            </button>
            <Link href="/biblioteca" className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20">
              Explorar catálogo <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{s.label}</p>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <s.icon className="h-4.5 w-4.5 h-[18px] w-[18px]" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">{s.value}</p>
          </div>
        ))}
      </section>

      <section className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Categorias</h2>
          <Link href="/biblioteca" className="text-sm font-bold text-violet-600 hover:text-violet-700">Ver todas</Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {categories.slice(0, 8).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => { setCategory(c.id); window.location.href = "/biblioteca"; }}
              className="group flex flex-col items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-violet-200 hover:shadow-md"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600 transition group-hover:bg-violet-600 group-hover:text-white">
                <CategoryGlyph id={c.id} />
              </span>
              <span>
                <span className="block text-sm font-bold text-slate-900">{c.name}</span>
                <span className="text-xs font-medium text-slate-500">{countFor(c.id)} mockups</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-14">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Projetos recentes</h2>
          <Link href="/projetos" className="text-sm font-bold text-violet-600 hover:text-violet-700">Ver todos</Link>
        </div>
        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
          {projects.slice(0, 2).map((p) => {
            const m = p.mockupId ? mockups.find((x) => x.id === p.mockupId) : undefined;
            const href = m ? `/editor/${m.id}?projeto=${p.id}` : "/projetos";
            const cardClass =
              "block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-violet-100";
            return (
              <Link key={p.id} href={href} data-testid={`recent-${p.id}`} className={cardClass}>
                <div className="aspect-video">{m ? <ProductArt mockup={m} /> : null}</div>
                <div className="flex items-center justify-between p-4">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-slate-900">{p.name}</h3>
                    <p className="text-xs font-medium text-slate-500">Atualizado em {p.updatedAt}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">Em edição</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mt-14 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:p-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Consumo mensal</h2>
          <Link href="/conta" className="text-sm font-bold text-violet-600 hover:text-violet-700">Detalhes</Link>
        </div>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-700">Exportações</span>
              <span className="font-bold text-slate-900">
                {usage.exportsThisMonth} / {plan.exportsLimit}
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500" style={{ width: `${Math.min(100, (usage.exportsThisMonth / Math.max(1, plan.exportsLimit)) * 100)}%` }} />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-700">Projetos</span>
              <span className="font-bold text-slate-900">
                {projects.length} / {plan.projectsLimit}
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500" style={{ width: `${Math.min(100, (projects.length / Math.max(1, plan.projectsLimit)) * 100)}%` }} />
            </div>
          </div>
        </div>
        <div className="mt-6 flex items-center gap-2 text-sm text-slate-500">
          <TrendingUp className="h-4 w-4 text-emerald-500" />
          Seu consumo de {new Date().toLocaleString("pt-BR", { month: "long" })} está dentro do limite do plano {PLAN_NAMES[user.plan]}.
        </div>
      </section>
    </div>
  );
}

function CategoryGlyph({ id }: { id: string }) {
  const icons: Record<string, typeof Coffee> = {
    Coffee,
    Shirt,
    CupSoda,
    Gift,
    NotebookPen,
    Package,
    KeyRound,
    Sparkles,
    Frame,
    LayoutGrid,
  };
  const Icon = icons[id] ?? Coffee;
  return <Icon className="h-5 w-5" strokeWidth={2} />;
}
