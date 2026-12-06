import type { Artwork, ArtworkLayer } from "@/lib/types";
import { asObject, asString } from "@/server/http";

/** Normaliza e limita a arte recebida pela API antes de persistir. */

const MAX_LAYERS = 12;
const MAX_SRC_LENGTH = 6_000_000;

function sanitizeLayer(input: unknown, fallbackId: string): ArtworkLayer | null {
  const raw = asObject(input);
  const src = typeof raw.src === "string" && raw.src.startsWith("data:image/") ? raw.src : "";
  if (!src || src.length > MAX_SRC_LENGTH) return null;

  const num = (value: unknown, fallback: number): number =>
    typeof value === "number" && Number.isFinite(value) ? value : fallback;

  return {
    id: asString(raw.id, 80) || fallbackId,
    src,
    fileName: asString(raw.fileName, 200) || "arte.png",
    x: num(raw.x, 0.5),
    y: num(raw.y, 0.5),
    scale: num(raw.scale, 0.8),
    rotation: num(raw.rotation, 0),
    w: num(raw.w, 512),
    h: num(raw.h, 512),
  };
}

export function sanitizeArtwork(input: unknown): Artwork | null {
  if (input === null || input === undefined) return null;
  const raw = asObject(input);
  const src = typeof raw.src === "string" && raw.src.startsWith("data:image/") ? raw.src : "";
  if (!src || src.length > MAX_SRC_LENGTH) return null;

  const num = (value: unknown, fallback: number): number =>
    typeof value === "number" && Number.isFinite(value) ? value : fallback;

  const artwork: Artwork = {
    src,
    fileName: asString(raw.fileName, 200) || "arte.png",
    x: num(raw.x, 0.5),
    y: num(raw.y, 0.5),
    scale: num(raw.scale, 0.8),
    rotation: num(raw.rotation, 0),
    w: num(raw.w, 512),
    h: num(raw.h, 512),
  };

  if (Array.isArray(raw.layers) && raw.layers.length > 0) {
    const layers: ArtworkLayer[] = [];
    raw.layers.slice(0, MAX_LAYERS).forEach((item, index) => {
      const layer = sanitizeLayer(item, `layer-${index + 1}`);
      if (layer) layers.push(layer);
    });
    if (layers.length > 0) artwork.layers = layers;
  }

  return artwork;
}
