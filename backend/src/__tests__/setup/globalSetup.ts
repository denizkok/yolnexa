import fs from 'fs';
import { spawnSync } from 'child_process';
import { BACKEND_ROOT, TEST_DATABASE_URL, TEST_DB_PATH } from './testDbConfig';

function removeTestDbArtifacts(): void {
  const suffixes = ['', '-journal', '-wal', '-shm'];
  for (const suffix of suffixes) {
    const filePath = `${TEST_DB_PATH}${suffix}`;
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // Windows üzerinde geçici dosya kilidi varsa temizlik hata fırlatmadan atlanır
      }
    }
  }
}

export default async function globalSetup() {
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.N8N_WEBHOOK_URL = '';

  // 1. Önceki çalıştırmadan kalma test.db dosyasını temizle
  removeTestDbArtifacts();

  // 2. Prisma migrasyonlarını izole test.db üzerine uygula (DEP0190 uyarısı olmadan)
  const isWin = process.platform === 'win32';
  const result = isWin
    ? spawnSync('cmd.exe', ['/d', '/s', '/c', 'npx.cmd prisma migrate deploy'], {
        cwd: BACKEND_ROOT,
        env: {
          ...process.env,
          NODE_ENV: 'test',
          DATABASE_URL: TEST_DATABASE_URL,
        },
        encoding: 'utf8',
      })
    : spawnSync('npx', ['prisma', 'migrate', 'deploy'], {
        cwd: BACKEND_ROOT,
        env: {
          ...process.env,
          NODE_ENV: 'test',
          DATABASE_URL: TEST_DATABASE_URL,
        },
        encoding: 'utf8',
      });

  if (result.status !== 0) {
    throw new Error(
      `Test veritabanı (test.db) migrasyonu başarısız oldu:\n${result.stdout}\n${result.stderr}`
    );
  }

  // 3. Testler tamamlandıktan sonra test.db dosyasını güvenli biçimde temizle
  return async () => {
    removeTestDbArtifacts();
  };
}
