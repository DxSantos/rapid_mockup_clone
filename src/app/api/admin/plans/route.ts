import { requireAdmin } from "@/server/admin";
import { getEffectiveCatalog } from "@/server/catalog";
import { asObject, fail, ok } from "@/server/http";
import { getPlanLimits, isPlanId, updatePlanLimits, type PlanLimits } from "@/server/plans";
import { readDb } from "@/server/store";
import { ensureCurrentUsageMonth } from "@/server/usage";
import type { PlanId } from "@/lib/types";

export const dynamic = "force-dynamic";

/** GET /api/admin/plans — limites, consumo e exportações recentes. */
export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  await ensureCurrentUsageMonth();
  const [db, limits, catalog] = await Promise.all([readDb(), getPlanLimits(), getEffectiveCatalog()]);

  const month = new Date().toISOString().slice(0, 7);
  const usersByPlan: Record<PlanId, number> = { free: 0, professional: 0, enterprise: 0 };
  const exportsByPlan: Record<PlanId, number> = { free: 0, professional: 0, enterprise: 0 };
  const users = new Map(db.users.map((user) => [user.id, user]));

  for (const user of db.users) usersByPlan[user.plan] += 1;
  for (const item of db.exports) {
    const owner = users.get(item.userId);
    if (owner) exportsByPlan[owner.plan] += 1;
  }

  const mockupNames = new Map(catalog.mockups.map((mockup) => [mockup.id, mockup.name]));
  const recentExports = [...db.exports]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20)
    .map((item) => {
      const owner = users.get(item.userId);
      return {
        id: item.id,
        format: item.format,
        mockupId: item.mockupId ?? null,
        mockupName: item.mockupId ? (mockupNames.get(item.mockupId) ?? item.mockupId) : "—",
        userEmail: owner?.email ?? "—",
        userName: owner?.name ?? "Removido",
        createdAt: item.createdAt,
      };
    });

  return ok({
    limits,
    usage: {
      users: db.users.length,
      projects: db.projects.length,
      totalExports: db.exports.length,
      monthExports: db.exports.filter((item) => item.createdAt.startsWith(month)).length,
      usersByPlan,
      exportsByPlan,
    },
    recentExports,
  });
}

/** PATCH /api/admin/plans — sobrescreve limites de um plano. */
export async function PATCH(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const body = asObject(await request.json().catch(() => ({})));
  if (!isPlanId(body.id)) return fail("Plano inválido.");

  const patch: Partial<PlanLimits> = {};
  for (const field of ["exports", "projects"] as const) {
    const value = body[field];
    if (value === undefined) continue;
    if (typeof value !== "number" || !Number.isFinite(value) || value < 1 || value > 1_000_000) {
      return fail("Os limites devem ser números inteiros entre 1 e 1.000.000.");
    }
    patch[field] = Math.trunc(value);
  }
  if (Object.keys(patch).length === 0) return fail("Informe ao menos um limite.");

  const updated = await updatePlanLimits(body.id, patch);
  return ok({ id: body.id, ...updated });
}
