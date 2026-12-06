import { getSessionUser } from "@/server/auth";
import { asObject, asString, fail, ok, unauthorized } from "@/server/http";
import { getPlanLimits } from "@/server/plans";
import { sanitizeArtwork } from "@/server/projects";
import { mutateDb, newId } from "@/server/store";

/** GET /api/projects — projetos do usuário autenticado. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const result = await mutateDb((db) => {
    return db.projects
      .filter((p) => p.userId === user.id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  });
  return ok(result);
}

/** POST /api/projects — cria um projeto respeitando o limite do plano. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  const body = asObject(await request.json().catch(() => ({})));
  const name = asString(body.name, 120) || "Projeto sem título";
  const mockupId = asString(body.mockupId, 80) || undefined;
  const stageBg = asString(body.stageBg, 30) || undefined;
  const artwork = sanitizeArtwork(body.artwork);

  const limits = await getPlanLimits();

  try {
    const project = await mutateDb((db) => {
      const used = db.projects.filter((p) => p.userId === user.id).length;
      if (used >= limits[user.plan].projects) {
        throw new Error("Limite de projetos do plano atingido.");
      }
      const created = {
        id: newId("prj"),
        userId: user.id,
        name,
        mockupId,
        artwork,
        stageBg,
        favorite: false,
        updatedAt: new Date().toISOString(),
      };
      db.projects.push(created);
      return created;
    });
    return ok(project, { status: 201 });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Não foi possível salvar o projeto.", 409);
  }
}
