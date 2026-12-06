/** Tamanho máximo de upload (em bytes) */
export const MAX_UPLOAD_SIZE = 10 * 1024 * 1024; // 10 MB

/** Verifica se o tipo MIME é um modelo 3D compatível */
export function isModel3DType(mimeType: string): mimeType is "model/gltf-binary" | "model/gltf+json" | "model/gltf" {
  return ["model/gltf-binary", "model/gltf+json", "model/gltf"].includes(mimeType);
}

/** Extrai a extensão do arquivo a partir do content-type ou name */
export function guessExtension(mimeType: string | undefined): string {
  if (!mimeType) return ".bin";
  switch (mimeType) {
    case "model/gltf-binary":
    case "model/gltf":
      return ".glb";
    case "model/gltf+json":
    case "model/gltf":
      return ".gltf";
    default:
      return ".bin";
  }
}
