import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Artwork } from "@/lib/types";

/** Payload de um link 3D compartilhado. */
export interface SharePayload {
  mockupId: string;
  name: string;
  artwork: Artwork | null;
  stageBg: string;
  createdAt: string;
  /** Fim da validade em ISO; null/ausente = sem expiração. */
  expiresAt?: string | null;
}

interface ShareState {
  /** Tokens → payload dos links criados. */
  shares: Record<string, SharePayload>;
  /** Cria um link 3D e retorna o token da URL. */
  createShare: (payload: SharePayload) => string;
  /** Guarda localmente um link vindo do servidor (cache para o editor). */
  cacheShare: (token: string, payload: SharePayload) => void;
  /** Remove todos os links. */
  clearShares: () => void;
}

/** Limite de links guardados (o localStorage tem ~5 MB). */
const MAX_SHARES = 6;

/** Token aleatório em hex (24 caracteres). */
function randomToken(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Insere um link mantendo os mais recentes e respeitando o limite local. */
function insertShare(
  shares: Record<string, SharePayload>,
  token: string,
  payload: SharePayload,
): Record<string, SharePayload> {
  const entries = Object.entries(shares);
  entries.push([token, payload]);
  entries.sort((a, b) => (a[1].createdAt < b[1].createdAt ? 1 : -1));
  return Object.fromEntries(entries.slice(0, MAX_SHARES));
}

export const useShare = create<ShareState>()(
  persist(
    (set, get) => ({
      shares: {},
      createShare: (payload) => {
        const token = randomToken();
        set({ shares: insertShare(get().shares, token, payload) });
        return token;
      },
      cacheShare: (token, payload) => set({ shares: insertShare(get().shares, token, payload) }),
      clearShares: () => set({ shares: {} }),
    }),
    {
      name: "dl-mockups-shares",
      skipHydration: true,
    },
  ),
);
