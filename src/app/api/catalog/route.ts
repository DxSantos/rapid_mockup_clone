import { getEffectiveCatalog } from "@/server/catalog";
import { ok } from "@/server/http";

export const dynamic = "force-dynamic";

/** GET /api/catalog — catálogo efetivo (base + customizações do admin). */
export async function GET() {
  return ok(await getEffectiveCatalog());
}
