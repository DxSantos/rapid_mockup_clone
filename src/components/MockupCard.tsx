"use client";

import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Mockup } from "@/lib/types";
import { productImage } from "@/lib/productImage";
import { useApp } from "@/store/appStore";
import { ProductArt } from "./ProductArt";

const BADGE_STYLES: Record<string, { label: string; className: string }> = {
  free: { label: "Grátis", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  premium: { label: "Premium", className: "bg-violet-50 text-violet-700 border-violet-200" },
  exclusive: { label: "Exclusivo", className: "bg-amber-50 text-amber-700 border-amber-200" },
};

export function MockupCard({ mockup }: { mockup: Mockup }) {
  const router = useRouter();
  const { toggleFavorite, favorites } = useApp();
  const favorite = favorites.includes(mockup.id);
  const badge = BADGE_STYLES[mockup.badge] ?? BADGE_STYLES.free;
  const photo = productImage(mockup);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/70">
      <button
        type="button"
        onClick={() => router.push(`/editor/${mockup.id}`)}
        aria-label={`Personalizar ${mockup.name}`}
        className="block w-full text-left"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- imagem local otimizada do catálogo
            <img
              src={photo}
              alt={mockup.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <ProductArt mockup={mockup} showIcon={false} />
          )}
        </div>
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <h3 className="truncate text-[15px] font-bold text-slate-900">{mockup.name}</h3>
          <span
            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
          >
            {badge.label}
          </span>
        </div>
      </button>

      <button
        type="button"
        onClick={() => toggleFavorite(mockup.id)}
        aria-label={favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-500 opacity-100 shadow backdrop-blur transition hover:text-rose-500 focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
      >
        <Heart className={`h-4 w-4 ${favorite ? "fill-rose-500 text-rose-500" : ""}`} />
      </button>
    </article>
  );
}
