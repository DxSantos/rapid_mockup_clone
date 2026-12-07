// Remove mockups redundantes (nomes clones que compartilham a mesma imagem).
import { promises as fs } from "node:fs";

const FILE = "src/data/mockups.json";

/** Ids redundantes (duplicam produtos já existentes no catálogo). */
const REMOVE = new Set([
  "caneca",
  "caneca-na-cozinha",
  "caneca-alca-coracao",
  "alca-coracao-varanda",
  "duas-canecas",
  "duas-canecas-na-cozinha",
  "tres-canecas",
  "tres-canecas-quintal",
  "tres-canecas-arte",
  "tres-canecas-arte-parque",
  "duas-canecas-separadas",
  "duas-canecas-separadas-praca",
  "caneca-mais-arte",
  "caneca-deitada-bocao",
  "caneca-deitada-varanda",
]);

const raw = JSON.parse(await fs.readFile(FILE, "utf8"));
if (!Array.isArray(raw)) throw new Error("Catálogo não é array.");

const next = raw.filter((m) => !REMOVE.has(m.id));
await fs.writeFile(FILE, JSON.stringify(next, null, 2) + "\n", "utf8");
console.log(`OK ${raw.length} -> ${next.length} mockups`);
