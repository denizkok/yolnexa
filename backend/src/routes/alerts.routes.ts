import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { AppError, asyncHandler } from '../lib/errors';
import { reviewAlertSchema } from '../lib/validation';

export const alertsRouter = Router();

alertsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { isReviewed, severity, alertType, search } = req.query;

    const where: Record<string, unknown> = {};
    if (isReviewed === 'true') {
      where.isReviewed = true;
    } else if (isReviewed === 'false') {
      where.isReviewed = false;
    }
    if (typeof severity === 'string' && severity !== 'ALL') {
      where.severity = severity;
    }
    if (typeof alertType === 'string' && alertType !== 'ALL') {
      where.alertType = alertType;
    }
    if (typeof search === 'string' && search.trim().length > 0) {
      const q = search.trim();
      where.OR = [
        { title: { contains: q } },
        { message: { contains: q } },
        { shipment: { shipmentCode: { contains: q } } },
        { shipment: { originCity: { contains: q } } },
        { shipment: { destinationCity: { contains: q } } },
      ];
    }

    const [alerts, totalCount, unreviewedCount, criticalUnreviewedCount] = await Promise.all([
      prisma.operationalAlert.findMany({
        where,
        include: {
          shipment: {
            select: {
              id: true,
              shipmentCode: true,
              originCity: true,
              destinationCity: true,
              riskScore: true,
              riskLevel: true,
              status: true,
              isSimulated: true,
            },
          },
        },
        orderBy: [{ isReviewed: 'asc' }, { createdAt: 'desc' }],
        take: 150,
      }),
      prisma.operationalAlert.count(),
      prisma.operationalAlert.count({ where: { isReviewed: false } }),
      prisma.operationalAlert.count({ where: { isReviewed: false, severity: 'CRITICAL' } }),
    ]);

    res.json({
      success: true,
      data: {
        alerts,
        summary: {
          totalCount,
          unreviewedCount,
          reviewedCount: totalCount - unreviewedCount,
          criticalUnreviewedCount,
        },
      },
    });
  })
);

alertsRouter.patch(
  '/review-all',
  asyncHandler(async (req, res) => {
    const reviewedBy =
      typeof req.body?.reviewedBy === 'string' && req.body.reviewedBy.trim().length > 0
        ? req.body.reviewedBy.trim()
        : 'Operasyon Yöneticisi';

    const result = await prisma.operationalAlert.updateMany({
      where: { isReviewed: false },
      data: {
        isReviewed: true,
        reviewedAt: new Date(),
        reviewedBy,
        reviewNote: 'Toplu inceleme ile kapatıldı.',
      },
    });

    res.json({
      success: true,
      data: {
        updatedCount: result.count,
      },
    });
  })
);

alertsRouter.patch(
  '/:id/review',
  asyncHandler(async (req, res) => {
    const parsed = reviewAlertSchema.parse(req.body ?? {});

    const existing = await prisma.operationalAlert.findUnique({
      where: { id: req.params.id },
    });

    if (!existing) {
      throw new AppError('Operasyonel uyarı kaydı bulunamadı.', 404, 'ALERT_NOT_FOUND');
    }

    const updated = await prisma.operationalAlert.update({
      where: { id: existing.id },
      data: {
        isReviewed: parsed.isReviewed,
        reviewedAt: parsed.isReviewed ? new Date() : null,
        reviewedBy: parsed.isReviewed ? parsed.reviewedBy || 'Operasyon Yöneticisi' : null,
        reviewNote: parsed.isReviewed ? parsed.reviewNote ?? existing.reviewNote : null,
      },
      include: {
        shipment: {
          select: {
            id: true,
            shipmentCode: true,
            originCity: true,
            destinationCity: true,
            riskScore: true,
            riskLevel: true,
          },
        },
      },
    });

    res.json({
      success: true,
      data: updated,
    });
  })
);
