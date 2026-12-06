import { ensureDemoUsers, findUserByEmail, setSessionCookie, verifyPassword } from "@/server/auth";
import { asObject, asString, fail, isEmail, ok } from "@/server/http";
import { toPublicUser } from "@/server/store";

/** POST /api/auth/login — valida credenciais e grava o cookie de sessão. */
export async function POST(request: Request) {
  const body = asObject(await request.json().catch(() => ({})));
  const email = asString(body.email, 160);
  const password = typeof body.password === "string" ? body.password : "";

  if (!isEmail(email) || !password) return fail("Informe e-mail e senha.");

  await ensureDemoUsers();

  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return fail("E-mail ou senha incorretos.", 401);
  }

  await setSessionCookie(user.id);
  return ok(toPublicUser(user));
}
