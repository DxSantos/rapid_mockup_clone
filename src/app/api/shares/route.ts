import { randomBytes } from "node:crypto";
import { getSessionUser } from "@/server/auth";
import { getEffectiveMockupById } from "@/server/catalog";
import { asObject, asString, fail, ok } from "@/server/http";
import { sanitizeArtwork } from "@/server/projects";
import { mutateDb, readDb } from "@/server/store";

const MAX_SHARES_PER_USER = 30;

/** GET /api/shares — links 3D criados pelo usuário autenticado. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return ok([]);
  const db = await readDb();
  const shares = db.shares
    .filter((share) => share.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((share) => ({
      token: share.token,
      mockupId: share.mockupId,
      name: share.name,
      artwork: share.artwork,
      stageBg: share.stageBg,
      createdAt: share.createdAt,
      expiresAt: share.expiresAt ?? null,
    }));
  return ok(shares);
}

/** POST /api/shares — publica um link 3D (autenticado ou anônimo). */
export async function POST(request: Request) {
  const body = asObject(await request.json().catch(() => ({})));
  const mockupId = asString(body.mockupId, 80);
  if (!(await getEffectiveMockupById(mockupId))) return fail("Mockup inválido para compartilhamento.");

  const name = asString(body.name, 120) || "Mockup compartilhado";
  const stageBg = asString(body.stageBg, 30) || "transparent";
  const artwork = sanitizeArtwork(body.artwork);
  const user = await getSessionUser();
  const token = randomBytes(12).toString("hex");
  const createdAt = new Date().toISOString();

  // Validade em dias: 0 ou ausente = link permanente.
  const rawDays = body.validityDays;
  const days = typeof rawDays === "number" && Number.isFinite(rawDays) ? Math.trunc(rawDays) : 0;
  if (![0, 7, 30, 90].includes(days)) return fail("Validade de link inválida.");
  const expiresAt = days > 0 ? new Date(Date.now() + days * 86_400_000).toISOString() : null;

  try {
    await mutateDb((db) => {
      if (user) {
        const owned = db.shares.filter((share) => share.userId === user.id).length;
        if (owned >= MAX_SHARES_PER_USER) {
          throw new Error("Limite de links 3D do plano atingido.");
        }
      }
      db.shares.push({ token, userId: user?.id, mockupId, name, artwork, stageBg, createdAt, expiresAt });
    });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Não foi possível criar o link.", 409);
  }

  return ok({ token, mockupId, name, artwork, stageBg, createdAt, expiresAt }, { status: 201 });
}
