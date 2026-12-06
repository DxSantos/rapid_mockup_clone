import { getPlanLimits } from "@/server/plans";
import { ok } from "@/server/http";

export const dynamic = "force-dynamic";

/** GET /api/plans — limites vigentes por plano (usados também pelo cliente). */
export async function GET() {
  return ok(await getPlanLimits());
}
