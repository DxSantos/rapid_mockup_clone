import { requireAdmin } from "@/server/admin";
import { CatalogError, deleteCatalogCategory, updateCatalogCategory } from "@/server/catalog";
import { fail, ok } from "@/server/http";

interface Props {
  params: Promise<{ id: string }>;
}

/** PATCH /api/admin/categories/:id — renomeia uma categoria customizada. */
export async function PATCH(request: Request, { params }: Props) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  try {
    return ok(await updateCatalogCategory(id, await request.json().catch(() => ({}))));
  } catch (err) {
    if (err instanceof CatalogError) return fail(err.message, err.status);
    return fail("Não foi possível atualizar a categoria.", 500);
  }
}

/** DELETE /api/admin/categories/:id — remove uma categoria customizada sem mockups. */
export async function DELETE(_request: Request, { params }: Props) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  try {
    return ok(await deleteCatalogCategory(id));
  } catch (err) {
    if (err instanceof CatalogError) return fail(err.message, err.status);
    return fail("Não foi possível remover a categoria.", 500);
  }
}
