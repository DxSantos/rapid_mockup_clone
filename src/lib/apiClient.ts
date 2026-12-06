import type { Artwork, PlanId } from "./types";

/** Cliente HTTP tipado para as rotas de API da plataforma. */

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  plan: PlanId;
  role: "user" | "admin";
  exportsThisMonth: number;
  credits: number;
  createdAt: string;
}

export interface CloudProject {
  id: string;
  userId: string;
  name: string;
  mockupId?: string;
  artwork?: Artwork | null;
  stageBg?: string;
  favorite: boolean;
  updatedAt: string;
}

export interface CloudShare {
  token: string;
  mockupId: string;
  name: string;
  artwork: Artwork | null;
  stageBg: string;
  createdAt: string;
  expiresAt?: string | null;
}

interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!response.ok || !payload?.ok || payload.data === undefined) {
    throw new Error(payload?.error ?? `Falha na requisição (${response.status}).`);
  }
  return payload.data;
}

/** Usuário da sessão ou null quando não autenticado (nunca lança). */
export async function fetchSession(): Promise<SessionUser | null> {
  try {
    return await request<SessionUser | null>("/api/auth/me", { cache: "no-store" });
  } catch {
    return null;
  }
}

export async function listCloudProjects(): Promise<CloudProject[]> {
  return request<CloudProject[]>("/api/projects", { cache: "no-store" });
}

export async function getCloudProject(id: string): Promise<CloudProject> {
  return request<CloudProject>(`/api/projects/${id}`, { cache: "no-store" });
}

export async function createCloudProject(input: {
  name: string;
  mockupId?: string;
  artwork?: Artwork | null;
  stageBg?: string;
}): Promise<CloudProject> {
  return request<CloudProject>("/api/projects", { method: "POST", body: JSON.stringify(input) });
}

export async function updateCloudProject(
  id: string,
  patch: { name?: string; artwork?: Artwork | null; stageBg?: string; favorite?: boolean },
): Promise<CloudProject> {
  return request<CloudProject>(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
}

export async function deleteCloudProject(id: string): Promise<void> {
  await request<{ deleted: boolean }>(`/api/projects/${id}`, { method: "DELETE" });
}

export async function createCloudShare(input: {
  mockupId: string;
  name: string;
  artwork: Artwork | null;
  stageBg: string;
  validityDays?: number;
}): Promise<CloudShare> {
  return request<CloudShare>("/api/shares", { method: "POST", body: JSON.stringify(input) });
}

export async function getCloudShare(token: string): Promise<CloudShare> {
  return request<CloudShare>(`/api/shares/${token}`, { cache: "no-store" });
}

/** Registra a exportação no servidor; falhas são silenciosas (best-effort). */
export async function registerCloudExport(
  format: "png" | "mp4" | "glb" | "link",
  mockupId?: string,
): Promise<boolean> {
  try {
    await request<{ allowed: boolean }>("/api/exports", {
      method: "POST",
      body: JSON.stringify({ format, mockupId }),
    });
    return true;
  } catch {
    return false;
  }
}

export interface PasswordResetRequest {
  message: string;
  /** Token exposto apenas em dev/teste (sem provedor de e-mail integrado). */
  resetToken: string | null;
  expiresAt: string | null;
}

export async function requestPasswordReset(email: string): Promise<PasswordResetRequest> {
  return request<PasswordResetRequest>("/api/auth/forgot", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(token: string, password: string): Promise<{ reset: boolean }> {
  return request<{ reset: boolean }>("/api/auth/reset", {
    method: "POST",
    body: JSON.stringify({ token, password }),
  });
}

/** Atualiza nome e/ou senha do usuário autenticado. */
export async function updateProfile(patch: {
  name?: string;
  currentPassword?: string;
  newPassword?: string;
}): Promise<SessionUser> {
  return request<SessionUser>("/api/auth/me", { method: "PATCH", body: JSON.stringify(patch) });
}
