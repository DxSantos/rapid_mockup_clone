import { requireAdmin } from "@/server/admin";
import {
  CatalogError,
  deleteCatalogMockup,
  restoreCatalogMockup,
  updateCatalogMockup,
} from "@/server/catalog";
import { asObject, fail, ok } from "@/server/http";
import { isModel3DType } from "@/lib/validators";

/** PATCH /api/admin/mockups/:id — edita (custom ou base) ou restaura um item base. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  const contentType = request.headers.get("content-type") ?? "";
  
  try {
    // Multipart: fields + files
    if (contentType.startsWith("multipart/form-data")) {
      const formData = await request.formData();
      
      // Coletar campos de texto
      const body: Record<string, unknown> = {
        name: formData.get("name") ?? "",
        category: formData.get("category") ?? "",
        tagline: formData.get("tagline") ?? "",
        description: formData.get("description") ?? "",
        badge: (formData.get("badge") as "free" | "premium" | "exclusive") ?? "free",
        preview: formData.get("preview") as string | undefined,
        model3d: formData.get("model3d") as "caneca" | "camiseta" | "garrafa" | "copo" | "caixa" | "agenda" | "chaveiro" | "almofada" | "quadro" | "kit" | null,
        previewFrom: formData.get("previewFrom") ?? "#eef2ff",
        previewTo: formData.get("previewTo") ?? "#ddd6fe",
        previewIcon: formData.get("previewIcon") ?? "Package",
        printArea: {
          widthCm: Number(formData.get("printWidthCm")) ?? 8,
          heightCm: Number(formData.get("printHeightCm")) ?? 9,
          x: Number(formData.get("printAreaX")) ?? 0.1,
          y: Number(formData.get("printAreaY")) ?? 0.1,
          width: Number(formData.get("printAreaWidth")) ?? 0.8,
          height: Number(formData.get("printAreaHeight")) ?? 0.7,
        },
        dimensions: {
          widthCm: Number(formData.get("dimensionsWidthCm")) ?? 8,
          heightCm: Number(formData.get("dimensionsHeightCm")) ?? 9,
          depthCm: Number(formData.get("dimensionsDepthCm")) ?? 0,
        },
        textures: (formData.get("textures") ?? "").toString().split(",").filter((t: string) => t.trim()),
        materials: (formData.get("materials") ?? "").toString().split(",").filter((t: string) => t.trim()),
        lighting: formData.get("lighting") ?? "studio",
        renderSettings: formData.get("renderSettings") ?? "pbr",
      };
      
      // Adicionar modelUrl se enviado e for um data URL de modelo válido
      const modelUrl = formData.get("modelUrl") as string | undefined;
      if (modelUrl && isModel3DType((new URL(modelUrl))?.hostname ?? "")) {
        body.modelUrl = modelUrl;
      }

      return ok(await updateCatalogMockup(id, body));
    }

    // JSON tradicional
    const body = asObject(await request.json().catch(() => ({})));
    if (body.restore === true) {
      return ok(await restoreCatalogMockup(id));
    }
    return ok(await updateCatalogMockup(id, body));
  } catch (err) {
    if (err instanceof CatalogError) return fail(err.message, err.status);
    return fail("Não foi possível atualizar o mockup.", 500);
  }
}

/** DELETE /api/admin/mockups/:id — exclui custom ou oculta item do catálogo base. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  try {
    return ok(await deleteCatalogMockup(id));
  } catch (err) {
    if (err instanceof CatalogError) return fail(err.message, err.status);
    return fail("Não foi possível excluir o mockup.", 500);
  }
}
