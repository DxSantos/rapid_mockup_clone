// Adiciona mockups próprios com nomes da referência que ainda não existem no catálogo.
// NÃO copia assets proprietários da referência: usa 3D paramétrico próprio, previews próprios.
import { promises as fs } from "node:fs";

const FILE = "src/data/mockups.json";

/** Nomes da referência rapidmockup.net/pt/mockups que ainda não cobrimos. */
const missing = [
  // canecas
  { id: "caneca", name: "Caneca", category: "canecas", model3d: "caneca", icon: "Coffee", from: "#fafaf9", to: "#e7e5e4" },
  { id: "caneca-na-cozinha", name: "Caneca na Cozinha", category: "canecas", model3d: "caneca", icon: "Coffee", from: "#fefce8", to: "#fef9c3" },
  { id: "caneca-alca-coracao", name: "Caneca com Alça Coração", category: "canecas", model3d: "caneca", icon: "Heart", from: "#fef2f2", to: "#fee2e2" },
  { id: "alca-coracao-varanda", name: "Alça Coração - Varanda", category: "canecas", model3d: "caneca", icon: "Heart", from: "#fdf2f8", to: "#fce7f3" },
  { id: "duas-canecas", name: "Duas Canecas", category: "canecas", model3d: "caneca", icon: "Coffee", from: "#f8fafc", to: "#e2e8f0" },
  { id: "duas-canecas-na-cozinha", name: "Duas Canecas na Cozinha", category: "canecas", model3d: "caneca", icon: "Coffee", from: "#fefce8", to: "#fef9c3" },
  { id: "tres-canecas", name: "Três Canecas", category: "canecas", model3d: "caneca", icon: "Coffee", from: "#f8fafc", to: "#e2e8f0" },
  { id: "tres-canecas-quintal", name: "Três Canecas - Quintal", category: "canecas", model3d: "caneca", icon: "Coffee", from: "#f0fdf4", to: "#dcfce7" },
  { id: "tres-canecas-arte", name: "Três Canecas + Arte", category: "canecas", model3d: "caneca", icon: "Coffee", from: "#fafaf9", to: "#e7e5e4" },
  { id: "tres-canecas-arte-parque", name: "Três Canecas + Arte no Parque", category: "canecas", model3d: "caneca", icon: "Coffee", from: "#f0fdf4", to: "#dcfce7" },
  { id: "duas-canecas-separadas", name: "Duas Canecas - Separadas", category: "canecas", model3d: "caneca", icon: "Coffee", from: "#f8fafc", to: "#e2e8f0" },
  { id: "duas-canecas-separadas-praca", name: "Duas Canecas - Separadas na Praça", category: "canecas", model3d: "caneca", icon: "Coffee", from: "#f0fdf4", to: "#dcfce7" },
  { id: "caneca-mais-arte", name: "Caneca + Arte", category: "canecas", model3d: "caneca", icon: "Coffee", from: "#fafaf9", to: "#e7e5e4" },
  { id: "caneca-deitada-bocao", name: "Caneca Deitada (Bocão)", category: "canecas", model3d: "caneca", icon: "Coffee", from: "#fafaf9", to: "#e7e5e4" },
  { id: "caneca-deitada-varanda", name: "Caneca Deitada na Varanda", category: "canecas", model3d: "caneca", icon: "Coffee", from: "#fefce8", to: "#fef9c3" },
  // camisetas
  { id: "camiseta-masculina-cabide", name: "Camiseta Masculina - Cabide", category: "camisetas", model3d: "camiseta", icon: "Shirt", from: "#f8fafc", to: "#e2e8f0" },
  // agendas
  { id: "agenda", name: "Agenda", category: "agendas", model3d: "agenda", icon: "Book", from: "#eef2ff", to: "#e0e7ff" },
  { id: "agenda-na-varanda", name: "Agenda na Varanda", category: "agendas", model3d: "agenda", icon: "Book", from: "#fefce8", to: "#fef9c3" },
  { id: "agenda-no-expositor", name: "Agenda no Expositor", category: "agendas", model3d: "agenda", icon: "Book", from: "#f8fafc", to: "#e2e8f0" },
];

const raw = JSON.parse(await fs.readFile(FILE, "utf8"));
if (!Array.isArray(raw)) throw new Error("Catálogo não é array.");

const existingIds = new Set(raw.map((m) => m.id));
const existingNames = new Set(raw.map((m) => (m.name ?? "").toLowerCase()));
const today = new Date().toISOString().slice(0, 10);

for (const item of missing) {
  if (existingIds.has(item.id)) continue;
  if (existingNames.has(item.name.toLowerCase())) continue;

  const caneca = item.model3d === "caneca";
  const camiseta = item.model3d === "camiseta";

  raw.push({
    id: item.id,
    name: item.name,
    category: item.category,
    badge: "free",
    tagline: `${item.name} — versão própria, com área de impressão`,
    description: `${item.name}. Produto próprio com área de impressão e renderização 3D paramétrica; não utiliza assets proprietários da referência.`,
    preview: { from: item.from, to: item.to, icon: item.icon },
    model3d: item.model3d,
    printArea: caneca
      ? { widthCm: 8, heightCm: 9, x: 0.12, y: 0.18, width: 0.76, height: 0.6 }
      : camiseta
        ? { widthCm: 28, heightCm: 34, x: 0.28, y: 0.18, width: 0.44, height: 0.55 }
        : { widthCm: 12, heightCm: 14, x: 0.1, y: 0.18, width: 0.8, height: 0.6 },
    dimensions: caneca
      ? { widthCm: 8, heightCm: 9.5, depthCm: 8 }
      : camiseta
        ? { widthCm: 50, heightCm: 70, depthCm: 4 }
        : { widthCm: 12, heightCm: 18, depthCm: 2 },
    textures: caneca ? ["ceramica-gloss", "alca"] : ["algodao", "suave"],
    materials: caneca ? ["Cerâmica"] : camiseta ? ["Algodão"] : ["Papel", "Capa"],
    lighting: "studio",
    renderSettings: "pbr",
    createdAt: today,
    uses: 0,
  });
}

await fs.writeFile(FILE, JSON.stringify(raw, null, 2) + "\n", "utf8");
console.log("OK catalog length =", raw.length);
