"use client";

import { useEffect } from "react";
import { PLANS, useApp } from "@/store/appStore";
import { useScenes } from "@/store/sceneStore";
import { useShare } from "@/store/shareStore";

/**
 * Rehidrata os stores persistidos somente no cliente, após a montagem,
 * evitando divergência de hidratação entre o HTML do servidor (estado
 * inicial) e o primeiro render do cliente (localStorage).
 *
 * Também sincroniza os limites de plano configurados no admin, para que a
 * interface reflita a mesma cota aplicada pelo servidor.
 */
export function StoreHydrator() {
  useEffect(() => {
    void (async () => {
      await Promise.all([
        useApp.persist.rehydrate(),
        useShare.persist.rehydrate(),
        useScenes.persist.rehydrate(),
      ]);
      try {
        const response = await fetch("/api/plans", { cache: "no-store" });
        const payload = (await response.json()) as {
          ok: boolean;
          data?: Record<string, { exports: number; projects: number }>;
        };
        if (!payload.ok || !payload.data) return;

        for (const plan of PLANS) {
          const next = payload.data[plan.id];
          if (!next) continue;
          plan.exportsLimit = next.exports;
          plan.projectsLimit = next.projects;
        }

        const state = useApp.getState();
        const mine = payload.data[state.user.plan];
        if (mine) {
          state.setUsage({ exportsLimit: mine.exports, projectsLimit: mine.projects });
        }
      } catch {
        // Sem rede, mantém os limites padrão já embutidos.
      }
    })();
  }, []);
  return null;
}
