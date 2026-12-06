import { createPasswordReset } from "@/server/auth";
import { asObject, asString, fail, isEmail, ok } from "@/server/http";

/**
 * POST /api/auth/forgot — inicia a recuperação de senha.
 *
 * A resposta é sempre genérica para não revelar quais e-mails existem.
 * Como ainda não há envio de e-mail integrado, o token é devolvido em
 * ambientes de desenvolvimento/teste (AUTH_EXPOSE_RESET=1) para permitir
 * testar o fluxo completo. Em produção, conecte aqui o provedor de e-mail.
 */
export async function POST(request: Request) {
  const body = asObject(await request.json().catch(() => ({})));
  const email = asString(body.email, 160);

  if (!isEmail(email)) return fail("Informe um e-mail válido.");

  const reset = await createPasswordReset(email);
  const expose = process.env.NODE_ENV !== "production" || process.env.AUTH_EXPOSE_RESET === "1";

  return ok({
    message: "Se o e-mail estiver cadastrado, enviaremos as instruções de recuperação.",
    resetToken: expose ? (reset?.token ?? null) : null,
    expiresAt: expose ? (reset?.expiresAt ?? null) : null,
  });
}
