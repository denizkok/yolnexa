import { createApp } from './app';
import { env, APP_VERSION } from './config/env';
import { prisma } from './lib/prisma';

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(
    `[YOLNEXA Intelligence ${APP_VERSION}] Backend API http://localhost:${env.PORT} adresinde çalışıyor.`
  );
  console.log(
    `[YOLNEXA Intelligence] n8n Webhook: ${env.N8N_WEBHOOK_URL ? 'Yapılandırıldı' : 'Yapılandırılmadı (Deterministik motor aktif)'}`
  );
});

async function shutdown(signal: string) {
  console.log(`\n[YOLNEXA Intelligence] ${signal} alındı, sunucu güvenli şekilde kapatılıyor...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
