"use client";

import { useRouter } from "next/navigation";
import { Bell, Plus, Search, User as UserIcon } from "lucide-react";
import { PLANS, useApp } from "@/store/appStore";

export function TopBar() {
  const router = useRouter();
  const { query, setQuery, usage, user, setSidebarOpen, setCategory, setFavoritesOnly } = useApp();

  const handleSearch = (value: string) => {
    setQuery(value);
    if (value.trim().length > 1) {
      setCategory("all");
      setFavoritesOnly(false);
      router.push("/biblioteca");
    }
  };

  const handleCreate = () => router.push("/editor/novo");

  const plan = PLANS.find((p) => p.id === user.plan) ?? PLANS[0];

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur-md lg:gap-4 lg:px-8">
      <button
        type="button"
        onClick={() => setSidebarOpen(true)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 lg:hidden"
        aria-label="Abrir menu"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
      </button>
      <div className="relative min-w-0 flex-1 sm:max-w-md lg:max-w-xl">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" strokeWidth={2} />
        <input
          type="text"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Pesquisar mockups..."
          className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-100"
        />
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2 lg:gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 xl:flex">
          <span className="whitespace-nowrap text-xs font-semibold text-slate-500">Exportações</span>
          <span className="whitespace-nowrap text-sm font-bold text-slate-900">
            {usage.exportsThisMonth}/{plan.exportsLimit}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCreate}
          aria-label="Criar Mockup"
          className="flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-violet-600 px-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:bg-violet-700 sm:px-4"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          <span className="hidden sm:inline">Criar Mockup</span>
        </button>
        <button type="button" className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600" aria-label="Notificações">
          <Bell className="h-5 w-5" />
          <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-rose-500" />
        </button>
        <button type="button" className="flex h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 px-2 text-slate-700 transition hover:bg-slate-50">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
            {user.name
              .split(" ")
              .map((n) => n[0])
              .join("")}
          </span>
          <span className="hidden whitespace-nowrap text-sm font-semibold lg:block">{user.name}</span>
          <UserIcon className="h-4 w-4 text-slate-400" />
        </button>
      </div>
    </header>
  );
}
