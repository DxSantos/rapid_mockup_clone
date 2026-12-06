import { requireAdmin } from "@/server/admin";
import { CatalogError, createCatalogCategory } from "@/server/catalog";
import { fail, ok } from "@/server/http";

/** POST /api/admin/categories — cria uma categoria de catálogo. */
export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const category = await createCatalogCategory(await request.json().catch(() => ({})));
    return ok(category, { status: 201 });
  } catch (err) {
    if (err instanceof CatalogError) return fail(err.message, err.status);
    return fail("Não foi possível criar a categoria.", 500);
  }
}
