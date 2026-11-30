import path from 'path';

export const BACKEND_ROOT = path.resolve(__dirname, '../../..');
export const PRISMA_DIR = path.join(BACKEND_ROOT, 'prisma');
export const TEST_DB_PATH = path.join(PRISMA_DIR, 'test.db');
export const DEV_DB_PATH = path.join(PRISMA_DIR, 'dev.db');
export const TEST_DATABASE_URL = `file:${TEST_DB_PATH.replace(/\\/g, '/')}`;
