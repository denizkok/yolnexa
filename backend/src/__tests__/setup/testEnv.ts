import { TEST_DATABASE_URL } from './testDbConfig';

// Tüm modüller (env.ts, prisma.ts) içe aktarılmadan önce test veritabanı ortamını zorla ata
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.N8N_WEBHOOK_URL = '';
process.env.N8N_API_KEY = '';
process.env.N8N_HEALTH_URL = '';
