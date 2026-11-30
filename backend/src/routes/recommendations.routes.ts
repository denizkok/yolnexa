import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { AppError, asyncHandler } from '../lib/errors';
import { updateRecommendationSchema } from '../lib/validation';

export const recommendationsRouter = Router();

recommendationsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { approvalStatus, priority, source, search } = req.query;

    const where: Record<string, unknown> = {};
    if (typeof approvalStatus === 'string' && approvalStatus !== 'ALL') {
      where.approvalStatus = approvalStatus;
    }
    if (typeof priority === 'string' && priority !== 'ALL') {
      where.priority = priority;
    }
    if (typeof source === 'string' && source !== 'ALL') {
      where.source = source;
    }
    if (typeof search === 'string' && search.trim().length > 0) {
      const q = search.trim();
      where.OR = [
        { riskExplanation: { contains: q } },
        { recommendedAction: { contains: q } },
        { shipment: { shipmentCode: { contains: q } } },
        { shipment: { originCity: { contains: q } } },
        { shipment: { destinationCity: { contains: q } } },
      ];
    }

    const recommendations = await prisma.aIRecommendation.findMany({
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
            expectedDelayMinutes: true,
            status: true,
            isSimulated: true,
          },
        },
        riskAnalysis: {
          select: {
            id: true,
            riskScore: true,
            riskCategory: true,
            expectedDelayMinutes: true,
            calculatedAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    res.json({
      success: true,
      data: recommendations,
    });
  })
);

recommendationsRouter.patch(
  '/:id/status',
  asyncHandler(async (req, res) => {
    const parsed = updateRecommendationSchema.parse(req.body);
    const existing = await prisma.aIRecommendation.findUnique({ where: { id: req.params.id } });

    if (!existing) {
      throw new AppError('Operasyon önerisi bulunamadı.', 404, 'RECOMMENDATION_NOT_FOUND');
    }

    const updated = await prisma.aIRecommendation.update({
      where: { id: existing.id },
      data: {
        approvalStatus: parsed.approvalStatus,
        operatorNote:
          parsed.operatorNote !== undefined ? parsed.operatorNote : existing.operatorNote,
        reviewedAt: parsed.approvalStatus === 'PENDING' ? null : new Date(),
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
