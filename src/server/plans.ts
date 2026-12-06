import type { PlanId } from "@/lib/types";
import { mutateDb, readDb } from "./store";

/**
 * Limites por plano aplicados no servidor (fonte da verdade da cota).
 * Os valores abaixo são o padrão; o admin pode sobrescrevê-los em
 * `db.planConfig`, sem reiniciar a aplicação.
 */

export interface PlanLimits {
  exports: number;
  projects: number;
}

export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  free: { exports: 3, projects: 5 },
  professional: { exports: 30, projects: 30 },
  enterprise: { exports: 999, projects: 999 },
};

function normalizeLimit(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(1_000_000, Math.max(1, Math.trunc(value)));
}

export async function getPlanLimits(): Promise<Record<PlanId, PlanLimits>> {
  const db = await readDb();
  const resolve = (plan: PlanId): PlanLimits => ({
    exports: normalizeLimit(db.planConfig[plan]?.exports, PLAN_LIMITS[plan].exports),
    projects: normalizeLimit(db.planConfig[plan]?.projects, PLAN_LIMITS[plan].projects),
  });
  return { free: resolve("free"), professional: resolve("professional"), enterprise: resolve("enterprise") };
}

export async function updatePlanLimits(
  plan: PlanId,
  patch: Partial<PlanLimits>,
): Promise<PlanLimits> {
  return mutateDb((db) => {
    const current = db.planConfig[plan] ?? {
      exports: PLAN_LIMITS[plan].exports,
      projects: PLAN_LIMITS[plan].projects,
    };
    const next: PlanLimits = {
      exports: normalizeLimit(patch.exports, current.exports),
      projects: normalizeLimit(patch.projects, current.projects),
    };
    db.planConfig[plan] = next;
    return next;
  });
}

export function isPlanId(value: unknown): value is PlanId {
  return value === "free" || value === "professional" || value === "enterprise";
}
