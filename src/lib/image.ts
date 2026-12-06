/** Formatos aceitos no upload de arte. */
export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

/** Tamanho máximo do arquivo original (10 MB). */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/** Lado máximo da imagem reduzida (evita estourar o localStorage). */
const MAX_DIMENSION = 1400;

export class ImageValidationError extends Error {}

/**
 * Valida o arquivo enviado e o converte em data URL redimensionada
 * para no máximo 1400px no maior lado (mantém transparência).
 * Também retorna as dimensões finais para cálculo de ajuste à área.
 */
export async function readArtworkImage(
  file: File,
): Promise<{ src: string; fileName: string; width: number; height: number }> {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    throw new ImageValidationError("Formato inválido. Use PNG, JPG ou WEBP.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new ImageValidationError("Imagem muito grande. O limite é 10 MB.");
  }

  const original = await fileToDataUrl(file);
  const image = await loadImage(original);

  const ratio = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
  if (ratio >= 1) {
    return {
      src: original,
      fileName: file.name,
      width: image.naturalWidth,
      height: image.naturalHeight,
    };
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      src: original,
      fileName: file.name,
      width: image.naturalWidth,
      height: image.naturalHeight,
    };
  }
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

  // JPG reencodado com qualidade 0.88; demais formatos mantêm PNG (transparência).
  const src = file.type === "image/jpeg" ? canvas.toDataURL("image/jpeg", 0.88) : canvas.toDataURL("image/png");
  return { src, fileName: file.name, width: canvas.width, height: canvas.height };
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new ImageValidationError("Não foi possível ler o arquivo."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new ImageValidationError("Arquivo de imagem corrompido."));
    image.src = src;
  });
}
