import { getSessionUser } from "@/server/auth";
import { asObject, asString, notFound, ok, unauthorized } from "@/server/http";
import { sanitizeArtwork } from "@/server/projects";
import { mutateDb, readDb } from "@/server/store";

interface Context {
  params: Promise<{ id: string }>;
}

/** GET /api/projects/:id — detalhe de um projeto do usuário. */
export async function GET(_request: Request, context: Context) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const { id } = await context.params;
  const db = await readDb();
  const project = db.projects.find((p) => p.id === id && p.userId === user.id) ?? null;
  return project ? ok(project) : notFound("Projeto");
}

/** PATCH /api/projects/:id — atualiza nome, arte, fundo ou favorito. */
export async function PATCH(request: Request, context: Context) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const { id } = await context.params;
  const body = asObject(await request.json().catch(() => ({})));

  const updated = await mutateDb((db) => {
    const project = db.projects.find((p) => p.id === id && p.userId === user.id);
    if (!project) return null;
    const name = asString(body.name, 120);
    if (name) project.name = name;
    if (typeof body.favorite === "boolean") project.favorite = body.favorite;
    if (typeof body.stageBg === "string") project.stageBg = asString(body.stageBg, 30) || undefined;
    if ("artwork" in body) project.artwork = sanitizeArtwork(body.artwork);
    project.updatedAt = new Date().toISOString();
    return project;
  });

  return updated ? ok(updated) : notFound("Projeto");
}

/** DELETE /api/projects/:id — remove um projeto do usuário. */
export async function DELETE(_request: Request, context: Context) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const { id } = await context.params;
  const removed = await mutateDb((db) => {
    const index = db.projects.findIndex((p) => p.id === id && p.userId === user.id);
    if (index === -1) return false;
    db.projects.splice(index, 1);
    return true;
  });
  return removed ? ok({ deleted: true }) : notFound("Projeto");
}
