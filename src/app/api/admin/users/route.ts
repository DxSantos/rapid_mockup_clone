import { getSessionUser } from "@/server/auth";
import { asObject, asString, fail, forbidden, ok, unauthorized } from "@/server/http";
import { isPlanId } from "@/server/plans";
import { mutateDb, readDb, toPublicUser } from "@/server/store";

async function adminOrError() {
  const user = await getSessionUser();
  if (!user) return { error: unauthorized() as Response, user: null };
  if (user.role !== "admin") return { error: forbidden() as Response, user: null };
  return { error: null, user };
}

/** GET /api/admin/users — lista de usuários com métricas básicas. */
export async function GET() {
  const { error } = await adminOrError();
  if (error) return error;
  const db = await readDb();
  const users = db.users.map((u) => ({
    ...toPublicUser(u),
    projects: db.projects.filter((p) => p.userId === u.id).length,
  }));
  return ok(users);
}

/** PATCH /api/admin/users — altera plano ou papel de um usuário. */
export async function PATCH(request: Request) {
  const { error, user: admin } = await adminOrError();
  if (error) return error;

  const body = asObject(await request.json().catch(() => ({})));
  const id = asString(body.id, 80);
  const plan = body.plan;
  const role = body.role;

  if (!id) return fail("Informe o usuário.");
  if (plan !== undefined && !isPlanId(plan)) return fail("Plano inválido.");
  if (role !== undefined && role !== "user" && role !== "admin") return fail("Papel inválido.");
  if (id === admin?.id && role === "user") return fail("Você não pode remover seu próprio acesso admin.");

  const updated = await mutateDb((db) => {
    const target = db.users.find((u) => u.id === id);
    if (!target) return null;
    if (isPlanId(plan)) target.plan = plan;
    if (role === "user" || role === "admin") target.role = role;
    return toPublicUser(target);
  });

  return updated ? ok(updated) : fail("Usuário não encontrado.", 404);
}
