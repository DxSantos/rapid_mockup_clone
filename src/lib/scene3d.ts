import type { Artwork } from "./types";

/** Objeto 3D posicionável em uma cena multiobjeto. */
export interface SceneObject3D {
  id: string;
  /** Mockup do catálogo que fornece o produto/modelo. */
  mockupId: string;
  /** Arte aplicada sobre a área de impressão deste objeto. */
  artwork?: Artwork | null;
  /** Posição no mundo (unidades de cena). */
  position: { x: number; y: number; z: number };
  /** Rotação em radianos. */
  rotation: { x: number; y: number; z: number };
  /** Escala uniforme. */
  scale: number;
  /** Ordem/z-index. */
  zIndex?: number;
}

/** Cena 3D multiobjeto reutilizável. */
export interface Scene3D {
  id: string;
  name: string;
  /** Cor de fundo ou "transparent". */
  stageBg: string;
  objects: SceneObject3D[];
  createdAt: string;
  updatedAt: string;
}

let seq = 0;

/** Id estável. */
export function newSceneObjectId(): string {
  seq += 1;
  const random = Math.random().toString(36).slice(2, 8);
  return `obj-${Date.now().toString(36)}-${seq}-${random}`;
}

/** Cria um objeto 3D a partir de um mockup. */
export function createSceneObject(mockupId: string, overrides: Partial<SceneObject3D> = {}): SceneObject3D {
  return {
    id: overrides.id ?? newSceneObjectId(),
    mockupId,
    artwork: overrides.artwork ?? null,
    position: { x: 0, y: 0, z: 0, ...overrides.position },
    rotation: { x: 0, y: 0, z: 0, ...overrides.rotation },
    scale: overrides.scale ?? 1,
    zIndex: overrides.zIndex ?? 0,
  };
}

/** Serialização segura. */
export function cloneScene(scene: Scene3D): Scene3D {
  return JSON.parse(JSON.stringify(scene)) as Scene3D;
}
