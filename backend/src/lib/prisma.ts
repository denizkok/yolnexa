import { PrismaClient } from '@prisma/client';
import { assertSafeDatabaseUrlForRuntime, env } from '../config/env';

const isTestRuntime =
  process.env.NODE_ENV === 'test' || process.env.VITEST === 'true' || env.NODE_ENV === 'test';

assertSafeDatabaseUrlForRuntime(process.env.DATABASE_URL ?? env.DATABASE_URL, isTestRuntime);

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL ?? env.DATABASE_URL,
      },
    },
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
