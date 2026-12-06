import { requireAdmin } from "@/server/admin";
import { getAdminCatalog } from "@/server/catalog";
import { ok } from "@/server/http";

export const dynamic = "force-dynamic";

/** GET /api/admin/catalog — catálogo efetivo com metadados de origem. */
export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  return ok(await getAdminCatalog());
}
