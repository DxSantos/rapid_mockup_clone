import { requireAdmin } from "@/server/admin";
import { CatalogError, createCatalogMockup } from "@/server/catalog";
import { fail, ok } from "@/server/http";
import { MAX_UPLOAD_SIZE, isModel3DType } from "@/lib/validators";

/** POST /api/admin/mockups — cadastra um mockup customizado no catálogo.
 *  Aceita corpo JSON tradicional ou multipart/form-data com preview e modelUrl.
 */
export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let body: Record<string, unknown>;

    // Multipart: fields + files
    if (contentType.startsWith("multipart/form-data")) {
      const formData = await request.formData();
      const filePreview = formData.get("preview") as File | null;
      const fileModel = formData.get("modelUrl") as File | null;

      // Validar tamanho e tipo do modelo
      if (fileModel && fileModel.size > MAX_UPLOAD_SIZE) {
        return fail(`Arquivo de modelo excede o limite de ${MAX_UPLOAD_SIZE / 1_000_000}MB.`);
      }
      if (fileModel && !isModel3DType(fileModel.type ?? "")) {
        return fail("Tipo de modelo inválido. Use glb ou gltf.");
      }

      // Converter preview para data URL
      let previewDataUrl: string | undefined;
      if (filePreview) {
        const bytes = await filePreview.arrayBuffer();
        const base64 = Buffer.from(bytes).toString("base64");
        previewDataUrl = `data:${filePreview.type ?? "image/png"};base64,${base64}`;
      }

      // Converter modelUrl para data URL
      let modelDataUrl: string | undefined;
      if (fileModel) {
        const bytes = await fileModel.arrayBuffer();
        const base64 = Buffer.from(bytes).toString("base64");
        modelDataUrl = `data:${fileModel.type ?? "model/gltf-binary"};base64,${base64}`;
      }

      // Montar corpo a partir dos fields do formulário
      body = {
        name: formData.get("name") ?? "",
        category: formData.get("category") ?? "",
        preview: previewDataUrl,
        model3d: formData.get("model3d") as "caneca" | "camiseta" | "garrafa" | "copo" | "caixa" | "agenda" | "chaveiro" | "almofada" | "quadro" | "kit" | null,
        tagline: formData.get("tagline") ?? "",
        description: formData.get("description") ?? "",
        badge: (formData.get("badge") as "free" | "premium" | "exclusive") ?? "free",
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
        modelUrl: fileModel ? modelDataUrl : undefined,
      };
    } else {
      // JSON tradicional
      body = await request.json().catch(() => ({}));
    }

    const mockup = await createCatalogMockup(body);
    return ok(mockup, { status: 201 });
  } catch (err) {
    if (err instanceof CatalogError) return fail(err.message, err.status);
    return fail("Não foi possível cadastrar o mockup.", 500);
  }
}
