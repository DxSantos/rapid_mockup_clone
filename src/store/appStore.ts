import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PlanId, Project, Usage, User } from "@/lib/types";

interface AppState {
  user: User;
  favorites: string[];
  projects: Project[];
  usage: Usage;
  category: string;
  query: string;
  favoritesOnly: boolean;
  sort: "recent" | "popular" | "az";
  page: number;
  sidebarOpen: boolean;
  setCategory: (category: string) => void;
  setQuery: (query: string) => void;
  setFavoritesOnly: (value: boolean) => void;
  setSort: (sort: "recent" | "popular" | "az") => void;
  setPage: (page: number) => void;
  toggleFavorite: (id: string) => void;
  setSidebarOpen: (open: boolean) => void;
  addProject: (project: Project) => void;
  updateProject: (id: string, patch: Partial<Project>) => void;
  setUser: (user: User) => void;
  /** Atualiza parcialmente o uso (ex.: sincronizar cota com o servidor). */
  setUsage: (patch: Partial<Usage>) => void;
  /** Consome uma exportação do limite mensal; false quando o plano esgotou. */
  registerExport: (limit: number) => boolean;
}

const initialUsage: Usage = {
  exportsThisMonth: 2,
  exportsLimit: 3,
  projectsLimit: 5,
  projectsUsed: 1,
  credits: 12,
};

const initialProjects: Project[] = [
  {
    id: "prj-1",
    name: "Caneca Café — Campanha Verão",
    mockupId: "caneca-coffee",
    updatedAt: "2026-11-18",
    favorite: true,
  },
  {
    id: "prj-2",
    name: "Kit Café — Loja Física",
    mockupId: "kit-cafe",
    updatedAt: "2026-11-02",
    favorite: false,
  },
];

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      user: { name: "Ana Souza", email: "ana@studio.com", plan: "professional" },
      favorites: ["caneca-coffee", "kit-cafe", "lembrancinha"],
      projects: initialProjects,
      usage: initialUsage,
      category: "all",
      query: "",
      favoritesOnly: false,
      sort: "recent",
      page: 1,
      sidebarOpen: false,
      setCategory: (category) => set({ category, page: 1 }),
      setQuery: (query) => set({ query, page: 1 }),
      setFavoritesOnly: (favoritesOnly) => set({ favoritesOnly, page: 1 }),
      setSort: (sort) => set({ sort, page: 1 }),
      setPage: (page) => set({ page }),
      toggleFavorite: (id) =>
        set((state) => ({
          favorites: state.favorites.includes(id)
            ? state.favorites.filter((f) => f !== id)
            : [...state.favorites, id],
        })),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      addProject: (project) => set({ projects: [project, ...get().projects] }),
      updateProject: (id, patch) =>
        set({ projects: get().projects.map((p) => (p.id === id ? { ...p, ...patch } : p)) }),
      setUser: (user) => set({ user }),
      setUsage: (patch) => set({ usage: { ...get().usage, ...patch } }),
  /** Consome uma exportação do limite mensal do plano (false se esgotado). */
  registerExport: (limit) => {
    const { usage } = get();
    if (usage.exportsThisMonth >= limit) return false;
    set({ usage: { ...usage, exportsThisMonth: usage.exportsThisMonth + 1 } });
    return true;
  },
    }),
    {
      name: "dl-mockups-store",
      skipHydration: true,
      partialize: (state) =>
        ({
          user: state.user,
          favorites: state.favorites,
          projects: state.projects,
          usage: state.usage,
        }) as unknown as AppState,
    },
  ),
);

export const PLANS: Array<{ id: PlanId; name: string; exportsLimit: number; projectsLimit: number }> = [
  { id: "free", name: "Grátis", exportsLimit: 3, projectsLimit: 5 },
  { id: "professional", name: "Profissional", exportsLimit: 30, projectsLimit: 30 },
  { id: "enterprise", name: "Empresarial", exportsLimit: 999, projectsLimit: 999 },
];
