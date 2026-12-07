import type { Mockup } from "./types";

/**
 * Imagens de apresentação dos produtos — conteúdo **original do projeto**
 * (gerado internamente, sem assets de terceiros).
 *
 * Cada produto distinto tem sua própria foto, evitando repetição na vitrine.
 */

const BY_ID: Record<string, string> = {
  "caneca-coffee": "/mockups/mug-white.jpg",
  "caneca-bebida": "/mockups/mug-kitchen.jpg",
  "camiseta-masculina": "/mockups/tshirt-white.jpg",
  "camiseta-masculina-caminhando": "/mockups/tshirt-hanger.jpg",
  "garrafa-agua": "/mockups/bottle.jpg",
  "garrafa-squeeze": "/mockups/bottle-sport.jpg",
  "copo-xicara": "/mockups/cup.jpg",
  "caixa-milk": "/mockups/milk-carton.jpg",
  "topo-de-bolo": "/mockups/cake-topper.jpg",
  lembrancinha: "/mockups/gift-tag.jpg",
  "agenda-2026": "/mockups/notebook.jpg",
  "agenda-personalizada": "/mockups/notebook-2.jpg",
  "caixa-quadro": "/mockups/box.jpg",
  "caixa-presente": "/mockups/box-gift.jpg",
  "chaveiro-moto": "/mockups/keychain.jpg",
  "almofada-erro": "/mockups/pillow.jpg",
  "quadro-floral": "/mockups/frame.jpg",
  "kit-conferencia": "/mockups/kit-set.jpg",
  "kit-cafe": "/mockups/mug-stand.jpg",
};

const BY_MODEL: Record<string, string> = {
  caneca: "/mockups/mug-white.jpg",
  camiseta: "/mockups/tshirt-white.jpg",
  garrafa: "/mockups/bottle.jpg",
  copo: "/mockups/cup.jpg",
  caixa: "/mockups/box.jpg",
  agenda: "/mockups/notebook.jpg",
  chaveiro: "/mockups/keychain.jpg",
  almofada: "/mockups/pillow.jpg",
  quadro: "/mockups/frame.jpg",
  kit: "/mockups/kit-set.jpg",
};

/** Caminho da imagem de apresentação do produto, se houver. */
export function productImage(mockup: Mockup): string | null {
  if (mockup.previewImage) return mockup.previewImage;
  if (BY_ID[mockup.id]) return BY_ID[mockup.id];
  if (mockup.model3d && BY_MODEL[mockup.model3d]) return BY_MODEL[mockup.model3d];
  return null;
}
