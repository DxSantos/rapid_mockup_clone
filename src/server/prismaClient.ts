import { PrismaClient } from "@prisma/client";

/**
 * Cliente Prisma (PostgreSQL). A instância é cacheada no global para evitar
 * criar um cliente por request no runtime do servidor.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/** A persistência relacional só é usada quando DATABASE_URL está configurado. */
export function isPrismaEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL);
}
