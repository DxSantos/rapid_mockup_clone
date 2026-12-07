// Liga os GLB gerados (`public/models/*.glb`) ao catálogo, preenchendo o campo
// `modelUrl` de cada mockup conforme o tipo de produto (`model3d`).
//
// Uso: node scripts/wire-models.mjs

import { promises as fs } from "node:fs";
import path from "node:path";

const CATALOG = path.join(process.cwd(), "src", "data", "mockups.json");
const MODELS_DIR = path.join(process.cwd(), "public", "models");

/** model3d → arquivo GLB. */
const BY_MODEL = {
  caneca: "caneca.glb",
  camiseta: "camiseta.glb",
  garrafa: "garrafa.glb",
  copo: "copo.glb",
  caixa: "caixa.glb",
  agenda: "agenda.glb",
  almofada: "almofada.glb",
  quadro: "quadro.glb",
  chaveiro: "chaveiro.glb",
  kit: "kit.glb",
};

const raw = JSON.parse(await fs.readFile(CATALOG, "utf8"));
let wired = 0;
let missing = 0;

const existing = new Set(
  await fs.readdir(MODELS_DIR).catch(() => []),
);

for (const mockup of raw) {
  const file = BY_MODEL[mockup.model3d];
  if (!file) continue;
  if (existing.has(file)) {
    mockup.modelUrl = `/models/${file}`;
    wired += 1;
  } else {
    // Sem o GLB, mantém a geometria paramétrica (remove URL inválida).
    delete mockup.modelUrl;
    missing += 1;
  }
}

await fs.writeFile(CATALOG, JSON.stringify(raw, null, 2) + "\n", "utf8");
console.log(`✓ ${wired} mockup(s) ligados a GLB; ${missing} sem arquivo (usam paramétrico).`);
if (missing > 0) {
  console.log("  Gere os que faltam com: node scripts/gen-models.mjs");
}
