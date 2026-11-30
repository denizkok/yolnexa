import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { asyncHandler } from '../lib/errors';
import {
  riskSimulationSchema,
  updateRiskConfigSchema,
  type ShipmentStatus,
  type TrafficCondition,
  type VehicleCondition,
  type WeatherCondition,
} from '../lib/validation';
import {
  calculateDeterministicRisk,
  DEFAULT_RISK_CONFIG,
  getRiskConfig,
  RISK_ENGINE_VERSION,
  type RiskConfigParams,
} from '../services/riskEngine';
import { syncOperationalAlerts } from '../services/alertService';

export const riskRouter = Router();

async function recalculateAllActiveShipments(config: RiskConfigParams): Promise<number> {
  const shipments = await prisma.shipment.findMany({
    where: {
      status: { notIn: ['DELIVERED', 'CANCELLED'] },
    },
    include: { vehicle: true, driver: true },
  });

  for (const s of shipments) {
    const effectiveContinuousDrivingMin =
      s.driverContinuousDrivingMin ?? s.driver.currentContinuousDrivingMin;

    const risk = calculateDeterministicRisk(
      {
        remainingDistanceKm: s.remainingDistanceKm,
        averageSpeedKmh: s.averageSpeedKmh,
        trafficCondition: s.trafficCondition as TrafficCondition,
        weatherCondition: s.weatherCondition as WeatherCondition,
        vehicleHasBreakdown: s.vehicle.hasBreakdown,
        vehicleCondition: s.vehicle.condition as VehicleCondition,
        plannedDeparture: s.plannedDeparture,
        plannedDelivery: s.plannedDelivery,
        historicalRouteDelayMin: s.historicalRouteDelayMin,
        driverContinuousDrivingMin: effectiveContinuousDrivingMin,
        status: s.status as ShipmentStatus,
      },
      config
    );

    const nextStatus =
      s.status === 'PLANNED' && risk.deliveryDelayStatus !== 'DELAYED'
        ? ('PLANNED' as ShipmentStatus)
        : risk.suggestedStatus;

    await prisma.$transaction([
      prisma.shipment.update({
        where: { id: s.id },
        data: {
          estimatedArrival: risk.estimatedArrival,
          expectedDelayMinutes: risk.expectedDelayMinutes,
          riskScore: risk.riskScore,
          riskLevel: risk.riskCategory,
          primaryDelayFactor: risk.primaryDelayFactor,
          status: nextStatus,
        },
      }),
      prisma.riskAnalysis.create({
        data: {
          shipmentId: s.id,
          remainingDistanceKm: s.remainingDistanceKm,
          averageSpeedKmh: s.averageSpeedKmh,
          effectiveSpeedKmh: risk.effectiveSpeedKmh,
          trafficCondition: s.trafficCondition,
          weatherCondition: s.weatherCondition,
          vehicleHasBreakdown: s.vehicle.hasBreakdown,
          historicalRouteDelayMin: s.historicalRouteDelayMin,
          driverContinuousDrivingMin: effectiveContinuousDrivingMin ?? null,
          mandatoryBreakMinutes: risk.mandatoryBreakMinutes,
          requiredBreakCount: risk.requiredBreakCount,
          estimatedTravelMinutes: risk.estimatedTravelMinutes,
          estimatedArrival: risk.estimatedArrival,
          expectedDelayMinutes: risk.expectedDelayMinutes,
          riskScore: risk.riskScore,
          riskCategory: risk.riskCategory,
          primaryDelayFactor: risk.primaryDelayFactor,
          factorBreakdownJson: JSON.stringify(risk.factorBreakdown),
          calculationMethod: RISK_ENGINE_VERSION,
          isSimulated: s.isSimulated,
        },
      }),
    ]);

    await syncOperationalAlerts({
      shipmentId: s.id,
      shipmentCode: s.shipmentCode,
      originCity: s.originCity,
      destinationCity: s.destinationCity,
      plannedDelivery: s.plannedDelivery,
      weatherCondition: s.weatherCondition as WeatherCondition,
      vehicleHasBreakdown: s.vehicle.hasBreakdown,
      vehicleCondition: s.vehicle.condition as VehicleCondition,
      vehicleBreakdownDetails: s.vehicle.breakdownDetails,
      status: nextStatus,
      isSimulated: s.isSimulated,
      risk,
    });
  }

  return shipments.length;
}

riskRouter.get(
  '/config',
  asyncHandler(async (_req, res) => {
    const config = await getRiskConfig();
    res.json({
      success: true,
      data: {
        config,
        defaults: DEFAULT_RISK_CONFIG,
        parameterDisclaimer:
          'Risk eşikleri (0–29 Düşük, 30–59 Orta, 60–100 Yüksek) ve faktör ağırlıkları bilimsel olarak doğrulanmış sabitler değildir; operasyonel prototip ve kurumsal kalibrasyon için yapılandırılabilir başlangıç parametreleridir.',
      },
    });
  })
);

riskRouter.put(
  '/config',
  asyncHandler(async (req, res) => {
    const { recalculateAll = true, ...rawConfig } = req.body ?? {};
    const parsed = updateRiskConfigSchema.parse(rawConfig);

    const updated = await prisma.riskConfig.upsert({
      where: { id: 'default' },
      update: parsed,
      create: { id: 'default', ...parsed },
    });

    const configParams: RiskConfigParams = {
      lowRiskMax: updated.lowRiskMax,
      mediumRiskMax: updated.mediumRiskMax,
      weightDelay: updated.weightDelay,
      weightTraffic: updated.weightTraffic,
      weightWeather: updated.weightWeather,
      weightBreakdown: updated.weightBreakdown,
      weightHistorical: updated.weightHistorical,
    };

    let recalculatedCount = 0;
    if (recalculateAll) {
      recalculatedCount = await recalculateAllActiveShipments(configParams);
    }

    res.json({
      success: true,
      data: {
        config: configParams,
        recalculatedCount,
      },
    });
  })
);

riskRouter.post(
  '/config/reset',
  asyncHandler(async (_req, res) => {
    const updated = await prisma.riskConfig.upsert({
      where: { id: 'default' },
      update: DEFAULT_RISK_CONFIG,
      create: { id: 'default', ...DEFAULT_RISK_CONFIG },
    });

    const configParams: RiskConfigParams = {
      lowRiskMax: updated.lowRiskMax,
      mediumRiskMax: updated.mediumRiskMax,
      weightDelay: updated.weightDelay,
      weightTraffic: updated.weightTraffic,
      weightWeather: updated.weightWeather,
      weightBreakdown: updated.weightBreakdown,
      weightHistorical: updated.weightHistorical,
    };

    const recalculatedCount = await recalculateAllActiveShipments(configParams);

    res.json({
      success: true,
      data: {
        config: configParams,
        recalculatedCount,
      },
    });
  })
);

riskRouter.post(
  '/simulate',
  asyncHandler(async (req, res) => {
    const parsed = riskSimulationSchema.parse(req.body);
    const config = await getRiskConfig();
    const result = calculateDeterministicRisk(parsed, config);

    res.json({
      success: true,
      data: result,
    });
  })
);

riskRouter.get(
  '/analyses',
  asyncHandler(async (req, res) => {
    const limitParam = Number(req.query.limit ?? 30);
    const take = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 30;
    const category = typeof req.query.riskCategory === 'string' ? req.query.riskCategory : 'ALL';

    const analyses = await prisma.riskAnalysis.findMany({
      where: category !== 'ALL' ? { riskCategory: category } : undefined,
      include: {
        shipment: {
          select: {
            id: true,
            shipmentCode: true,
            originCity: true,
            destinationCity: true,
            status: true,
            isSimulated: true,
          },
        },
      },
      orderBy: { calculatedAt: 'desc' },
      take,
    });

    res.json({
      success: true,
      data: analyses,
    });
  })
);
