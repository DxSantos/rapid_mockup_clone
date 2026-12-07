import type { Mockup } from "./types";

/**
 * Imagens de apresentação dos produtos (geradas pelo próprio projeto —
 * conteúdo original, sem assets proprietários de terceiros).
 *
 * O mapeamento varia o cenário por produto (estúdio, cozinha, expositor,
 * dupla) para que a vitrine não repita a mesma arte.
 */

const BY_ID: Record<string, string> = {
  // canecas — cenários variados
  "caneca-coffee": "/mockups/mug-white.jpg",
  "caneca-trimestral": "/mockups/mug-white.jpg",
  "caneca-estampa": "/mockups/mug-white.jpg",
  "caneca-concha": "/mockups/mug-kitchen.jpg",
  "caneca-bebida": "/mockups/mug-duo.jpg",
  "caneca-expositor": "/mockups/mug-stand.jpg",
  // camisetas
  "camiseta-masculina": "/mockups/tshirt-white.jpg",
  "camiseta-feminina": "/mockups/tshirt-white.jpg",
  "camiseta-infantil": "/mockups/tshirt-white.jpg",
  "camiseta-masculina-caminhando": "/mockups/tshirt-hanger.jpg",
  "camiseta-masculina-cabide": "/mockups/tshirt-hanger.jpg",
  // agendas
  "agenda": "/mockups/notebook.jpg",
  "agenda-na-varanda": "/mockups/mug-kitchen.jpg",
  "agenda-no-expositor": "/mockups/mug-stand.jpg",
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
