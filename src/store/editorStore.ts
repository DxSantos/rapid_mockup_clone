import { create } from "zustand";
import type { Artwork, ArtworkLayer } from "@/lib/types";
import { getArtworkLayers, layerTransform } from "@/lib/artwork";

/** Limite de estados no histórico de desfazer. */
const HISTORY_LIMIT = 60;

interface EditorState {
  /** Composição atual sobre a área de impressão (null = sem arte). */
  artwork: Artwork | null;
  /** Camada selecionada para arraste/ajustes (null = nenhuma). */
  activeLayerId: string | null;
  /** Histórico para desfazer (estados anteriores). */
  past: Array<Artwork | null>;
  /** Estados descartados para refazer. */
  future: Array<Artwork | null>;
  /** Zoom do canvas (1 = 100%). */
  zoom: number;
  /** Cor de fundo do palco (hex) ou "transparent" para xadrez. */
  stageBg: string;
  /** Modo de visualização do palco: 2D (plano) ou 3D (WebGL). */
  viewMode: "2d" | "3d";
  /** Aplica uma composição substituindo a atual, empilhando no histórico. */
  setArtwork: (artwork: Artwork | null) => void;
  /** Adiciona uma camada (objeto) à composição e a seleciona. */
  addLayer: (layer: ArtworkLayer) => void;
  /** Remove uma camada; apaga a composição quando não restar nenhuma. */
  removeLayer: (id: string) => void;
  /** Seleciona a camada usada pelos controles de transformação. */
  selectLayer: (id: string) => void;
  /** Atualiza parciais de uma camada específica (sem empilhar histórico). */
  patchLayer: (id: string, patch: Partial<ArtworkLayer>) => void;
  /** Atualiza a camada ativa sem empilhar (uso durante drag/slider). */
  patchArtwork: (patch: Partial<ArtworkLayer>) => void;
  /** Empilha o estado atual no histórico antes de uma série de patches. */
  checkpoint: () => void;
  undo: () => void;
  redo: () => void;
  setZoom: (zoom: number) => void;
  /** Define a cor de fundo do palco. */
  setStageBg: (bg: string) => void;
  /** Alterna entre visualização 2D e 3D. */
  setViewMode: (viewMode: "2d" | "3d") => void;
  /** Zera editor (troca de mockup). */
  reset: () => void;
  /** Carrega composição vinda de um projeto/link salvo (sem histórico). */
  hydrate: (artwork: Artwork | null, stageBg?: string) => void;
}

/**
 * Monta o estado serializável a partir das camadas. Os campos superiores
 * espelham a camada ativa (compatibilidade com consumidores antigos) e
 * `layers` é mantido quando há mais de um objeto na composição.
 */
function composeState(
  layers: ArtworkLayer[],
  activeId: string | null,
): { artwork: Artwork | null; activeLayerId: string | null } {
  if (layers.length === 0) return { artwork: null, activeLayerId: null };
  const activeLayerId = activeId && layers.some((layer) => layer.id === activeId) ? activeId : layers[0].id;
  const active = layers.find((layer) => layer.id === activeLayerId) ?? layers[0];
  const base = layerTransform(active);
  return {
    // Mantemos `layers` mesmo com um único objeto para preservar o id da
    // camada entre patches/adições posteriores.
    artwork: { ...base, layers },
    activeLayerId,
  };
}

export const useEditor = create<EditorState>()((set) => ({
  artwork: null,
  activeLayerId: null,
  past: [],
  future: [],
  zoom: 1,
  stageBg: "#ffffff",
  viewMode: "2d",
  setArtwork: (artwork) =>
    set((state) => {
      const layers = getArtworkLayers(artwork);
      return {
        ...composeState(layers, layers[0]?.id ?? null),
        past: [...state.past.slice(-(HISTORY_LIMIT - 1)), state.artwork],
        future: [],
      };
    }),
  addLayer: (layer) =>
    set((state) => {
      const layers = [...getArtworkLayers(state.artwork), layer];
      return {
        ...composeState(layers, layer.id),
        past: [...state.past.slice(-(HISTORY_LIMIT - 1)), state.artwork],
        future: [],
      };
    }),
  removeLayer: (id) =>
    set((state) => {
      if (!state.artwork) return state;
      const layers = getArtworkLayers(state.artwork).filter((layer) => layer.id !== id);
      const activeId = state.activeLayerId === id ? (layers[0]?.id ?? null) : state.activeLayerId;
      return {
        ...composeState(layers, activeId),
        past: [...state.past.slice(-(HISTORY_LIMIT - 1)), state.artwork],
        future: [],
      };
    }),
  selectLayer: (id) =>
    set((state) => {
      if (id === state.activeLayerId) return state;
      if (!getArtworkLayers(state.artwork).some((layer) => layer.id === id)) return state;
      // Espelha a camada ativa no topo da arte para manter consistência.
      return composeState(getArtworkLayers(state.artwork), id);
    }),
  patchLayer: (id, patch) =>
    set((state) => {
      const layers = getArtworkLayers(state.artwork);
      if (layers.length === 0) return state;
      const nextLayers = layers.map((layer) =>
        layer.id === id ? { ...layer, ...patch, id: layer.id } : layer,
      );
      return { ...composeState(nextLayers, state.activeLayerId ?? id), future: [] };
    }),
  patchArtwork: (patch) =>
    set((state) => {
      const layers = getArtworkLayers(state.artwork);
      if (layers.length === 0) return state;
      const activeId = state.activeLayerId ?? layers[0].id;
      const nextLayers = layers.map((layer) =>
        layer.id === activeId ? { ...layer, ...patch, id: layer.id } : layer,
      );
      return { ...composeState(nextLayers, activeId), future: [] };
    }),
  checkpoint: () =>
    set((state) => ({
      past: [...state.past.slice(-(HISTORY_LIMIT - 1)), state.artwork],
      future: [],
    })),
  undo: () =>
    set((state) => {
      const current = state.artwork;
      // Pula entradas duplicadas (checkpoint sem alteração real).
      let i = state.past.length - 1;
      while (i >= 0 && state.past[i] === current) i--;
      if (i < 0) return state;
      const layers = getArtworkLayers(state.past[i]);
      return {
        ...composeState(layers, layers[0]?.id ?? null),
        past: state.past.slice(0, i),
        future: [current, ...state.future],
      };
    }),
  redo: () =>
    set((state) => {
      const current = state.artwork;
      let i = 0;
      while (i < state.future.length && state.future[i] === current) i++;
      if (i >= state.future.length) return state;
      const layers = getArtworkLayers(state.future[i]);
      return {
        ...composeState(layers, layers[0]?.id ?? null),
        past: [...state.past, current],
        future: state.future.slice(i + 1),
      };
    }),
  setZoom: (zoom) => set({ zoom: Math.min(3, Math.max(0.25, zoom)) }),
  setStageBg: (stageBg) => set({ stageBg }),
  setViewMode: (viewMode) => set({ viewMode }),
  reset: () =>
    set({
      artwork: null,
      activeLayerId: null,
      past: [],
      future: [],
      zoom: 1,
      stageBg: "#ffffff",
    }),
  hydrate: (artwork, stageBg) => {
    const layers = getArtworkLayers(artwork);
    set({
      ...composeState(layers, layers[0]?.id ?? null),
      past: [],
      future: [],
      stageBg: stageBg ?? "#ffffff",
    });
  },
}));
