import { getSessionUser } from "@/server/auth";
import { fail, forbidden, notFound, ok, unauthorized } from "@/server/http";
import { mutateDb, readDb } from "@/server/store";

interface Context {
  params: Promise<{ token: string }>;
}

/** GET /api/shares/:token — payload público do link 3D. */
export async function GET(_request: Request, context: Context) {
  const { token } = await context.params;
  const db = await readDb();
  const share = db.shares.find((item) => item.token === token);
  if (!share) return notFound("Link 3D");
  if (share.expiresAt && new Date(share.expiresAt).getTime() <= Date.now()) {
    return fail("Este link 3D expirou.", 410);
  }
  return ok({
    token: share.token,
    mockupId: share.mockupId,
    name: share.name,
    artwork: share.artwork,
    stageBg: share.stageBg,
    createdAt: share.createdAt,
    expiresAt: share.expiresAt ?? null,
  });
}

/** DELETE /api/shares/:token — remove o link (dono ou admin). */
export async function DELETE(_request: Request, context: Context) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const { token } = await context.params;

  const db = await readDb();
  const share = db.shares.find((item) => item.token === token);
  if (!share) return notFound("Link 3D");
  if (share.userId !== user.id && user.role !== "admin") return forbidden();

  await mutateDb((state) => {
    state.shares = state.shares.filter((item) => item.token !== token);
  });
  return ok({ deleted: true });
}
