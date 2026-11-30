import fs from 'fs';
import { describe, it, expect, afterAll } from 'vitest';
import { prisma } from '../lib/prisma';
import { assertSafeDatabaseUrlForRuntime, env } from '../config/env';
import { DEV_DB_PATH, TEST_DB_PATH } from './setup/testDbConfig';

describe('Test Veritabanı İzolasyonu (test.db vs dev.db)', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('SQLite PRAGMA database_list üzerinden Prisma bağlantısının dev.db değil test.db olduğunu doğrular', async () => {
    expect(env.NODE_ENV).toBe('test');
    expect(env.DATABASE_URL.toLowerCase()).toContain('test.db');
    expect(env.DATABASE_URL.toLowerCase()).not.toContain('dev.db');

    const rows = await prisma.$queryRawUnsafe<Array<{ seq: number; name: string; file: string }>>(
      'PRAGMA database_list;'
    );
    const mainDb = rows.find((r) => r.name === 'main');
    expect(mainDb).toBeDefined();

    const normalizedActiveFile = (mainDb?.file ?? '').replace(/\\/g, '/').toLowerCase();
    const normalizedTestDb = TEST_DB_PATH.replace(/\\/g, '/').toLowerCase();
    const normalizedDevDb = DEV_DB_PATH.replace(/\\/g, '/').toLowerCase();

    expect(normalizedActiveFile).toBe(normalizedTestDb);
    expect(normalizedActiveFile).not.toBe(normalizedDevDb);
  });

  it('test ortamında yanlışlıkla dev.db verilmeye çalışıldığında güvenlik engeli fırlatır', () => {
    expect(() => assertSafeDatabaseUrlForRuntime('file:./dev.db', true)).toThrow(/GÜVENLİK ENGELİ/);
    expect(() =>
      assertSafeDatabaseUrlForRuntime('file:C:/project/prisma/dev.db', true)
    ).toThrow(/GÜVENLİK ENGELİ/);
    expect(() =>
      assertSafeDatabaseUrlForRuntime('file:C:/project/prisma/test.db', true)
    ).not.toThrow();
  });

  it('test.db üzerinde yazma işlemi yapılırken mevcut dev.db dosyası değiştirilmez', async () => {
    const devExists = fs.existsSync(DEV_DB_PATH);
    const beforeMtime = devExists ? fs.statSync(DEV_DB_PATH).mtimeMs : null;

    await prisma.riskConfig.upsert({
      where: { id: 'default' },
      update: { lowRiskMax: 29 },
      create: {
        id: 'default',
        lowRiskMax: 29,
        mediumRiskMax: 59,
        weightDelay: 0.35,
        weightTraffic: 0.2,
        weightWeather: 0.18,
        weightBreakdown: 0.17,
        weightHistorical: 0.1,
      },
    });

    if (devExists && beforeMtime !== null) {
      const afterMtime = fs.statSync(DEV_DB_PATH).mtimeMs;
      expect(afterMtime).toBe(beforeMtime);
    }
  });
});
