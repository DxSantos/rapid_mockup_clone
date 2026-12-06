import mockupsJson from "@/data/mockups.json";
import type { Mockup } from "@/lib/types";

export const CATALOG: Mockup[] = mockupsJson as unknown as Mockup[];

export const CATEGORIES: Array<{ id: string; name: string }> = [
  { id: "canecas", name: "Canecas" },
  { id: "camisetas", name: "Camisetas" },
  { id: "garrafas", name: "Garrafas e Squeezes" },
  { id: "copos", name: "Copos" },
  { id: "papelaria", name: "Papelaria" },
  { id: "agendas", name: "Agendas e Cadernos" },
  { id: "caixas", name: "Caixas e Embalagens" },
  { id: "chaveiros", name: "Chaveiros" },
  { id: "almofadas", name: "Almofadas" },
  { id: "quadros", name: "Quadros" },
  { id: "kits", name: "Kits e Cenas" },
];

export function getMockupById(id?: string): Mockup | undefined {
  if (!id) return undefined;
  return CATALOG.find((m) => m.id === id);
}

export function categoryCount(category: string): number {
  return CATALOG.filter((m) => m.category === category).length;
}

export function getCategoriesWithCounts(): Array<{ id: string; name: string; count: number }> {
  return CATEGORIES.map((c) => ({ ...c, count: categoryCount(c.id) }));
}

export function searchMockups(query: string, category?: string, favoritesOnly = false): Mockup[] {
  const q = query.trim().toLowerCase();
  const list = CATALOG.filter((m) => {
    if (category && category !== "all" && m.category !== category) return false;
    if (favoritesOnly && !FAVORITES_SEED.includes(m.id)) return false;
    if (q) {
      const haystack = `${m.name} ${m.tagline} ${m.description} ${m.category}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
  return list;
}

const FAVORITES_SEED = ["caneca-coffee", "kit-cafe", "lembrancinha"];
