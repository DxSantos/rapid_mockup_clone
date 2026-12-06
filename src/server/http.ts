import { NextResponse } from "next/server";

/** Respostas JSON padronizadas usadas pelas rotas de API. */

export function ok<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json({ ok: true, data }, init);
}

export function fail(message: string, status = 400): NextResponse {
  return NextResponse.json({ ok: false, error: message }, { status });
}

export const unauthorized = () => fail("Sessão não encontrada. Entre na sua conta.", 401);
export const forbidden = () => fail("Acesso restrito a administradores.", 403);
export const notFound = (what = "Recurso") => fail(`${what} não encontrado.`, 404);

export function isEmail(value: unknown): value is string {
  return typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function asString(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}
