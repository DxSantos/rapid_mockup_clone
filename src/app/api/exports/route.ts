import { getSessionUser } from "@/server/auth";
import { asObject, asString, fail, ok, unauthorized } from "@/server/http";
import { getPlanLimits } from "@/server/plans";
import { mutateDb, newId, readDb } from "@/server/store";
import { ensureCurrentUsageMonth } from "@/server/usage";

const FORMATS = new Set(["png", "mp4", "glb", "link"]);

/** GET /api/exports — histórico e cota de exportações do usuário. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  await ensureCurrentUsageMonth();
  const db = await readDb();
  const limits = await getPlanLimits();
  const limit = limits[user.plan].exports;
  const history = db.exports
    .filter((item) => item.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 50);
  return ok({
    used: user.exportsThisMonth,
    limit,
    remaining: Math.max(0, limit - user.exportsThisMonth),
    history,
  });
}

/** POST /api/exports — registra uma exportação respeitando a cota mensal. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  const body = asObject(await request.json().catch(() => ({})));
  const format = asString(body.format, 10);
  const mockupId = asString(body.mockupId, 80) || undefined;
  if (!FORMATS.has(format)) return fail("Formato de exportação inválido.");

  await ensureCurrentUsageMonth();
  const limits = await getPlanLimits();

  const result = await mutateDb((db) => {
    const record = db.users.find((u) => u.id === user.id);
    if (!record) return null;
    const limit = limits[record.plan].exports;
    if (record.exportsThisMonth >= limit) {
      return { allowed: false as const, used: record.exportsThisMonth, limit };
    }
    record.exportsThisMonth += 1;
    db.exports.push({
      id: newId("exp"),
      userId: record.id,
      mockupId,
      format: format as "png" | "mp4" | "glb" | "link",
      createdAt: new Date().toISOString(),
    });
    return { allowed: true as const, used: record.exportsThisMonth, limit };
  });

  if (!result) return unauthorized();
  return result.allowed
    ? ok(result)
    : fail(`Limite de ${result.limit} exportações do plano atingido.`, 429);
}
