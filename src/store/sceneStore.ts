import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ArtworkLayer } from "@/lib/types";

/** Biblioteca local de cenas (composições) reutilizáveis. */
export interface ScenePreset {
  id: string;
  name: string;
  /** Mockup de origem; a cena é aplicada no mesmo produto. */
  mockupId: string;
  layers: ArtworkLayer[];
  stageBg: string;
  createdAt: string;
}

interface SceneState {
  scenes: ScenePreset[];
  /** Salva a composição atual na biblioteca. */
  saveScene: (input: Omit<ScenePreset, "id" | "createdAt">) => ScenePreset;
  removeScene: (id: string) => void;
}

const MAX_SCENES = 60;

function newSceneId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return `scene-${crypto.randomUUID()}`;
  return `scene-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useScenes = create<SceneState>()(
  persist(
    (set, get) => ({
      scenes: [],
      saveScene: (input) => {
        const existing = get().scenes.find(
          (scene) => scene.mockupId === input.mockupId && scene.name === input.name,
        );
        const preset: ScenePreset = {
          ...input,
          // Atualiza a cena de mesmo nome em vez de duplicar.
          id: existing?.id ?? newSceneId(),
          createdAt: new Date().toISOString(),
        };
        set({
          scenes: [preset, ...get().scenes.filter((scene) => scene.id !== preset.id)].slice(0, MAX_SCENES),
        });
        return preset;
      },
      removeScene: (id) => set({ scenes: get().scenes.filter((scene) => scene.id !== id) }),
    }),
    {
      name: "dl-mockups-scenes",
      skipHydration: true,
    },
  ),
);
