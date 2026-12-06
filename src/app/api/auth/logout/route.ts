import { clearSessionCookie } from "@/server/auth";
import { ok } from "@/server/http";

/** POST /api/auth/logout — encerra a sessão do usuário. */
export async function POST() {
  await clearSessionCookie();
  return ok({ loggedOut: true });
}
