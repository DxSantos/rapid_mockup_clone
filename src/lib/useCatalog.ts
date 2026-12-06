"use client";

import { useEffect, useState } from "react";
import { CATALOG, CATEGORIES } from "./catalog";
import type { Mockup } from "./types";

/** Catálogo resolvido no cliente: base estática + customizações do admin. */

export interface CatalogCategory {
  id: string;
  name: string;
}

export interface CatalogData {
  mockups: Mockup[];
  categories: CatalogCategory[];
}

const FALLBACK: CatalogData = { mockups: CATALOG, categories: CATEGORIES };

let cache: CatalogData | null = null;
let inflight: Promise<CatalogData> | null = null;

function loadCatalog(): Promise<CatalogData> {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = fetch("/api/catalog", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json()) as { ok: boolean; data?: CatalogData };
        if (!payload.ok || !payload.data) throw new Error("Catálogo indisponível.");
        cache = payload.data;
        return payload.data;
      })
      .catch(() => FALLBACK)
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/** Descarta o cache em memória (após mudanças no catálogo pelo admin). */
export function invalidateCatalogCache(): void {
  cache = null;
}

export function useCatalog(): CatalogData & { loading: boolean } {
  const [data, setData] = useState<CatalogData>(cache ?? FALLBACK);
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    let active = true;
    void loadCatalog().then((next) => {
      if (!active) return;
      setData(next);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return { ...data, loading };
}
