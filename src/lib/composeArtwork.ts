import type { Artwork, ArtworkLayer } from "./types";
import { getArtworkLayers } from "./artwork";

/**
 * Compõe a arte já transformada (posição, escala, rotação) sobre uma
 * área de largura × altura em pixels, com fundo transparente.
 *
 * É a mesma transformação aplicada no palco 2D do editor, usada aqui
 * como textura do modelo 3D e como base da exportação PNG.
 */
export function composeArtwork(
  artwork: Artwork,
  width: number,
  height: number,
  image: HTMLImageElement,
): HTMLCanvasElement {
  const layers = getArtworkLayers(artwork);
  const images: Record<string, HTMLImageElement> = {};
  for (const layer of layers) images[layer.id] = image;
  return composeArtworkLayers(layers, images, width, height);
}

/**
 * Desenha uma camada no contexto, com a mesma transformação do palco 2D.
 */
function drawLayer(
  ctx: CanvasRenderingContext2D,
  layer: ArtworkLayer,
  width: number,
  height: number,
  image: HTMLImageElement,
): void {
  // Largura da arte relativa à largura da área (como no editor 2D).
  const drawW = layer.scale * width;
  const ratio = layer.h > 0 ? layer.w / layer.h : 1;
  const drawH = drawW / (ratio || 1);

  ctx.save();
  ctx.translate(layer.x * width, layer.y * height);
  ctx.rotate((layer.rotation * Math.PI) / 180);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

/**
 * Compõe todas as camadas da composição (objetos) em um único canvas.
 * As imagens são indexadas por id de camada.
 */
export function composeArtworkLayers(
  layers: ArtworkLayer[],
  images: Record<string, HTMLImageElement | undefined>,
  width: number,
  height: number,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));

  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  for (const layer of layers) {
    const image = images[layer.id];
    if (image) drawLayer(ctx, layer, canvas.width, canvas.height, image);
  }

  return canvas;
}

/** Carrega um data URL/URL como imagem (para usar em composeArtwork). */
export function loadArtworkImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Não foi possível carregar a imagem da arte."));
    image.src = src;
  });
}

/** Carrega todas as imagens de uma composição, indexadas por id de camada. */
export async function loadArtworkImages(
  layers: ArtworkLayer[],
): Promise<Record<string, HTMLImageElement>> {
  const entries = await Promise.all(
    layers.map(async (layer) => [layer.id, await loadArtworkImage(layer.src)] as const),
  );
  return Object.fromEntries(entries);
}
