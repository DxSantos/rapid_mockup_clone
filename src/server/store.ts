import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { Artwork, Mockup, PlanId } from "@/lib/types";
import { prisma, isPrismaEnabled } from "./prismaClient";

/**
 * Persistência server-side (adapters).
 * - JSON (arquivo `.data/db.json`) por padrão.
 * - Prisma/PostgreSQL quando `DATABASE_URL` está configurado.
 *
 * O app roda hoje sobre o adaptador JSON; o adaptador Prisma mantém a mesma
 * interface (`readDb`/`writeDb`/`mutateDb`) para a troca gradual da camada.
 */

export const USE_PRISMA = isPrismaEnabled();

export type Role = "user" | "admin";

export interface DbUser {
  id: string;
  name: string;
  email: string;
  /** Formato "salt:hash" (scrypt). Nunca exposto pela API. */
  passwordHash: string;
  plan: PlanId;
  role: Role;
  exportsThisMonth: number;
  credits: number;
  createdAt: string;
}

export interface DbProject {
  id: string;
  userId: string;
  name: string;
  mockupId?: string;
  artwork?: Artwork | null;
  stageBg?: string;
  favorite: boolean;
  updatedAt: string;
}

export interface DbExport {
  id: string;
  userId: string;
  mockupId?: string;
  format: "png" | "mp4" | "glb" | "link";
  createdAt: string;
}

export interface DbPlanLimits {
  exports: number;
  projects: number;
}

export interface DbCatalogCategory {
  id: string;
  name: string;
}

/** Customizações do catálogo geridas pelo painel administrativo. */
export interface DbCatalog {
  /** Categorias criadas no admin (somam-se às fixas do código). */
  categories: DbCatalogCategory[];
  /** Mockups criados no admin. */
  mockups: Mockup[];
  /** Alterações sobre mockups do catálogo base. */
  overrides: Array<{ id: string; patch: Mockup }>;
  /** Ids de mockups base ocultados pelo admin. */
  hidden: string[];
}

export interface DbPasswordReset {
  token: string;
  userId: string;
  createdAt: string;
  /** Validade do ticket em ISO. */
  expiresAt: string;
  /** Preenchido quando o ticket é usado (uso único). */
  usedAt?: string | null;
}

export interface DbShare {
  token: string;
  /** Autor do link (opcional: o app também permite compartilhar sem login). */
  userId?: string;
  mockupId: string;
  name: string;
  artwork: Artwork | null;
  stageBg: string;
  createdAt: string;
  /** Fim da validade em ISO; null/ausente = sem expiração. */
  expiresAt?: string | null;
}

export interface Db {
  users: DbUser[];
  projects: DbProject[];
  exports: DbExport[];
  shares: DbShare[];
  passwordResets: DbPasswordReset[];
  catalog: DbCatalog;
  /** Limites sobrescritos pelo admin (padrões ficam em server/plans.ts). */
  planConfig: Partial<Record<PlanId, DbPlanLimits>>;
  /** Mês de referência da cota mensal (YYYY-MM). */
  usageMonth: string;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "db.json");

let queue: Promise<unknown> = Promise.resolve();

/** Serializa operações de escrita para evitar corrida entre requisições. */
function withLock<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

function emptyCatalog(): DbCatalog {
  return { categories: [], mockups: [], overrides: [], hidden: [] };
}

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

function seed(): Db {
  return {
    users: [],
    projects: [],
    exports: [],
    shares: [],
    passwordResets: [],
    catalog: emptyCatalog(),
    planConfig: {},
    usageMonth: currentMonth(),
  };
}

function toIso(value: Date | string | null | undefined): string {
  if (!value) return "";
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toDbUser(row: {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  planId: string;
  role: string;
  credits: number;
  createdAt: Date;
}): DbUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    plan: row.planId === "professional" || row.planId === "enterprise" ? row.planId : "free",
    role: row.role === "admin" ? "admin" : "user",
    exportsThisMonth: 0,
    credits: row.credits,
    createdAt: toIso(row.createdAt),
  };
}

/**
 * Leitura via Prisma (PostgreSQL). Mantém a mesma forma do adaptador JSON
 * usada pelas rotas, de modo que a troca seja transparente quando
 * `DATABASE_URL` estiver configurado.
 */
async function readDbViaPrisma(): Promise<Db> {
  const [users, plans, exports, shares, projects, passwordResets, categories, mockups, usageRecords] =
    await Promise.all([
      prisma.user.findMany(),
      prisma.plan.findMany(),
      prisma.export.findMany(),
      prisma.sharedLink.findMany(),
      prisma.project.findMany(),
      prisma.passwordReset.findMany(),
      prisma.category.findMany(),
      prisma.mockup.findMany(),
      prisma.usageRecord.findMany(),
    ]);

  const planConfig: Partial<Record<PlanId, DbPlanLimits>> = {};
  for (const plan of plans) {
    planConfig[plan.id as PlanId] = { exports: plan.exportsPerMonth, projects: plan.projectsLimit };
  }

  const month = new Date().toISOString().slice(0, 7);
  const exportsByUser = new Map<string, number>();
  for (const record of usageRecords) {
    const recordMonth = toIso(record.month).slice(0, 7);
    if (recordMonth !== month) continue;
    exportsByUser.set(record.userId, record.exports);
  }

  const db: Db = {
    users: users.map((user) => {
      const dbUser = toDbUser(user);
      return { ...dbUser, exportsThisMonth: exportsByUser.get(user.id) ?? 0 };
    }),
    projects: projects.map((project) => ({
      id: project.id,
      userId: project.userId,
      name: project.name,
      mockupId: project.mockupId ?? undefined,
      artwork: null,
      stageBg: project.stageBg,
      favorite: project.favorite,
      updatedAt: toIso(project.updatedAt),
    })),
    exports: exports.map((item) => ({
      id: item.id,
      userId: item.userId,
      mockupId: item.mockupId ?? undefined,
      format: item.format as unknown as DbExport["format"],
      createdAt: toIso(item.createdAt),
    })),
    shares: shares.map((share) => ({
      token: share.token,
      userId: share.userId ?? undefined,
      mockupId: share.mockupId as string,
      name: share.name,
      artwork: (share.payload ?? null) as Artwork | null,
      stageBg: share.stageBg,
      createdAt: toIso(share.createdAt),
      expiresAt: toIso(share.expiresAt) || null,
    })),
    passwordResets: passwordResets.map((item) => ({
      token: item.token,
      userId: item.userId,
      createdAt: toIso(item.createdAt),
      expiresAt: toIso(item.expiresAt),
      usedAt: toIso(item.usedAt) || null,
    })),
    catalog: {
      categories: categories.map((category) => ({ id: category.id, name: category.name })),
      mockups: mockups as unknown as Mockup[],
      overrides: [],
      hidden: [],
    },
    planConfig,
    usageMonth: month,
  };

  return db;
}

async function writeDbViaPrisma(db: Db): Promise<void> {
  for (const user of db.users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        passwordHash: user.passwordHash,
        planId: user.plan as never,
        role: user.role as never,
        credits: user.credits,
      },
      create: {
        id: user.id,
        name: user.name,
        email: user.email,
        passwordHash: user.passwordHash,
        planId: user.plan as never,
        role: user.role as never,
        credits: user.credits,
      },
    });
  }
  for (const project of db.projects) {
    if (!project.id) continue;
    await prisma.project.upsert({
      where: { id: project.id },
      update: {
        userId: project.userId,
        name: project.name,
        mockupId: project.mockupId ?? null,
        artwork: (project.artwork ?? undefined) as never,
        stageBg: project.stageBg ?? "transparent",
        favorite: project.favorite,
      },
      create: {
        id: project.id,
        userId: project.userId,
        name: project.name,
        mockupId: project.mockupId ?? null,
        artwork: (project.artwork ?? undefined) as never,
        stageBg: project.stageBg ?? "transparent",
        favorite: project.favorite,
      },
    });
  }
  for (const item of db.exports) {
    if (!item.id) continue;
    await prisma.export.upsert({
      where: { id: item.id },
      update: {
        userId: item.userId,
        mockupId: item.mockupId ?? null,
        format: item.format as never,
        createdAt: new Date(item.createdAt),
      },
      create: {
        id: item.id,
        userId: item.userId,
        mockupId: item.mockupId ?? null,
        format: item.format as never,
        createdAt: new Date(item.createdAt),
      },
    });
  }
  for (const share of db.shares) {
    if (!share.token) continue;
    await prisma.sharedLink.upsert({
      where: { token: share.token },
      update: {
        userId: share.userId ?? null,
        mockupId: share.mockupId,
        name: share.name,
        payload: (share.artwork ?? undefined) as never,
        stageBg: share.stageBg ?? "transparent",
        expiresAt: share.expiresAt ? new Date(share.expiresAt) : null,
      },
      create: {
        token: share.token,
        userId: share.userId ?? null,
        mockupId: share.mockupId,
        name: share.name,
        payload: (share.artwork ?? undefined) as never,
        stageBg: share.stageBg ?? "transparent",
        expiresAt: share.expiresAt ? new Date(share.expiresAt) : null,
      },
    });
  }
  for (const reset of db.passwordResets) {
    if (!reset.token) continue;
    await prisma.passwordReset.upsert({
      where: { token: reset.token },
      update: { userId: reset.userId, expiresAt: new Date(reset.expiresAt), usedAt: reset.usedAt ? new Date(reset.usedAt) : null },
      create: { token: reset.token, userId: reset.userId, expiresAt: new Date(reset.expiresAt), usedAt: reset.usedAt ? new Date(reset.usedAt) : null },
    });
  }
}

async function mutateDbViaPrisma<T>(mutator: (db: Db) => T | Promise<T>): Promise<T> {
  const db = await readDbViaPrisma();
  const result = await mutator(db);
  await writeDbViaPrisma(db);
  return result;
}


async function ensureFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify(seed(), null, 2), "utf8");
  }
}

export async function readDb(): Promise<Db> {
  if (USE_PRISMA) return readDbViaPrisma();
  await ensureFile();
  const raw = await fs.readFile(DATA_FILE, "utf8");
  try {
    const parsed = JSON.parse(raw) as Partial<Db>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      exports: Array.isArray(parsed.exports) ? parsed.exports : [],
      shares: Array.isArray(parsed.shares) ? parsed.shares : [],
      passwordResets: Array.isArray(parsed.passwordResets) ? parsed.passwordResets : [],
      catalog: {
        categories: Array.isArray(parsed.catalog?.categories) ? parsed.catalog.categories : [],
        mockups: Array.isArray(parsed.catalog?.mockups) ? parsed.catalog.mockups : [],
        overrides: Array.isArray(parsed.catalog?.overrides) ? parsed.catalog.overrides : [],
        hidden: Array.isArray(parsed.catalog?.hidden) ? parsed.catalog.hidden : [],
      },
      planConfig: parsed.planConfig && typeof parsed.planConfig === "object" ? parsed.planConfig : {},
      usageMonth: typeof parsed.usageMonth === "string" && parsed.usageMonth ? parsed.usageMonth : currentMonth(),
    };
  } catch {
    return {
      users: [],
      projects: [],
      exports: [],
      shares: [],
      passwordResets: [],
      catalog: emptyCatalog(),
      planConfig: {},
      usageMonth: currentMonth(),
    };
  }
}

export async function writeDb(db: Db): Promise<void> {
  if (USE_PRISMA) {
    await writeDbViaPrisma(db);
    return;
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(db, null, 2), "utf8");
}

/** Lê, aplica a mutação e grava de forma atômica (serializada). */
export function mutateDb<T>(mutator: (db: Db) => T | Promise<T>): Promise<T> {
  if (USE_PRISMA) {
    return mutateDbViaPrisma<T>(mutator);
  }
  return withLock(async () => {
    const db = await readDb();
    const result = await mutator(db);
    await writeDb(db);
    return result;
  });
}

export function newId(prefix: string): string {
  return `${prefix}_${randomUUID()}`;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  plan: PlanId;
  role: Role;
  exportsThisMonth: number;
  credits: number;
  createdAt: string;
}

export function toPublicUser(user: DbUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    plan: user.plan,
    role: user.role,
    exportsThisMonth: user.exportsThisMonth,
    credits: user.credits,
    createdAt: user.createdAt,
  };
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
