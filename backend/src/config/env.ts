import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

const isTestRuntime = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';

// Test ortamında backend/.env içindeki dev.db bağlantı dizesinin test veritabanını ezmesini engelle
if (!isTestRuntime) {
  dotenv.config({ path: path.resolve(process.cwd(), '.env') });
  dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
}

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    FRONTEND_ORIGIN: z.string().default('http://localhost:5173'),
    DATABASE_URL: z.string().min(1).default('file:./dev.db'),
    N8N_WEBHOOK_URL: z.string().trim().optional().default(''),
    N8N_API_KEY: z.string().trim().optional().default(''),
    N8N_HEALTH_URL: z.string().trim().optional().default(''),
    N8N_TIMEOUT_MS: z.coerce.number().int().min(2000).max(120000).default(25000),
    RISK_LOW_MAX: z.coerce.number().int().min(5).max(50).default(29),
    RISK_MEDIUM_MAX: z.coerce.number().int().min(30).max(90).default(59),
  })
  .refine((data) => data.RISK_LOW_MAX < data.RISK_MEDIUM_MAX, {
    message: 'RISK_LOW_MAX değeri RISK_MEDIUM_MAX değerinden küçük olmalıdır.',
    path: ['RISK_LOW_MAX'],
  });

export function assertSafeDatabaseUrlForRuntime(databaseUrl: string, testMode: boolean): void {
  if (!testMode) return;
  const normalized = databaseUrl.replace(/\\/g, '/').toLowerCase();
  if (normalized.includes('dev.db') || !normalized.endsWith('test.db')) {
    throw new Error(
      `GÜVENLİK ENGELİ: Test ortamında geliştirme veritabanı (dev.db) kullanılamaz. Beklenen: izole test.db, alınan: "${databaseUrl}"`
    );
  }
}

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Geçersiz ortam değişkenleri:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

assertSafeDatabaseUrlForRuntime(
  parsed.data.DATABASE_URL,
  isTestRuntime || parsed.data.NODE_ENV === 'test'
);

export const env = parsed.data;
export const APP_VERSION = 'V.1.0.3';
