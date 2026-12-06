import { CATALOG, CATEGORIES as BASE_CATEGORIES } from "@/lib/catalog";
import type { Badge, Mockup, Model3D } from "@/lib/types";
import { asObject, asString } from "./http";
import { mutateDb, newId, readDb, type DbCatalog } from "./store";

/**
 * Catálogo efetivo = catálogo base (src/data/mockups.json) + customizações
 * persistidas pelo painel administrativo. O catálogo base nunca é reescrito:
 * edições viram overrides e exclusões de itens base viram ocultações.
 */

export type CatalogCategory = { id: string; name: string };

export interface EffectiveCatalog {
  mockups: Mockup[];
  categories: CatalogCategory[];
}

export interface AdminCatalogData extends EffectiveCatalog {
  /** Ids criados no admin. */
  custom: string[];
  /** Ids base com override de edição. */
  overrides: string[];
  /** Ids base ocultados. */
  hidden: string[];
  /** Ids de categorias customizadas. */
  customCategories: string[];
  /** Itens base ocultados, para permitir restauração. */
  hiddenMockups: Mockup[];
}

export class CatalogError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

const BADGES: Badge[] = ["free", "premium", "exclusive"];
const MODEL3D_VALUES: Array<Exclude<Model3D, null>> = [
  "caneca",
  "camiseta",
  "garrafa",
  "copo",
  "caixa",
  "agenda",
  "chaveiro",
  "almofada",
  "quadro",
  "kit",
];
const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function numeric(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function text(value: unknown, max: number, fallback = ""): string {
  const parsed = asString(value, max);
  return parsed || fallback;
}

function list(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 20);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 20);
  }
  return [];
}

function color(value: unknown, fallback: string): string {
  return typeof value === "string" && HEX_COLOR.test(value.trim()) ? value.trim() : fallback;
}

function applyCatalog(catalog: DbCatalog): EffectiveCatalog {
  const map = new Map<string, Mockup>();
  for (const mockup of CATALOG) map.set(mockup.id, mockup);

  for (const override of catalog.overrides) {
    const base = map.get(override.id);
    if (base) map.set(override.id, { ...base, ...override.patch, id: override.id });
  }
  for (const id of catalog.hidden) map.delete(id);
  for (const mockup of catalog.mockups) map.set(mockup.id, mockup);

  const categoryMap = new Map<string, CatalogCategory>();
  for (const category of [...BASE_CATEGORIES, ...catalog.categories]) {
    if (!categoryMap.has(category.id)) categoryMap.set(category.id, { id: category.id, name: category.name });
  }

  return { mockups: [...map.values()], categories: [...categoryMap.values()] };
}

export async function getEffectiveCatalog(): Promise<EffectiveCatalog> {
  const db = await readDb();
  return applyCatalog(db.catalog);
}

export async function getEffectiveMockupById(id?: string): Promise<Mockup | undefined> {
  if (!id) return undefined;
  const catalog = await getEffectiveCatalog();
  return catalog.mockups.find((mockup) => mockup.id === id);
}

export async function getAdminCatalog(): Promise<AdminCatalogData> {
  const db = await readDb();
  return {
    ...applyCatalog(db.catalog),
    custom: db.catalog.mockups.map((mockup) => mockup.id),
    overrides: db.catalog.overrides.map((override) => override.id),
    hidden: [...db.catalog.hidden],
    customCategories: db.catalog.categories.map((category) => category.id),
    hiddenMockups: CATALOG.filter((mockup) => db.catalog.hidden.includes(mockup.id)),
  };
}

function categoriesOf(catalog: DbCatalog): CatalogCategory[] {
  return [...BASE_CATEGORIES, ...catalog.categories];
}

/** Normaliza e valida o payload do admin, preservando campos não enviados. */
function normalizeMockup(
  body: Record<string, unknown>,
  current: Mockup | undefined,
  categories: CatalogCategory[],
): Mockup {
  const name = text(body.name, 80, current?.name ?? "");
  if (name.length < 2) throw new CatalogError("Informe o nome do mockup.");

  const category = text(body.category, 60, current?.category ?? "");
  if (!categories.some((item) => item.id === category)) {
    throw new CatalogError("Selecione uma categoria válida.");
  }

  const badge = BADGES.includes(body.badge as Badge) ? (body.badge as Badge) : (current?.badge ?? "free");
  const model3d = body.model3d === null || body.model3d === ""
    ? null
    : MODEL3D_VALUES.includes(body.model3d as Exclude<Model3D, null>)
      ? (body.model3d as Exclude<Model3D, null>)
      : (current?.model3d ?? null);

  const preview = asObject(body.preview);
  const printArea = asObject(body.printArea);
  const dimensions = asObject(body.dimensions);

  const printWidthCm = numeric(printArea.widthCm, current?.printArea.widthCm ?? 8);
  const printHeightCm = numeric(printArea.heightCm, current?.printArea.heightCm ?? 9);
  const objectWidthCm = numeric(dimensions.widthCm, current?.dimensions.widthCm ?? printWidthCm);
  const objectHeightCm = numeric(dimensions.heightCm, current?.dimensions.heightCm ?? printHeightCm);
  const depthValue = numeric(dimensions.depthCm, current?.dimensions.depthCm ?? 0);

  if (printWidthCm <= 0 || printHeightCm <= 0) throw new CatalogError("As dimensões de impressão devem ser positivas.");
  if (objectWidthCm <= 0 || objectHeightCm <= 0) throw new CatalogError("As dimensões do produto devem ser positivas.");

  return {
    id: current?.id ?? newId("custom"),
    name,
    category,
    badge,
    tagline: text(body.tagline, 140, current?.tagline ?? name),
    description: text(body.description, 500, current?.description ?? ""),
    preview: {
      from: color(preview.from, current?.preview.from ?? "#eef2ff"),
      to: color(preview.to, current?.preview.to ?? "#ddd6fe"),
      icon: text(preview.icon, 40, current?.preview.icon ?? "Package"),
    },
    model3d,
    modelUrl:
      typeof body.modelUrl === "string" && body.modelUrl.trim() !== ""
        ? body.modelUrl.trim().slice(0, 4_000_000)
        : (current?.modelUrl ?? null),
    printArea: {
      widthCm: printWidthCm,
      heightCm: printHeightCm,
      x: clamp(numeric(printArea.x, current?.printArea.x ?? 0.1), 0, 0.9),
      y: clamp(numeric(printArea.y, current?.printArea.y ?? 0.1), 0, 0.9),
      width: clamp(numeric(printArea.width, current?.printArea.width ?? 0.8), 0.05, 1),
      height: clamp(numeric(printArea.height, current?.printArea.height ?? 0.7), 0.05, 1),
    },
    dimensions: {
      widthCm: objectWidthCm,
      heightCm: objectHeightCm,
      ...(depthValue > 0 ? { depthCm: depthValue } : {}),
    },
    textures: list(body.textures).length > 0 ? list(body.textures) : (current?.textures ?? []),
    materials: list(body.materials).length > 0 ? list(body.materials) : (current?.materials ?? []),
    lighting: text(body.lighting, 40, current?.lighting ?? "studio"),
    renderSettings: text(body.renderSettings, 40, current?.renderSettings ?? "pbr"),
    createdAt: current?.createdAt ?? new Date().toISOString().slice(0, 10),
    uses: current?.uses ?? 0,
  };
}

export async function createCatalogMockup(input: unknown): Promise<Mockup> {
  const body = asObject(input);
  return mutateDb((db) => {
    const mockup = normalizeMockup(body, undefined, categoriesOf(db.catalog));
    db.catalog.mockups.push(mockup);
    return mockup;
  });
}

export async function updateCatalogMockup(id: string, input: unknown): Promise<Mockup> {
  const body = asObject(input);
  return mutateDb((db) => {
    const categories = categoriesOf(db.catalog);
    const index = db.catalog.mockups.findIndex((mockup) => mockup.id === id);

    if (index >= 0) {
      const updated = normalizeMockup(body, db.catalog.mockups[index], categories);
      db.catalog.mockups[index] = updated;
      return updated;
    }

    const base = CATALOG.find((mockup) => mockup.id === id);
    if (!base) throw new CatalogError("Mockup não encontrado.", 404);
    const override = db.catalog.overrides.find((item) => item.id === id)?.patch;
    const current = override ? { ...base, ...override, id: base.id } : base;
    const updated = normalizeMockup(body, current, categories);

    db.catalog.overrides = db.catalog.overrides.filter((item) => item.id !== id);
    db.catalog.overrides.push({ id, patch: updated });
    db.catalog.hidden = db.catalog.hidden.filter((item) => item !== id);
    return updated;
  });
}

/** Remove um mockup custom ou oculta um item do catálogo base. */
export async function deleteCatalogMockup(id: string): Promise<{ deleted: boolean; mode: "removed" | "hidden" }> {
  return mutateDb((db) => {
    const index = db.catalog.mockups.findIndex((mockup) => mockup.id === id);
    if (index >= 0) {
      db.catalog.mockups.splice(index, 1);
      return { deleted: true, mode: "removed" as const };
    }
    if (!CATALOG.some((mockup) => mockup.id === id)) {
      throw new CatalogError("Mockup não encontrado.", 404);
    }
    if (!db.catalog.hidden.includes(id)) db.catalog.hidden.push(id);
    return { deleted: true, mode: "hidden" as const };
  });
}

/** Desfaz ocultação/override de um mockup base. */
export async function restoreCatalogMockup(id: string): Promise<{ restored: boolean }> {
  return mutateDb((db) => {
    if (!CATALOG.some((mockup) => mockup.id === id)) {
      throw new CatalogError("Apenas mockups do catálogo base podem ser restaurados.", 400);
    }
    db.catalog.hidden = db.catalog.hidden.filter((item) => item !== id);
    db.catalog.overrides = db.catalog.overrides.filter((item) => item.id !== id);
    return { restored: true };
  });
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "categoria"
  );
}

export async function createCatalogCategory(input: unknown): Promise<CatalogCategory> {
  const body = asObject(input);
  const name = text(body.name, 60, "");
  if (name.length < 2) throw new CatalogError("Informe o nome da categoria.");

  return mutateDb((db) => {
    const all = categoriesOf(db.catalog);
    if (all.some((category) => category.name.toLowerCase() === name.toLowerCase())) {
      throw new CatalogError("Já existe uma categoria com este nome.", 409);
    }
    const baseId = slugify(name);
    let id = baseId;
    let suffix = 2;
    while (all.some((category) => category.id === id)) id = `${baseId}-${suffix++}`;

    const category: CatalogCategory = { id, name };
    db.catalog.categories.push(category);
    return category;
  });
}

export async function updateCatalogCategory(id: string, input: unknown): Promise<CatalogCategory> {
  const body = asObject(input);
  const name = text(body.name, 60, "");
  if (name.length < 2) throw new CatalogError("Informe o nome da categoria.");

  return mutateDb((db) => {
    const category = db.catalog.categories.find((item) => item.id === id);
    if (!category) throw new CatalogError("Categorias do catálogo base não podem ser editadas.", 403);
    const duplicate = categoriesOf(db.catalog).some(
      (item) => item.id !== id && item.name.toLowerCase() === name.toLowerCase(),
    );
    if (duplicate) throw new CatalogError("Já existe uma categoria com este nome.", 409);
    category.name = name;
    return category;
  });
}

export async function deleteCatalogCategory(id: string): Promise<{ deleted: boolean }> {
  return mutateDb((db) => {
    const index = db.catalog.categories.findIndex((item) => item.id === id);
    if (index < 0) throw new CatalogError("Categorias do catálogo base não podem ser removidas.", 403);
    const inUse = applyCatalog(db.catalog).mockups.some((mockup) => mockup.category === id);
    if (inUse) throw new CatalogError("Mova ou exclua os mockups desta categoria antes de removê-la.", 409);
    db.catalog.categories.splice(index, 1);
    return { deleted: true };
  });
}
