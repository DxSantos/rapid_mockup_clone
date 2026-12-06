import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Artwork } from "@/lib/types";
import {
  cloneScene,
  createSceneObject,
  type Scene3D,
  type SceneObject3D,
} from "@/lib/scene3d";

/** Biblioteca de cenas 3D multiobjeto reutilizáveis. */
interface Scene3DState {
  scenes: Scene3D[];
  activeSceneId: string | null;
  selectedObjectId: string | null;
  /** Cria uma cena e a torna ativa. */
  createScene: (name?: string, stageBg?: string) => Scene3D;
  /** Remove uma cena. */
  removeScene: (id: string) => void;
  /** Renomeia. */
  renameScene: (id: string, name: string) => void;
  /** Seleciona a cena ativa. */
  selectScene: (id: string | null) => void;
  /** Define o fundo. */
  setStageBg: (id: string, stageBg: string) => void;
  /** Adiciona um objeto ao cena. */
  addObject: (sceneId: string, mockupId: string) => SceneObject3D | null;
  /** Remove um objeto. */
  removeObject: (sceneId: string, objectId: string) => void;
  /** Move. */
  moveObject: (sceneId: string, objectId: string, position: { x?: number; y?: number; z?: number }) => void;
  /** Redimensiona. */
  scaleObject: (sceneId: string, objectId: string, scale: number) => void;
  /** Gira (radianos). */
  rotateObject: (sceneId: string, objectId: string, rotation: { x?: number; y?: number; z?: number }) => void;
  /** Seleciona objeto. */
  selectObject: (objectId: string | null) => void;
  /** Arte no objeto. */
  setObjectArtwork: (sceneId: string, objectId: string, artwork: Artwork | null) => void;
  /** Salva (snapshot) e retorna cópia. */
  saveScene: (id: string) => Scene3D | null;
}

const now = () => new Date().toISOString();

function update(
  scenes: Scene3D[],
  sceneId: string,
  fn: (scene: Scene3D) => Scene3D,
): Scene3D[] {
  return scenes.map((scene) => (scene.id === sceneId ? { ...fn(scene), updatedAt: now() } : scene));
}

export const useScenes3D = create<Scene3DState>()(
  persist(
    (set, get) => ({
      scenes: [],
      activeSceneId: null,
      selectedObjectId: null,
      createScene: (name = "Cena sem título", stageBg = "#ffffff") => {
        const scene: Scene3D = {
          id: `scene3d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
          name,
          stageBg,
          objects: [],
          createdAt: now(),
          updatedAt: now(),
        };
        set((state) => ({ scenes: [scene, ...state.scenes], activeSceneId: scene.id, selectedObjectId: null }));
        return scene;
      },
      removeScene: (id) =>
        set((state) => ({
          scenes: state.scenes.filter((scene) => scene.id !== id),
          activeSceneId: state.activeSceneId === id ? null : state.activeSceneId,
          selectedObjectId: null,
        })),
      renameScene: (id, name) =>
        set((state) => ({ scenes: update(state.scenes, id, (scene) => ({ ...scene, name })) })),
      selectScene: (id) => set({ activeSceneId: id, selectedObjectId: null }),
      setStageBg: (id, stageBg) =>
        set((state) => ({ scenes: update(state.scenes, id, (scene) => ({ ...scene, stageBg })) })),
      addObject: (sceneId, mockupId) => {
        const object = createSceneObject(mockupId, {
          zIndex: (get().scenes.find((s) => s.id === sceneId)?.objects.length ?? 0) + 1,
        });
        set((state) => ({
          scenes: update(state.scenes, sceneId, (scene) => ({ ...scene, objects: [...scene.objects, object] })),
          selectedObjectId: object.id,
        }));
        return object;
      },
      removeObject: (sceneId, objectId) =>
        set((state) => ({
          scenes: update(state.scenes, sceneId, (scene) => ({
            ...scene,
            objects: scene.objects.filter((obj) => obj.id !== objectId),
          })),
          selectedObjectId: state.selectedObjectId === objectId ? null : state.selectedObjectId,
        })),
      moveObject: (sceneId, objectId, position) =>
        set((state) => ({
          scenes: update(state.scenes, sceneId, (scene) => ({
            ...scene,
            objects: scene.objects.map((obj) =>
              obj.id === objectId ? { ...obj, position: { ...obj.position, ...position } } : obj,
            ),
          })),
        })),
      scaleObject: (sceneId, objectId, scale) =>
        set((state) => ({
          scenes: update(state.scenes, sceneId, (scene) => ({
            ...scene,
            objects: scene.objects.map((obj) => (obj.id === objectId ? { ...obj, scale } : obj)),
          })),
        })),
      rotateObject: (sceneId, objectId, rotation) =>
        set((state) => ({
          scenes: update(state.scenes, sceneId, (scene) => ({
            ...scene,
            objects: scene.objects.map((obj) =>
              obj.id === objectId ? { ...obj, rotation: { ...obj.rotation, ...rotation } } : obj,
            ),
          })),
        })),
      selectObject: (objectId) => set({ selectedObjectId: objectId }),
      setObjectArtwork: (sceneId, objectId, artwork) =>
        set((state) => ({
          scenes: update(state.scenes, sceneId, (scene) => ({
            ...scene,
            objects: scene.objects.map((obj) => (obj.id === objectId ? { ...obj, artwork } : obj)),
          })),
        })),
      saveScene: (id) => {
        const scene = get().scenes.find((item) => item.id === id);
        return scene ? cloneScene(scene) : null;
      },
    }),
    { name: "dl-mockups-scenes3d", skipHydration: true },
  ),
);
