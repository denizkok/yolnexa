import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../lib/errors';

export const reportsRouter = Router();

const DELAY_FACTOR_LABELS: Record<string, string> = {
  NONE: 'Gecikme Yok',
  TRAFFIC: 'Trafik Yoğunluğu',
  WEATHER: 'Hava Koşulları',
  VEHICLE_BREAKDOWN: 'Araç Arızası',
  HISTORICAL_ROUTE: 'Tarihsel Rota Gecikmesi',
  SCHEDULE_PRESSURE: 'Zaman Planı Baskısı',
  DRIVER_BREAK_COMPLIANCE: 'Sürücü Zorunlu Mola / Takograf',
  MULTIPLE_FACTORS: 'Çoklu Risk Faktörü',
};

function buildReportWhere(query: Record<string, unknown>) {
  const where: Record<string, unknown> = {};

  if (typeof query.riskLevel === 'string' && query.riskLevel !== 'ALL') {
    where.riskLevel = query.riskLevel;
  }

  if (query.source === 'SIMULATED') {
    where.isSimulated = true;
  } else if (query.source === 'USER') {
    where.isSimulated = false;
  }

  const dateFilter: Record<string, Date> = {};
  if (typeof query.startDate === 'string' && query.startDate.trim().length > 0) {
    const start = new Date(query.startDate);
    if (!Number.isNaN(start.getTime())) {
      start.setHours(0, 0, 0, 0);
      dateFilter.gte = start;
    }
  }
  if (typeof query.endDate === 'string' && query.endDate.trim().length > 0) {
    const end = new Date(query.endDate);
    if (!Number.isNaN(end.getTime())) {
      end.setHours(23, 59, 59, 999);
      dateFilter.lte = end;
    }
  }
  if (Object.keys(dateFilter).length > 0) {
    where.plannedDelivery = dateFilter;
  }

  return where;
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

reportsRouter.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const where = buildReportWhere(req.query as Record<string, unknown>);

    const shipments = await prisma.shipment.findMany({
      where,
      include: {
        vehicle: { select: { plateNumber: true, model: true, hasBreakdown: true } },
        driver: { select: { fullName: true, employeeCode: true } },
      },
      orderBy: { plannedDelivery: 'asc' },
    });

    const totalShipments = shipments.length;
    const delayedShipments = shipments.filter(
      (s) => s.status === 'DELAYED' || s.expectedDelayMinutes > 0
    );
    const nonCancelled = shipments.filter((s) => s.status !== 'CANCELLED');
    const onTimeShipments = nonCancelled.filter(
      (s) => s.status !== 'DELAYED' && s.expectedDelayMinutes === 0
    );

    const onTimeDeliveryRatio =
      nonCancelled.length > 0
        ? Math.round((onTimeShipments.length / nonCancelled.length) * 1000) / 10
        : 0;

    const averageDelayMinutes =
      totalShipments > 0
        ? Math.round(
            shipments.reduce((acc, s) => acc + s.expectedDelayMinutes, 0) / totalShipments
          )
        : 0;

    const averageRiskScore =
      totalShipments > 0
        ? Math.round(shipments.reduce((acc, s) => acc + s.riskScore, 0) / totalShipments)
        : 0;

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

    const causeCounts = new Map<string, { count: number; totalDelay: number }>();
    for (const s of shipments) {
      if (s.primaryDelayFactor && s.primaryDelayFactor !== 'NONE') {
        const cur = causeCounts.get(s.primaryDelayFactor) ?? { count: 0, totalDelay: 0 };
        cur.count += 1;
        cur.totalDelay += s.expectedDelayMinutes;
        causeCounts.set(s.primaryDelayFactor, cur);
      }
    }

    const delayCauseDistribution = Array.from(causeCounts.entries())
      .map(([code, stat]) => ({
        code,
        label: DELAY_FACTOR_LABELS[code] ?? code,
        count: stat.count,
        avgDelayMinutes: Math.round(stat.totalDelay / stat.count),
      }))
      .sort((a, b) => b.count - a.count);

    // Güzergâh bazlı performans trendleri (gerçek veritabanı sevkiyatlarından)
    const performanceTrends = shipments.map((s) => ({
      shipmentCode: s.shipmentCode,
      route: `${s.originCity} → ${s.destinationCity}`,
      plannedDelivery: s.plannedDelivery.toISOString(),
      riskScore: s.riskScore,
      expectedDelayMinutes: s.expectedDelayMinutes,
      status: s.status,
      riskLevel: s.riskLevel,
      isSimulated: s.isSimulated,
    }));

    res.json({
      success: true,
      data: {
        summary: {
          totalShipments,
          delayedShipmentCount: delayedShipments.length,
          onTimeShipmentCount: onTimeShipments.length,
          onTimeDeliveryRatio,
          averageDelayMinutes,
          averageRiskScore,
          simulatedCount: shipments.filter((s) => s.isSimulated).length,
          userCount: shipments.filter((s) => !s.isSimulated).length,
        },
        riskDistribution,
        delayCauseDistribution,
        performanceTrends,
        shipments,
      },
    });
  })
);

reportsRouter.get(
  '/export.csv',
  asyncHandler(async (req, res) => {
    const where = buildReportWhere(req.query as Record<string, unknown>);

    const shipments = await prisma.shipment.findMany({
      where,
      include: {
        vehicle: true,
        driver: true,
      },
      orderBy: { shipmentCode: 'asc' },
    });

    const headers = [
      'Sevkiyat Kodu',
      'Veri Kaynagi',
      'Cikis Sehri',
      'Varis Sehri',
      'Guncel Konum',
      'Planlanan Cikis',
      'Planlanan Teslimat',
      'Tahmini Varis',
      'Kalan Mesafe (km)',
      'Ortalama Hiz (km/s)',
      'Trafik',
      'Hava Durumu',
      'Arac Plaka',
      'Arac Ariza',
      'Surucu',
      'Durum',
      'Tahmini Gecikme (dk)',
      'Risk Puani',
      'Risk Kategorisi',
      'Birincil Gecikme Nedeni',
    ];

    const rows = shipments.map((s) => [
      s.shipmentCode,
      s.isSimulated ? 'Simulasyon Verisi' : 'Kullanici Kaydi',
      s.originCity,
      s.destinationCity,
      s.currentLocation,
      s.plannedDeparture.toISOString(),
      s.plannedDelivery.toISOString(),
      s.estimatedArrival.toISOString(),
      s.remainingDistanceKm,
      s.averageSpeedKmh,
      s.trafficCondition,
      s.weatherCondition,
      s.vehicle.plateNumber,
      s.vehicle.hasBreakdown ? 'Evet' : 'Hayir',
      s.driver.fullName,
      s.status,
      s.expectedDelayMinutes,
      s.riskScore,
      s.riskLevel,
      DELAY_FACTOR_LABELS[s.primaryDelayFactor] ?? s.primaryDelayFactor,
    ]);

    // UTF-8 BOM ile Windows Excel Türkçe karakter uyumluluğu
    const csvLines = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ];
    const csvContent = `\uFEFF${csvLines.join('\r\n')}`;

    const filename = `rotaguard-rapor-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  })
);
