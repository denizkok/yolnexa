import 'dotenv/config';
import { prisma } from '../src/lib/prisma';
import { seedDemoData } from '../src/services/demoService';

async function main() {
  console.log('YOLNEXA Intelligence V.1.0.3 — Simülasyon demo verileri yükleniyor...');
  const result = await seedDemoData();
  console.log('Demo verileri hazır:', result);
}

main()
  .catch((err) => {
    console.error('Seed işlemi sırasında hata oluştu:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
