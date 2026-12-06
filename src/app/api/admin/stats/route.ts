import { requireAdmin } from "@/server/admin";
import { ok } from "@/server/http";
import { getPlanLimits } from "@/server/plans";
import { readDb } from "@/server/store";
import { ensureCurrentUsageMonth } from "@/server/usage";

/** GET /api/admin/stats — métricas agregadas da plataforma. */
export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  await ensureCurrentUsageMonth();
  const db = await readDb();
  const byPlan = { free: 0, professional: 0, enterprise: 0 };
  for (const item of db.users) byPlan[item.plan] += 1;

  const exportsByFormat = { png: 0, mp4: 0, glb: 0, link: 0 };
  for (const item of db.exports) exportsByFormat[item.format] += 1;

  return ok({
    users: db.users.length,
    projects: db.projects.length,
    exports: db.exports.length,
    byPlan,
    exportsByFormat,
    planLimits: await getPlanLimits(),
  });
}
