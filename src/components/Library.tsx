"use client";

import { useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import { CATEGORY_NAMES } from "@/lib/types";
import { useCatalog } from "@/lib/useCatalog";
import { useApp } from "@/store/appStore";
import { MockupCard } from "./MockupCard";

const PAGE_SIZE = 12;

export function Library() {
  const searchParams = useSearchParams();
  const { mockups, categories } = useCatalog();
  const { category, setCategory, query, setQuery, favoritesOnly, setFavoritesOnly, sort, setSort, page, setPage, favorites } = useApp();

  const urlCategory = searchParams.get("categoria");
  const urlFavorites = searchParams.get("favoritos");

  useEffect(() => {
    setCategory(urlCategory ?? "all");
    setFavoritesOnly(urlFavorites === "1");
  }, [urlCategory, urlFavorites, setCategory, setFavoritesOnly]);

  const filtered = useMemo(() => {
    let list = mockups.filter((m) => {
      if (category && category !== "all" && m.category !== category) return false;
      if (favoritesOnly && !favorites.includes(m.id)) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const haystack = `${m.name} ${m.tagline} ${m.description} ${m.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    list = [...list].sort((a, b) => {
      if (sort === "az") return a.name.localeCompare(b.name);
      if (sort === "popular") return b.uses - a.uses;
      return b.createdAt.localeCompare(a.createdAt);
    });
    return list;
  }, [category, favoritesOnly, query, sort, favorites, mockups]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const heading = favoritesOnly
    ? "Favoritos"
    : category === "all"
      ? "Todos os Mockups"
      : categories.find((item) => item.id === category)?.name ??
        CATEGORY_NAMES[category] ??
        category.replace(/-/g, " ");

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-8 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">Biblioteca</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{heading}</h1>
          <p className="mt-1 text-sm text-slate-500">{filtered.length} mockups encontrados</p>
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as "recent" | "popular" | "az")}
          className="h-11 shrink-0 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 outline-none"
        >
          <option value="recent">Mais recentes</option>
          <option value="popular">Mais utilizados</option>
          <option value="az">Nome A-Z</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-16 flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
          <SearchX className="h-12 w-12 text-slate-300" />
          <h2 className="mt-4 text-lg font-bold text-slate-900">Nenhum mockup encontrado</h2>
          <p className="mt-1 text-sm text-slate-500">Tente buscar por outro termo ou limpar os filtros.</p>
          <button
            type="button"
            onClick={() => { setQuery(""); setFavoritesOnly(false); setCategory("all"); }}
            className="mt-5 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white"
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {visible.map((mockup) => (
              <MockupCard key={mockup.id} mockup={mockup} />
            ))}
          </div>
          <div className="mt-10 flex items-center justify-center gap-4">
            <button type="button" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 disabled:opacity-40">
              Anterior
            </button>
            <span className="text-sm font-semibold text-slate-600">
              Página {safePage} de {pageCount}
            </span>
            <button type="button" disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 disabled:opacity-40">
              Próxima
            </button>
          </div>
        </>
      )}
    </div>
  );
}
