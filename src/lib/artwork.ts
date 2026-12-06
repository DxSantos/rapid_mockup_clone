import type { Artwork, ArtworkLayer } from "./types";

/** Utilidades de composição multiobjeto (camadas) sobre a área de impressão. */

let layerSequence = 0;

/** Gera um identificador de camada estável e único dentro da sessão. */
export function newLayerId(): string {
  layerSequence += 1;
  const random = Math.random().toString(36).slice(2, 8);
  return `layer-${Date.now().toString(36)}-${layerSequence}-${random}`;
}

/** Extrai somente os campos de transformação de uma camada. */
export function layerTransform(layer: ArtworkLayer): Omit<ArtworkLayer, "id"> {
  return {
    src: layer.src,
    fileName: layer.fileName,
    x: layer.x,
    y: layer.y,
    scale: layer.scale,
    rotation: layer.rotation,
    w: layer.w,
    h: layer.h,
  };
}

/** Converte uma arte "legada" (sem camadas) em uma camada. */
export function artworkToLayer(artwork: Artwork, id: string = newLayerId()): ArtworkLayer {
  return { id, ...layerTransform({ id, ...artwork }) };
}

/**
 * Lista as camadas da composição. Artes legadas (sem `layers`) viram uma
 * única camada com id derivado e estável (`layer-1`).
 */
export function getArtworkLayers(artwork: Artwork | null | undefined): ArtworkLayer[] {
  if (!artwork) return [];
  if (artwork.layers && artwork.layers.length > 0) return artwork.layers;
  return [{ id: "layer-1", ...layerTransform({ id: "layer-1", ...artwork }) }];
}

/**
 * Monta a arte serializável a partir das camadas. Os campos superiores
 * espelham a primeira camada (compatibilidade) e `layers` só é incluído
 * quando há de fato uma composição multiobjeto.
 */
export function canvasArtwork(layers: ArtworkLayer[]): Artwork | null {
  if (layers.length === 0) return null;
  const primary = layerTransform(layers[0]);
  if (layers.length === 1) return primary;
  return { ...primary, layers };
}
