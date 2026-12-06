import { getSessionUser } from "./auth";
import { forbidden, unauthorized } from "./http";
import type { PublicUser } from "./store";

/** Autorização compartilhada pelas rotas do painel administrativo. */
export async function requireAdmin(): Promise<
  { error: Response; user: null } | { error: null; user: PublicUser }
> {
  const user = await getSessionUser();
  if (!user) return { error: unauthorized(), user: null };
  if (user.role !== "admin") return { error: forbidden(), user: null };
  return { error: null, user };
}
