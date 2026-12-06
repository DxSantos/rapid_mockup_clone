import { createUser, setSessionCookie } from "@/server/auth";
import { asObject, asString, fail, isEmail, ok } from "@/server/http";

/** POST /api/auth/register — cria uma conta e inicia a sessão. */
export async function POST(request: Request) {
  const body = asObject(await request.json().catch(() => ({})));
  const name = asString(body.name, 80);
  const email = asString(body.email, 160);
  const password = typeof body.password === "string" ? body.password : "";

  if (name.length < 2) return fail("Informe seu nome completo.");
  if (!isEmail(email)) return fail("Informe um e-mail válido.");
  if (password.length < 8) return fail("A senha deve ter ao menos 8 caracteres.");

  try {
    const user = await createUser({ name, email, password });
    await setSessionCookie(user.id);
    return ok(user, { status: 201 });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Não foi possível criar a conta.", 409);
  }
}
