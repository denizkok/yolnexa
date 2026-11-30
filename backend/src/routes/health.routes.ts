import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../lib/errors';
import { checkN8nHealth } from '../services/n8nService';
import { APP_VERSION } from '../config/env';

export const healthRouter = Router();

healthRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatencyMs = Date.now() - dbStart;

    const [n8n, totalShipments, unreviewedAlerts, totalRecommendations, simulatedCount] =
      await Promise.all([
        checkN8nHealth(),
        prisma.shipment.count(),
        prisma.operationalAlert.count({ where: { isReviewed: false } }),
        prisma.aIRecommendation.count(),
        prisma.shipment.count({ where: { isSimulated: true } }),
      ]);

    res.json({
      success: true,
      data: {
        status: 'ok',
        product: 'YOLNEXA Intelligence',
        version: APP_VERSION,
        timestamp: new Date().toISOString(),
        database: {
          connected: true,
          provider: 'SQLite (Prisma ORM)',
          latencyMs: dbLatencyMs,
        },
        n8n,
        counts: {
          shipments: totalShipments,
          simulatedShipments: simulatedCount,
          userShipments: totalShipments - simulatedCount,
          unreviewedAlerts,
          recommendations: totalRecommendations,
        },
      },
    });
  })
);
