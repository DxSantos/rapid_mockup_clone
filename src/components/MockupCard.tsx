"use client";

import { Heart, Palette } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Mockup } from "@/lib/types";
import { useApp } from "@/store/appStore";
import { ProductArt } from "./ProductArt";

const BADGE_STYLES: Record<string, { label: string; className: string }> = {
  free: { label: "Grátis", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  premium: { label: "Premium", className: "bg-violet-50 text-violet-700 border-violet-200" },
  exclusive: { label: "Exclusivo", className: "bg-slate-900 text-white border-slate-900" },
};

export function MockupCard({ mockup }: { mockup: Mockup }) {
  const router = useRouter();
  const { toggleFavorite, favorites } = useApp();
  const favorite = favorites.includes(mockup.id);
  const badge = BADGE_STYLES[mockup.badge];

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-100">
      <div className="relative aspect-square overflow-hidden rounded-t-2xl">
        <ProductArt mockup={mockup} />
        <span className={`absolute left-3 top-3 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${badge.className}`}>
          {badge.label}
        </span>
        <button
          type="button"
          onClick={() => toggleFavorite(mockup.id)}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-500 shadow backdrop-blur transition hover:text-rose-500"
          aria-label={favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
        >
          <Heart className={`h-4 w-4 ${favorite ? "fill-rose-500 text-rose-500" : ""}`} />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">{mockup.name}</h3>
          <p className="mt-0.5 text-xs font-medium text-slate-500">{mockup.tagline}</p>
        </div>
        <div className="mt-auto flex items-center gap-2 pt-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">{mockup.category}</span>
          <button
            type="button"
            onClick={() => router.push(`/editor/${mockup.id}`)}
            className="ml-auto flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            <Palette className="h-3.5 w-3.5" />
            Personalizar
          </button>
        </div>
      </div>
    </article>
  );
}
