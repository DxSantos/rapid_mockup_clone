import { cookies } from "next/headers";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import {
  mutateDb,
  newId,
  normalizeEmail,
  readDb,
  toPublicUser,
  type DbUser,
  type PublicUser,
} from "./store";

/**
 * Autenticação por sessão assinada (HMAC) armazenada em cookie httpOnly.
 * As senhas são guardadas como hash scrypt com salt individual.
 */

const COOKIE_NAME = "dl_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 dias

function secret(): string {
  return process.env.AUTH_SECRET ?? "dl-mockups-dev-secret-change-me";
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function createSessionToken(userId: string): string {
  const payload = Buffer.from(JSON.stringify({ sub: userId, iat: Date.now() })).toString("base64url");
  const signature = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string | undefined | null): string | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub?: string };
    return typeof data.sub === "string" ? data.sub : null;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
}

export async function getSessionUser(): Promise<PublicUser | null> {
  const store = await cookies();
  const userId = verifySessionToken(store.get(COOKIE_NAME)?.value);
  if (!userId) return null;
  const db = await readDb();
  const user = db.users.find((u) => u.id === userId);
  return user ? toPublicUser(user) : null;
}

export async function requireUser(): Promise<PublicUser | null> {
  return getSessionUser();
}

export async function findUserByEmail(email: string): Promise<DbUser | undefined> {
  const db = await readDb();
  const normalized = normalizeEmail(email);
  return db.users.find((u) => u.email === normalized);
}

interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  plan?: DbUser["plan"];
  role?: DbUser["role"];
}

export async function createUser(input: CreateUserInput): Promise<PublicUser> {
  const email = normalizeEmail(input.email);
  return mutateDb((db) => {
    if (db.users.some((u) => u.email === email)) {
      throw new Error("E-mail já cadastrado.");
    }
    const user: DbUser = {
      id: newId("usr"),
      name: input.name.trim(),
      email,
      passwordHash: hashPassword(input.password),
      plan: input.plan ?? "free",
      role: input.role ?? "user",
      exportsThisMonth: 0,
      credits: 12,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    return toPublicUser(user);
  });
}

/** Cria os usuários de demonstração ausentes (idempotente). */
export async function ensureDemoUsers(): Promise<void> {
  await mutateDb((db) => {
    const now = new Date().toISOString();
    const demos: Array<Omit<DbUser, "id" | "createdAt">> = [
      {
        name: "Administrador DL",
        email: "admin@dlmockups.com",
        passwordHash: hashPassword("admin123"),
        plan: "enterprise",
        role: "admin",
        exportsThisMonth: 0,
        credits: 999,
      },
      {
        name: "Ana Souza",
        email: "ana@studio.com",
        passwordHash: hashPassword("demo1234"),
        plan: "professional",
        role: "user",
        exportsThisMonth: 2,
        credits: 12,
      },
    ];
    for (const demo of demos) {
      if (!db.users.some((u) => u.email === demo.email)) {
        db.users.push({ ...demo, id: newId("usr"), createdAt: now });
      }
    }
  });
}

export const SESSION_COOKIE = COOKIE_NAME;

/** Validade de um ticket de recuperação de senha (30 minutos). */
const RESET_TTL_MS = 30 * 60 * 1000;

/**
 * Cria um ticket de recuperação para o e-mail informado.
 * Retorna null quando o e-mail não existe — o chamador responde de forma
 * genérica para não revelar quais contas estão cadastradas.
 */
export async function createPasswordReset(
  email: string,
): Promise<{ token: string; expiresAt: string } | null> {
  const user = await findUserByEmail(email);
  if (!user) return null;

  return mutateDb((db) => {
    const now = Date.now();
    for (const reset of db.passwordResets) {
      if (reset.userId === user.id && !reset.usedAt) reset.usedAt = new Date(now).toISOString();
    }
    const token = randomBytes(24).toString("hex");
    const expiresAt = new Date(now + RESET_TTL_MS).toISOString();
    db.passwordResets.push({ token, userId: user.id, createdAt: new Date(now).toISOString(), expiresAt, usedAt: null });
    return { token, expiresAt };
  });
}

/**
 * Troca a senha usando um ticket válido e não utilizado.
 * Retorna false para token inexistente, expirado ou já consumido.
 */
export async function resetPasswordWithToken(token: string, password: string): Promise<boolean> {
  return mutateDb((db) => {
    const reset = db.passwordResets.find((item) => item.token === token);
    if (!reset || reset.usedAt) return false;
    if (new Date(reset.expiresAt).getTime() <= Date.now()) return false;
    const user = db.users.find((item) => item.id === reset.userId);
    if (!user) return false;
    user.passwordHash = hashPassword(password);
    reset.usedAt = new Date().toISOString();
    return true;
  });
}
