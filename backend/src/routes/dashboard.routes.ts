import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../lib/errors';
import { checkN8nHealth } from '../services/n8nService';

export const dashboardRouter = Router();

const DELAY_FACTOR_LABELS: Record<string, string> = {
  TRAFFIC: 'Trafik Yoğunluğu',
  WEATHER: 'Olumsuz Hava Koşulları',
  VEHICLE_BREAKDOWN: 'Araç Arızası / Teknik',
  HISTORICAL_ROUTE: 'Tarihsel Rota Darboğazı',
  SCHEDULE_PRESSURE: 'Planlama / Süre Baskısı',
  DRIVER_BREAK_COMPLIANCE: 'Sürücü Zorunlu Mola / Takograf',
  MULTIPLE_FACTORS: 'Çoklu Risk Faktörü',
};

const STATUS_LABELS: Record<string, string> = {
  PLANNED: 'Planlandı',
  IN_TRANSIT: 'Yolda',
  AT_RISK: 'Risk Altında',
  DELAYED: 'Gecikiyor',
  DELIVERED: 'Teslim Edildi',
  CANCELLED: 'İptal',
};

dashboardRouter.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [shipments, recentAlerts, recentRecommendations, unreviewedAlertsCount, n8nStatus] =
      await Promise.all([
        prisma.shipment.findMany({
          include: {
            vehicle: true,
            driver: true,
          },
          orderBy: { riskScore: 'desc' },
        }),
        prisma.operationalAlert.findMany({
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
          orderBy: [{ isReviewed: 'asc' }, { createdAt: 'desc' }],
          take: 6,
        }),
        prisma.aIRecommendation.findMany({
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
          orderBy: { createdAt: 'desc' },
          take: 5,
        }),
        prisma.operationalAlert.count({ where: { isReviewed: false } }),
        checkN8nHealth(),
      ]);

    const totalShipments = shipments.length;
    const activeShipments = shipments.filter(
      (s) => s.status !== 'DELIVERED' && s.status !== 'CANCELLED'
    );
    const nonCancelled = shipments.filter((s) => s.status !== 'CANCELLED');
    const delayedShipments = shipments.filter(
      (s) => s.status === 'DELAYED' || s.expectedDelayMinutes > 0
    );
    const highRiskShipments = shipments.filter((s) => s.riskLevel === 'HIGH');
    const onTimeShipments = nonCancelled.filter(
      (s) => s.status !== 'DELAYED' && s.expectedDelayMinutes === 0
    );

    const onTimeDeliveryRate =
      nonCancelled.length > 0
        ? Math.round((onTimeShipments.length / nonCancelled.length) * 1000) / 10
        : 0;

    const totalDelayMinutes = activeShipments.reduce((acc, s) => acc + s.expectedDelayMinutes, 0);
    const averageEstimatedDelayMin =
      activeShipments.length > 0 ? Math.round(totalDelayMinutes / activeShipments.length) : 0;

    const simulatedCount = shipments.filter((s) => s.isSimulated).length;
    const userCount = totalShipments - simulatedCount;

    // Risk dağılımı
    const riskDistribution = [
      {
        level: 'LOW',
        label: 'Düşük Risk',
        count: shipments.filter((s) => s.riskLevel === 'LOW').length,
      },
      {
        level: 'MEDIUM',
        label: 'Orta Risk',
        count: shipments.filter((s) => s.riskLevel === 'MEDIUM').length,
      },
      {
        level: 'HIGH',
        label: 'Yüksek Risk',
        count: shipments.filter((s) => s.riskLevel === 'HIGH').length,
      },
    ];

    // Gecikme nedenleri dağılımı
    const causeMap = new Map<string, number>();
    for (const s of shipments) {
      if (s.primaryDelayFactor && s.primaryDelayFactor !== 'NONE') {
        causeMap.set(s.primaryDelayFactor, (causeMap.get(s.primaryDelayFactor) ?? 0) + 1);
      }
    }
    const delayCauses = Array.from(causeMap.entries())
      .map(([code, count]) => ({
        code,
        label: DELAY_FACTOR_LABELS[code] ?? code,
        count,
      }))
      .sort((a, b) => b.count - a.count);

    // Sevkiyat performans grafiği: durum bazlı dağılım ve ortalama risk/gecikme
    const statusOrder = ['IN_TRANSIT', 'AT_RISK', 'DELAYED', 'PLANNED', 'DELIVERED'];
    const performanceByStatus = statusOrder.map((statusCode) => {
      const group = shipments.filter((s) => s.status === statusCode);
      const avgRisk =
        group.length > 0
          ? Math.round(group.reduce((acc, s) => acc + s.riskScore, 0) / group.length)
          : 0;
      const avgDelay =
        group.length > 0
          ? Math.round(group.reduce((acc, s) => acc + s.expectedDelayMinutes, 0) / group.length)
          : 0;
      return {
        status: statusCode,
        label: STATUS_LABELS[statusCode] ?? statusCode,
        count: group.length,
        avgRiskScore: avgRisk,
        avgDelayMinutes: avgDelay,
      };
    });

    // En yüksek riskli ilk 6 sevkiyat özeti
    const topRiskShipments = activeShipments
      .sort((a, b) => b.riskScore - a.riskScore)
      .slice(0, 6)
      .map((s) => ({
        id: s.id,
        shipmentCode: s.shipmentCode,
        originCity: s.originCity,
        destinationCity: s.destinationCity,
        riskScore: s.riskScore,
        riskLevel: s.riskLevel,
        expectedDelayMinutes: s.expectedDelayMinutes,
        status: s.status,
        primaryDelayFactor: s.primaryDelayFactor,
        isSimulated: s.isSimulated,
      }));

    res.json({
      success: true,
      data: {
        kpis: {
          totalShipments,
          activeShipmentsCount: activeShipments.length,
          onTimeDeliveryRate,
          highRiskShipmentsCount: highRiskShipments.length,
          delayedShipmentsCount: delayedShipments.length,
          averageEstimatedDelayMin,
          unreviewedAlertsCount,
          simulatedShipmentsCount: simulatedCount,
          userShipmentsCount: userCount,
        },
        riskDistribution,
        delayCauses,
        performanceByStatus,
        topRiskShipments,
        recentAlerts,
        recentRecommendations,
        n8nStatus,
      },
    });
  })
);
