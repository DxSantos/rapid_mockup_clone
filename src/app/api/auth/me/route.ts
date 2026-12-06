import { getSessionUser, hashPassword, verifyPassword } from "@/server/auth";
import { asObject, asString, fail, ok, unauthorized } from "@/server/http";
import { isPlanId } from "@/server/plans";
import { mutateDb, toPublicUser } from "@/server/store";

/** GET /api/auth/me — usuário da sessão atual (null quando não autenticado). */
export async function GET() {
  const user = await getSessionUser();
  return ok(user);
}

/**
 * PATCH /api/auth/me — atualiza nome, plano e/ou senha do próprio usuário.
 * A troca de senha exige a senha atual válida.
 */
export async function PATCH(request: Request) {
  const current = await getSessionUser();
  if (!current) return unauthorized();

  const body = asObject(await request.json().catch(() => ({})));
  const name = asString(body.name, 80);
  const plan = body.plan;
  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

  if (name && name.length < 2) return fail("Informe um nome válido.");
  if (plan !== undefined && !isPlanId(plan)) return fail("Plano inválido.");
  if (newPassword && newPassword.length < 8) return fail("A nova senha deve ter ao menos 8 caracteres.");

  const result = await mutateDb((db) => {
    const user = db.users.find((u) => u.id === current.id);
    if (!user) return { user: null, wrongPassword: false };
    if (newPassword && !verifyPassword(currentPassword, user.passwordHash)) {
      return { user: null, wrongPassword: true };
    }
    if (name) user.name = name;
    if (isPlanId(plan)) user.plan = plan;
    if (newPassword) user.passwordHash = hashPassword(newPassword);
    return { user: toPublicUser(user), wrongPassword: false };
  });

  if (result.wrongPassword) return fail("Senha atual incorreta.", 403);
  if (!result.user) return unauthorized();
  return ok(result.user);
}
