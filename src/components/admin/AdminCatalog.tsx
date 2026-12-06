"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Pencil, Plus, RefreshCw, RotateCcw, Search, Trash2, X } from "lucide-react";
import type { Badge, Mockup, Model3D } from "@/lib/types";
import { invalidateCatalogCache } from "@/lib/useCatalog";

interface Category {
  id: string;
  name: string;
}

interface AdminCatalogResponse {
  mockups: Mockup[];
  categories: Category[];
  custom: string[];
  overrides: string[];
  hidden: string[];
  customCategories: string[];
  hiddenMockups: Mockup[];
}

interface MockupForm {
  id: string | null;
  name: string;
  category: string;
  badge: Badge;
  tagline: string;
  description: string;
  model3d: string;
  previewFrom: string;
  previewTo: string;
  previewIcon: string;
  printWidthCm: string;
  printHeightCm: string;
  printX: string;
  printY: string;
  printWidth: string;
  printHeight: string;
  objectWidthCm: string;
  objectHeightCm: string;
  depthCm: string;
  textures: string;
  materials: string;
  lighting: string;
  renderSettings: string;
}

const BADGE_OPTIONS: Array<{ value: Badge; label: string }> = [
  { value: "free", label: "Gratuito" },
  { value: "premium", label: "Premium" },
  { value: "exclusive", label: "Exclusivo" },
];

const MODEL_OPTIONS: Array<{ value: Exclude<Model3D, null> | ""; label: string }> = [
  { value: "", label: "Sem modelo 3D" },
  { value: "caneca", label: "Caneca" },
  { value: "camiseta", label: "Camiseta" },
  { value: "garrafa", label: "Garrafa" },
  { value: "copo", label: "Copo" },
  { value: "caixa", label: "Caixa" },
  { value: "agenda", label: "Agenda" },
  { value: "chaveiro", label: "Chaveiro" },
  { value: "almofada", label: "Almofada" },
  { value: "quadro", label: "Quadro" },
  { value: "kit", label: "Kit" },
];

const inputClass =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100";

function emptyForm(categories: Category[]): MockupForm {
  return {
    id: null,
    name: "",
    category: categories[0]?.id ?? "",
    badge: "free",
    tagline: "",
    description: "",
    model3d: "",
    previewFrom: "#eef2ff",
    previewTo: "#ddd6fe",
    previewIcon: "Package",
    printWidthCm: "8",
    printHeightCm: "9",
    printX: "0.1",
    printY: "0.1",
    printWidth: "0.8",
    printHeight: "0.7",
    objectWidthCm: "8",
    objectHeightCm: "9.5",
    depthCm: "8",
    textures: "",
    materials: "",
    lighting: "studio",
    renderSettings: "pbr",
  };
}

function formFromMockup(mockup: Mockup): MockupForm {
  return {
    id: mockup.id,
    name: mockup.name,
    category: mockup.category,
    badge: mockup.badge,
    tagline: mockup.tagline,
    description: mockup.description,
    model3d: mockup.model3d ?? "",
    previewFrom: mockup.preview.from,
    previewTo: mockup.preview.to,
    previewIcon: mockup.preview.icon,
    printWidthCm: String(mockup.printArea.widthCm),
    printHeightCm: String(mockup.printArea.heightCm),
    printX: String(mockup.printArea.x),
    printY: String(mockup.printArea.y),
    printWidth: String(mockup.printArea.width),
    printHeight: String(mockup.printArea.height),
    objectWidthCm: String(mockup.dimensions.widthCm),
    objectHeightCm: String(mockup.dimensions.heightCm),
    depthCm: mockup.dimensions.depthCm ? String(mockup.dimensions.depthCm) : "",
    textures: mockup.textures.join(", "),
    materials: mockup.materials.join(", "),
    lighting: mockup.lighting,
    renderSettings: mockup.renderSettings,
  };
}

/** CRUD do catálogo: categorias e mockups (custom) + edição/ocultação dos base. */
export function AdminCatalog() {
  const [data, setData] = useState<AdminCatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<MockupForm>(() => emptyForm([]));
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/catalog", { cache: "no-store" });
      const payload = (await response.json()) as { ok: boolean; data?: AdminCatalogResponse; error?: string };
      if (!response.ok || !payload.ok || !payload.data) {
        throw new Error(payload.error ?? "Falha ao carregar o catálogo.");
      }
      setData(payload.data);
      setForm((current) =>
        current.id === null && !current.name
          ? emptyForm(payload.data?.categories ?? [])
          : current,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar o catálogo.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const categories = data?.categories ?? [];
  const customIds = useMemo(() => new Set(data?.custom ?? []), [data?.custom]);
  const customCategoryIds = useMemo(
    () => new Set(data?.customCategories ?? []),
    [data?.customCategories],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.mockups ?? []).filter((mockup) =>
      q ? `${mockup.name} ${mockup.category}`.toLowerCase().includes(q) : true,
    );
  }, [data?.mockups, query]);

  const hiddenMockups = data?.hiddenMockups ?? [];

  function categoryNameOf(id: string): string {
    return categories.find((category) => category.id === id)?.name ?? id;
  }

  function startCreate() {
    setForm(emptyForm(categories));
    setShowForm(true);
    setNotice(null);
    setError(null);
  }

  function startEdit(mockup: Mockup) {
    setForm(formFromMockup(mockup));
    setShowForm(true);
    setNotice(null);
    setError(null);
  }

  async function saveMockup(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const body = {
        name: form.name,
        category: form.category,
        badge: form.badge,
        tagline: form.tagline,
        description: form.description,
        model3d: form.model3d || null,
        preview: { from: form.previewFrom, to: form.previewTo, icon: form.previewIcon },
        printArea: {
          widthCm: Number(form.printWidthCm),
          heightCm: Number(form.printHeightCm),
          x: Number(form.printX),
          y: Number(form.printY),
          width: Number(form.printWidth),
          height: Number(form.printHeight),
        },
        dimensions: {
          widthCm: Number(form.objectWidthCm),
          heightCm: Number(form.objectHeightCm),
          ...(form.depthCm ? { depthCm: Number(form.depthCm) } : {}),
        },
        textures: form.textures,
        materials: form.materials,
        lighting: form.lighting,
        renderSettings: form.renderSettings,
      };
      const response = await fetch(form.id ? `/api/admin/mockups/${form.id}` : "/api/admin/mockups", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json()) as { ok: boolean; data?: Mockup; error?: string };
      if (!response.ok || !payload.ok || !payload.data) throw new Error(payload.error ?? "Não foi possível salvar.");
      setNotice(form.id ? "Mockup atualizado." : "Mockup cadastrado no catálogo.");
      setShowForm(false);
      setForm(emptyForm(categories));
      invalidateCatalogCache();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar o mockup.");
    } finally {
      setSaving(false);
    }
  }

  async function removeMockup(mockup: Mockup) {
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/mockups/${mockup.id}`, { method: "DELETE" });
      const payload = (await response.json()) as { ok: boolean; data?: { mode: string }; error?: string };
      if (!response.ok || !payload.ok) throw new Error(payload.error ?? "Não foi possível excluir.");
      setNotice(payload.data?.mode === "hidden" ? "Mockup base ocultado do catálogo." : "Mockup excluído.");
      if (form.id === mockup.id) {
        setShowForm(false);
        setForm(emptyForm(categories));
      }
      invalidateCatalogCache();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao excluir o mockup.");
    }
  }

  async function restoreMockup(id: string) {
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/mockups/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restore: true }),
      });
      const payload = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !payload.ok) throw new Error(payload.error ?? "Não foi possível restaurar.");
      setNotice("Mockup restaurado ao catálogo base.");
      invalidateCatalogCache();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao restaurar o mockup.");
    }
  }

  async function saveCategory(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const name = categoryName.trim();
    if (!name) return;
    try {
      const response = await fetch(
        editingCategory ? `/api/admin/categories/${editingCategory.id}` : "/api/admin/categories",
        {
          method: editingCategory ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        },
      );
      const payload = (await response.json()) as { ok: boolean; data?: Category; error?: string };
      if (!response.ok || !payload.ok || !payload.data) {
        throw new Error(payload.error ?? "Não foi possível salvar a categoria.");
      }
      setNotice(editingCategory ? "Categoria renomeada." : "Categoria criada.");
      setCategoryName("");
      setEditingCategory(null);
      invalidateCatalogCache();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar a categoria.");
    }
  }

  async function removeCategory(category: Category) {
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/categories/${category.id}`, { method: "DELETE" });
      const payload = (await response.json()) as { ok: boolean; error?: string };
      if (!response.ok || !payload.ok) throw new Error(payload.error ?? "Não foi possível remover a categoria.");
      setNotice("Categoria removida.");
      if (editingCategory?.id === category.id) {
        setEditingCategory(null);
        setCategoryName("");
      }
      invalidateCatalogCache();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao remover a categoria.");
    }
  }

  return (
    <div data-testid="admin-catalog" className="mt-6">
      {error && (
        <p data-testid="admin-catalog-error" className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}
      {notice && (
        <p data-testid="admin-catalog-notice" className="mb-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {notice}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Mockups do catálogo</h2>
              <p className="text-xs text-slate-500">
                {data?.mockups.length ?? 0} publicados · {data?.custom.length ?? 0} customizados
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  data-testid="admin-catalog-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar mockup"
                  className="h-10 w-52 rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-violet-500"
                />
              </span>
              <button
                type="button"
                onClick={() => void load()}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50"
                aria-label="Recarregar catálogo"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                data-testid="admin-new-mockup"
                onClick={startCreate}
                className="flex h-10 items-center gap-2 rounded-lg bg-violet-600 px-4 text-sm font-bold text-white hover:bg-violet-700"
              >
                <Plus className="h-4 w-4" /> Novo mockup
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table data-testid="admin-catalog-table" className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-bold">Mockup</th>
                  <th className="px-4 py-3 font-bold">Categoria</th>
                  <th className="px-4 py-3 font-bold">Etiqueta</th>
                  <th className="px-4 py-3 font-bold">Área</th>
                  <th className="px-4 py-3 font-bold">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((mockup) => {
                  const isCustom = customIds.has(mockup.id);
                  return (
                    <tr key={mockup.id} className="border-t border-slate-100">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{mockup.name}</p>
                        <p className="text-xs text-slate-400">
                          {mockup.id} {isCustom ? "· customizado" : "· base"}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{categoryNameOf(mockup.category)}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase text-slate-600">
                          {mockup.badge}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {mockup.printArea.widthCm}×{mockup.printArea.heightCm} cm
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(mockup)}
                            aria-label={`Editar ${mockup.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void removeMockup(mockup)}
                            aria-label={isCustom ? `Excluir ${mockup.name}` : `Ocultar ${mockup.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!loading && filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                      Nenhum mockup encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {hiddenMockups.length > 0 && (
            <div className="border-t border-slate-100 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">Mockups base ocultados</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {hiddenMockups.map((mockup) => (
                  <button
                    key={mockup.id}
                    type="button"
                    onClick={() => void restoreMockup(mockup.id)}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Restaurar {mockup.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Categorias</h2>
          <p className="mt-1 text-xs text-slate-500">
            Categorias customizadas somam-se às 11 do catálogo base.
          </p>
          <form onSubmit={(event) => void saveCategory(event)} className="mt-3 flex gap-2">
            <input
              data-testid="admin-category-name"
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              placeholder={editingCategory ? "Novo nome" : "Nova categoria"}
              className={inputClass}
            />
            <button
              type="submit"
              data-testid="admin-category-save"
              className="flex h-10 shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-3 text-sm font-bold text-white hover:bg-slate-800"
            >
              {editingCategory ? "Salvar" : <Plus className="h-4 w-4" />}
            </button>
            {editingCategory && (
              <button
                type="button"
                onClick={() => {
                  setEditingCategory(null);
                  setCategoryName("");
                }}
                aria-label="Cancelar edição de categoria"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </form>
          <div className="mt-3 max-h-[420px] space-y-1 overflow-y-auto">
            {categories.map((category) => {
              const isCustomCategory = customCategoryIds.has(category.id);
              const count = data?.mockups.filter((mockup) => mockup.category === category.id).length ?? 0;
              return (
                <div
                  key={category.id}
                  data-testid={`admin-category-${category.id}`}
                  className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50"
                >
                  <span className="min-w-0 truncate text-slate-700">
                    {category.name} <span className="text-xs text-slate-400">({count})</span>
                  </span>
                  {isCustomCategory && (
                    <span className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        aria-label={`Renomear ${category.name}`}
                        onClick={() => {
                          setEditingCategory(category);
                          setCategoryName(category.name);
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-white"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remover ${category.name}`}
                        onClick={() => void removeCategory(category)}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-red-200 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {showForm && (
        <form
          data-testid="admin-mockup-form"
          onSubmit={(event) => void saveMockup(event)}
          className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">{form.id ? "Editar mockup" : "Novo mockup"}</h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setForm(emptyForm(categories));
              }}
              aria-label="Fechar formulário"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Nome
              <input data-testid="admin-mockup-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Categoria
              <select data-testid="admin-mockup-category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputClass}>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Etiqueta
              <select data-testid="admin-mockup-badge" value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value as Badge })} className={inputClass}>
                {BADGE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Modelo 3D
              <select data-testid="admin-mockup-model" value={form.model3d} onChange={(e) => setForm({ ...form, model3d: e.target.value })} className={inputClass}>
                {MODEL_OPTIONS.map((option) => <option key={option.value || "none"} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Tagline
              <input data-testid="admin-mockup-tagline" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Ícone (Lucide)
              <input value={form.previewIcon} onChange={(e) => setForm({ ...form, previewIcon: e.target.value })} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500 sm:col-span-2 lg:col-span-3">
              Descrição
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClass} />
            </label>
          </div>

          <h3 className="mt-5 text-xs font-bold uppercase tracking-wide text-slate-400">Área de impressão</h3>
          <div className="mt-2 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {([
              ["admin-print-width-cm", "Largura (cm)", "printWidthCm"],
              ["admin-print-height-cm", "Altura (cm)", "printHeightCm"],
              ["admin-print-x", "X (0..1)", "printX"],
              ["admin-print-y", "Y (0..1)", "printY"],
              ["admin-print-width", "Largura (0..1)", "printWidth"],
              ["admin-print-height", "Altura (0..1)", "printHeight"],
            ] as Array<[string, string, keyof MockupForm]>).map(([testId, label, key]) => (
              <label key={testId} className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                {label}
                <input
                  data-testid={testId}
                  type="number"
                  step="0.01"
                  value={String(form[key])}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className={inputClass}
                />
              </label>
            ))}
          </div>

          <h3 className="mt-5 text-xs font-bold uppercase tracking-wide text-slate-400">Produto e renderização</h3>
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Largura do produto (cm)
              <input type="number" step="0.1" value={form.objectWidthCm} onChange={(e) => setForm({ ...form, objectWidthCm: e.target.value })} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Altura do produto (cm)
              <input type="number" step="0.1" value={form.objectHeightCm} onChange={(e) => setForm({ ...form, objectHeightCm: e.target.value })} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Profundidade (cm)
              <input type="number" step="0.1" value={form.depthCm} onChange={(e) => setForm({ ...form, depthCm: e.target.value })} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Iluminação
              <input value={form.lighting} onChange={(e) => setForm({ ...form, lighting: e.target.value })} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Texturas (vírgula)
              <input value={form.textures} onChange={(e) => setForm({ ...form, textures: e.target.value })} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Materiais (vírgula)
              <input value={form.materials} onChange={(e) => setForm({ ...form, materials: e.target.value })} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Render
              <input value={form.renderSettings} onChange={(e) => setForm({ ...form, renderSettings: e.target.value })} className={inputClass} />
            </label>
            <div className="flex items-end gap-2">
              <label className="flex flex-1 flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                Cor A
                <input type="color" value={form.previewFrom} onChange={(e) => setForm({ ...form, previewFrom: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 bg-white" />
              </label>
              <label className="flex flex-1 flex-col gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                Cor B
                <input type="color" value={form.previewTo} onChange={(e) => setForm({ ...form, previewTo: e.target.value })} className="h-10 w-full rounded-lg border border-slate-300 bg-white" />
              </label>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="submit"
              data-testid="admin-mockup-save"
              disabled={saving}
              className="flex h-10 items-center gap-2 rounded-lg bg-violet-600 px-5 text-sm font-bold text-white hover:bg-violet-700 disabled:opacity-60"
            >
              {saving && <RefreshCw className="h-4 w-4 animate-spin" />} {form.id ? "Salvar alterações" : "Cadastrar mockup"}
            </button>
            <button
              type="button"
              data-testid="admin-mockup-cancel"
              onClick={() => {
                setShowForm(false);
                setForm(emptyForm(categories));
              }}
              className="flex h-10 items-center rounded-lg border border-slate-300 px-5 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
