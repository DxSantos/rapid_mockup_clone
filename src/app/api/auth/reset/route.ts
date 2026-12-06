import { resetPasswordWithToken } from "@/server/auth";
import { asObject, asString, fail, ok } from "@/server/http";

/** POST /api/auth/reset — conclui a recuperação com token válido e uso único. */
export async function POST(request: Request) {
  const body = asObject(await request.json().catch(() => ({})));
  const token = asString(body.token, 200);
  const password = typeof body.password === "string" ? body.password : "";

  if (!token) return fail("Token de recuperação ausente.");
  if (password.length < 8) return fail("A nova senha deve ter ao menos 8 caracteres.");

  const changed = await resetPasswordWithToken(token, password);
  if (!changed) return fail("Link de recuperação inválido ou expirado. Solicite um novo.", 410);

  return ok({ reset: true });
}
