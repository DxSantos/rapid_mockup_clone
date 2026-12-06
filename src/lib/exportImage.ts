import type { Artwork, Mockup } from "./types";
import { getArtworkLayers } from "./artwork";
import { loadArtworkImages } from "./composeArtwork";

/** Baixa um data URL como arquivo. */
export function downloadDataUrl(dataUrl: string, fileName: string): void {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** Baixa um Blob como arquivo (revoga o object URL em seguida). */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Nome de arquivo seguro (kebab-case) a partir do nome do mockup. */
export function fileSlug(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "mockup";
}

/** Carrega um data URL/URL como imagem. */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Não foi possível carregar a imagem."));
    image.src = src;
  });
}

/**
 * Renderiza o palco 2D (produto + arte) em um PNG nítido, sem as
 * sobreposições de UI (bordas da printArea, alças).
 *
 * Usa o SVG do produto já presente no DOM — o mesmo desenho exibido
 * na tela — garantindo paridade visual com o editor.
 */
export async function renderStagePNG(
  stage: HTMLElement,
  mockup: Mockup,
  artwork: Artwork | null,
  size = 2000,
): Promise<string> {
  const svg = stage.querySelector("svg");
  if (!svg) throw new Error("Produto indisponível no palco.");

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("width", String(size));
  clone.setAttribute("height", String(size));
  clone.removeAttribute("class");
  const markup = new XMLSerializer().serializeToString(clone);

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas2D indisponível neste navegador.");

  // Mesmo gradiente de fundo do ProductArt (135deg).
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, mockup.preview.from);
  gradient.addColorStop(1, mockup.preview.to);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const product = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`);
  ctx.drawImage(product, 0, 0, size, size);

  if (artwork) {
    const layers = getArtworkLayers(artwork);
    const images = await loadArtworkImages(layers);
    const pa = mockup.printArea;
    const areaX = pa.x * size;
    const areaY = pa.y * size;
    const areaW = pa.width * size;
    const areaH = pa.height * size;

    // Mesma transformação do palco 2D (centro, escala e rotação na área),
    // aplicada a cada camada na ordem da composição.
    for (const layer of layers) {
      const image = images[layer.id];
      if (!image) continue;
      ctx.save();
      ctx.translate(areaX + layer.x * areaW, areaY + layer.y * areaH);
      ctx.rotate((layer.rotation * Math.PI) / 180);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      const drawW = layer.scale * areaW;
      const ratio = layer.h > 0 ? layer.w / layer.h : 1;
      const drawH = drawW / (ratio || 1);
      ctx.drawImage(image, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }
  }

  return canvas.toDataURL("image/png");
}
