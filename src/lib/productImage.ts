import type { Mockup } from "./types";

/**
 * Imagens de apresentação dos produtos (geradas pelo próprio projeto —
 * conteúdo original, sem assets proprietários de terceiros).
 *
 * O mapeamento permite variar o cenário por produto (estúdio, cozinha,
 * expositor etc.) aproximando a vitrine de um catálogo fotográfico real.
 */

const BY_ID: Record<string, string> = {
  // canecas — cenários
  "caneca-na-cozinha": "/mockups/mug-kitchen.jpg",
  "duas-canecas-na-cozinha": "/mockups/mug-kitchen.jpg",
  "tres-canecas-quintal": "/mockups/mug-kitchen.jpg",
  "caneca-deitada-varanda": "/mockups/mug-kitchen.jpg",
  "agenda-na-varanda": "/mockups/mug-kitchen.jpg",
  "caneca-expositor": "/mockups/mug-stand.jpg",
  "agenda-no-expositor": "/mockups/mug-stand.jpg",
  "duas-canecas": "/mockups/mug-duo.jpg",
  "duas-canecas-separadas": "/mockups/mug-duo.jpg",
  "duas-canecas-separadas-praca": "/mockups/mug-duo.jpg",
  "tres-canecas": "/mockups/mug-duo.jpg",
  "tres-canecas-arte": "/mockups/mug-duo.jpg",
  "tres-canecas-arte-parque": "/mockups/mug-duo.jpg",
  "caneca-mais-arte": "/mockups/mug-duo.jpg",
  // camisetas
  "camiseta-masculina-cabide": "/mockups/tshirt-hanger.jpg",
  "camiseta-masculina-caminhando": "/mockups/tshirt-hanger.jpg",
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
  kit: "/mockups/box.jpg",
};

/** Caminho da imagem de apresentação do produto, se houver. */
export function productImage(mockup: Mockup): string | null {
  if (mockup.previewImage) return mockup.previewImage;
  if (BY_ID[mockup.id]) return BY_ID[mockup.id];
  if (mockup.model3d && BY_MODEL[mockup.model3d]) return BY_MODEL[mockup.model3d];
  return null;
}
