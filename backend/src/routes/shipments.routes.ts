import crypto from 'crypto';
import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { AppError, asyncHandler } from '../lib/errors';
import {
  createDriverSchema,
  createShipmentSchema,
  createVehicleSchema,
  updateShipmentSchema,
  type ShipmentStatus,
  type TrafficCondition,
  type VehicleCondition,
  type WeatherCondition,
} from '../lib/validation';
import {
  calculateDeterministicRisk,
  getRiskConfig,
  RISK_ENGINE_VERSION,
} from '../services/riskEngine';
import { syncOperationalAlerts } from '../services/alertService';
import { requestGeminiAnalysisViaN8n } from '../services/n8nService';
import { APP_VERSION } from '../config/env';

export const shipmentsRouter = Router();

async function generateShipmentCode(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.shipment.count();
  let seq = 2001 + count;
  while (true) {
    const candidate = `RG-${year}-${seq}`;
    const exists = await prisma.shipment.findUnique({ where: { shipmentCode: candidate } });
    if (!exists) return candidate;
    seq++;
  }
}

shipmentsRouter.get(
  '/resources',
  asyncHandler(async (_req, res) => {
    const [vehicles, drivers] = await Promise.all([
      prisma.vehicle.findMany({ orderBy: { plateNumber: 'asc' } }),
      prisma.driver.findMany({ orderBy: { fullName: 'asc' } }),
    ]);

    res.json({
      success: true,
      data: { vehicles, drivers },
    });
  })
);

shipmentsRouter.post(
  '/vehicles',
  asyncHandler(async (req, res) => {
    const parsed = createVehicleSchema.parse(req.body);
    const vehicle = await prisma.vehicle.create({
      data: {
        ...parsed,
        condition: parsed.hasBreakdown ? 'BREAKDOWN' : parsed.condition,
        isSimulated: false,
      },
    });
    res.status(201).json({ success: true, data: vehicle });
  })
);

shipmentsRouter.post(
  '/drivers',
  asyncHandler(async (req, res) => {
    const parsed = createDriverSchema.parse(req.body);
    const driver = await prisma.driver.create({
      data: {
        ...parsed,
        isSimulated: false,
      },
    });
    res.status(201).json({ success: true, data: driver });
  })
);

shipmentsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search, status, riskLevel, source, traffic, weather } = req.query;

    const where: Record<string, unknown> = {};

    if (typeof status === 'string' && status !== 'ALL' && status.length > 0) {
      where.status = status;
    }
    if (typeof riskLevel === 'string' && riskLevel !== 'ALL' && riskLevel.length > 0) {
      where.riskLevel = riskLevel;
    }
    if (typeof traffic === 'string' && traffic !== 'ALL' && traffic.length > 0) {
      where.trafficCondition = traffic;
    }
    if (typeof weather === 'string' && weather !== 'ALL' && weather.length > 0) {
      where.weatherCondition = weather;
    }
    if (source === 'SIMULATED') {
      where.isSimulated = true;
    } else if (source === 'USER') {
      where.isSimulated = false;
    }

    if (typeof search === 'string' && search.trim().length > 0) {
      const q = search.trim();
      where.OR = [
        { shipmentCode: { contains: q } },
        { originCity: { contains: q } },
        { destinationCity: { contains: q } },
        { currentLocation: { contains: q } },
        { customerName: { contains: q } },
        { vehicle: { plateNumber: { contains: q } } },
        { driver: { fullName: { contains: q } } },
      ];
    }

    const shipments = await prisma.shipment.findMany({
      where,
      include: {
        vehicle: true,
        driver: true,
        _count: {
          select: {
            alerts: { where: { isReviewed: false } },
            recommendations: true,
            riskAnalyses: true,
          },
        },
      },
      orderBy: [{ riskScore: 'desc' }, { updatedAt: 'desc' }],
    });

    res.json({
      success: true,
      data: shipments,
    });
  })
);

shipmentsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const shipment = await prisma.shipment.findUnique({
      where: { id: req.params.id },
      include: {
        vehicle: true,
        driver: true,
        riskAnalyses: {
          orderBy: { calculatedAt: 'desc' },
          take: 10,
        },
        alerts: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        recommendations: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!shipment) {
      throw new AppError('Sevkiyat kaydı bulunamadı.', 404, 'SHIPMENT_NOT_FOUND');
    }

    res.json({
      success: true,
      data: shipment,
    });
  })
);

shipmentsRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = createShipmentSchema.parse(req.body);

    const [vehicle, driver, config] = await Promise.all([
      prisma.vehicle.findUnique({ where: { id: parsed.vehicleId } }),
      prisma.driver.findUnique({ where: { id: parsed.driverId } }),
      getRiskConfig(),
    ]);

    if (!vehicle) {
      throw new AppError('Seçilen araç veritabanında bulunamadı.', 400, 'VEHICLE_NOT_FOUND');
    }
    if (!driver) {
      throw new AppError('Seçilen sürücü veritabanında bulunamadı.', 400, 'DRIVER_NOT_FOUND');
    }

    const effectiveHasBreakdown = parsed.vehicleHasBreakdown ?? vehicle.hasBreakdown;
    const effectiveVehicleCondition: VehicleCondition = effectiveHasBreakdown
      ? 'BREAKDOWN'
      : ((parsed.vehicleCondition ?? vehicle.condition) as VehicleCondition);

    if (
      parsed.vehicleHasBreakdown !== undefined ||
      parsed.vehicleCondition !== undefined ||
      parsed.vehicleBreakdownDetails !== undefined
    ) {
      await prisma.vehicle.update({
        where: { id: vehicle.id },
        data: {
          hasBreakdown: effectiveHasBreakdown,
          condition: effectiveVehicleCondition,
          breakdownDetails:
            parsed.vehicleBreakdownDetails !== undefined
              ? parsed.vehicleBreakdownDetails
              : vehicle.breakdownDetails,
        },
      });
    }

    const shipmentCode = parsed.shipmentCode || (await generateShipmentCode());

    const effectiveContinuousDrivingMin =
      parsed.driverContinuousDrivingMin !== undefined
        ? parsed.driverContinuousDrivingMin
        : driver.currentContinuousDrivingMin;

    if (parsed.driverContinuousDrivingMin !== undefined) {
      await prisma.driver.update({
        where: { id: driver.id },
        data: { currentContinuousDrivingMin: parsed.driverContinuousDrivingMin },
      });
    }

    const risk = calculateDeterministicRisk(
      {
        remainingDistanceKm: parsed.remainingDistanceKm,
        averageSpeedKmh: parsed.averageSpeedKmh,
        trafficCondition: parsed.trafficCondition,
        weatherCondition: parsed.weatherCondition,
        vehicleHasBreakdown: effectiveHasBreakdown,
        vehicleCondition: effectiveVehicleCondition,
        plannedDeparture: parsed.plannedDeparture,
        plannedDelivery: parsed.plannedDelivery,
        historicalRouteDelayMin: parsed.historicalRouteDelayMin,
        driverContinuousDrivingMin: effectiveContinuousDrivingMin,
        status: parsed.status,
      },
      config
    );

    const finalStatus: ShipmentStatus =
      parsed.status === 'DELIVERED' || parsed.status === 'CANCELLED'
        ? parsed.status
        : parsed.status === 'PLANNED' && risk.deliveryDelayStatus !== 'DELAYED'
          ? 'PLANNED'
          : risk.suggestedStatus;

    const shipment = await prisma.shipment.create({
      data: {
        shipmentCode,
        originCity: parsed.originCity,
        originLat: parsed.originLat,
        originLng: parsed.originLng,
        destinationCity: parsed.destinationCity,
        destinationLat: parsed.destinationLat,
        destinationLng: parsed.destinationLng,
        currentLocation: parsed.currentLocation,
        currentLat: parsed.currentLat,
        currentLng: parsed.currentLng,
        plannedDeparture: parsed.plannedDeparture,
        plannedDelivery: parsed.plannedDelivery,
        estimatedArrival: risk.estimatedArrival,
        remainingDistanceKm: parsed.remainingDistanceKm,
        averageSpeedKmh: parsed.averageSpeedKmh,
        trafficCondition: parsed.trafficCondition,
        weatherCondition: parsed.weatherCondition,
        historicalRouteDelayMin: parsed.historicalRouteDelayMin,
        driverContinuousDrivingMin: effectiveContinuousDrivingMin ?? null,
        status: finalStatus,
        expectedDelayMinutes: risk.expectedDelayMinutes,
        riskScore: risk.riskScore,
        riskLevel: risk.riskCategory,
        primaryDelayFactor: risk.primaryDelayFactor,
        cargoDescription: parsed.cargoDescription ?? null,
        customerName: parsed.customerName ?? null,
        notes: parsed.notes ?? null,
        isSimulated: false,
        vehicleId: vehicle.id,
        driverId: driver.id,
      },
      include: {
        vehicle: true,
        driver: true,
      },
    });

    await prisma.riskAnalysis.create({
      data: {
        shipmentId: shipment.id,
        remainingDistanceKm: shipment.remainingDistanceKm,
        averageSpeedKmh: shipment.averageSpeedKmh,
        effectiveSpeedKmh: risk.effectiveSpeedKmh,
        trafficCondition: shipment.trafficCondition,
        weatherCondition: shipment.weatherCondition,
        vehicleHasBreakdown: effectiveHasBreakdown,
        historicalRouteDelayMin: shipment.historicalRouteDelayMin,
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
        isSimulated: false,
      },
    });

    await syncOperationalAlerts({
      shipmentId: shipment.id,
      shipmentCode: shipment.shipmentCode,
      originCity: shipment.originCity,
      destinationCity: shipment.destinationCity,
      plannedDelivery: shipment.plannedDelivery,
      weatherCondition: parsed.weatherCondition,
      vehicleHasBreakdown: effectiveHasBreakdown,
      vehicleCondition: effectiveVehicleCondition,
      vehicleBreakdownDetails: parsed.vehicleBreakdownDetails ?? vehicle.breakdownDetails,
      status: finalStatus,
      isSimulated: false,
      risk,
    });

    res.status(201).json({
      success: true,
      data: shipment,
    });
  })
);

shipmentsRouter.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const parsed = updateShipmentSchema.parse(req.body);

    const existing = await prisma.shipment.findUnique({
      where: { id: req.params.id },
      include: { vehicle: true, driver: true },
    });

    if (!existing) {
      throw new AppError('Güncellenecek sevkiyat kaydı bulunamadı.', 404, 'SHIPMENT_NOT_FOUND');
    }

    const targetVehicleId = parsed.vehicleId ?? existing.vehicleId;
    const targetDriverId = parsed.driverId ?? existing.driverId;

    const [vehicle, driver, config] = await Promise.all([
      prisma.vehicle.findUnique({ where: { id: targetVehicleId } }),
      prisma.driver.findUnique({ where: { id: targetDriverId } }),
      getRiskConfig(),
    ]);

    if (!vehicle) {
      throw new AppError('Seçilen araç bulunamadı.', 400, 'VEHICLE_NOT_FOUND');
    }
    if (!driver) {
      throw new AppError('Seçilen sürücü bulunamadı.', 400, 'DRIVER_NOT_FOUND');
    }

    const effectiveHasBreakdown = parsed.vehicleHasBreakdown ?? vehicle.hasBreakdown;
    const effectiveVehicleCondition: VehicleCondition = effectiveHasBreakdown
      ? 'BREAKDOWN'
      : ((parsed.vehicleCondition ?? vehicle.condition) as VehicleCondition);

    if (
      parsed.vehicleHasBreakdown !== undefined ||
      parsed.vehicleCondition !== undefined ||
      parsed.vehicleBreakdownDetails !== undefined
    ) {
      await prisma.vehicle.update({
        where: { id: vehicle.id },
        data: {
          hasBreakdown: effectiveHasBreakdown,
          condition: effectiveVehicleCondition,
          breakdownDetails:
            parsed.vehicleBreakdownDetails !== undefined
              ? parsed.vehicleBreakdownDetails
              : vehicle.breakdownDetails,
        },
      });
    }

    const nextRemainingDistance = parsed.remainingDistanceKm ?? existing.remainingDistanceKm;
    const nextAvgSpeed = parsed.averageSpeedKmh ?? existing.averageSpeedKmh;
    const nextTraffic = (parsed.trafficCondition ?? existing.trafficCondition) as TrafficCondition;
    const nextWeather = (parsed.weatherCondition ?? existing.weatherCondition) as WeatherCondition;
    const nextPlannedDeparture = parsed.plannedDeparture ?? existing.plannedDeparture;
    const nextPlannedDelivery = parsed.plannedDelivery ?? existing.plannedDelivery;
    const nextHistorical = parsed.historicalRouteDelayMin ?? existing.historicalRouteDelayMin;
    const nextContinuousDriving =
      parsed.driverContinuousDrivingMin !== undefined
        ? parsed.driverContinuousDrivingMin
        : existing.driverContinuousDrivingMin ?? driver.currentContinuousDrivingMin;
    const requestedStatus = (parsed.status ?? existing.status) as ShipmentStatus;

    if (parsed.driverContinuousDrivingMin !== undefined) {
      await prisma.driver.update({
        where: { id: driver.id },
        data: { currentContinuousDrivingMin: parsed.driverContinuousDrivingMin },
      });
    }

    const risk = calculateDeterministicRisk(
      {
        remainingDistanceKm: nextRemainingDistance,
        averageSpeedKmh: nextAvgSpeed,
        trafficCondition: nextTraffic,
        weatherCondition: nextWeather,
        vehicleHasBreakdown: effectiveHasBreakdown,
        vehicleCondition: effectiveVehicleCondition,
        plannedDeparture: nextPlannedDeparture,
        plannedDelivery: nextPlannedDelivery,
        historicalRouteDelayMin: nextHistorical,
        driverContinuousDrivingMin: nextContinuousDriving,
        status: requestedStatus,
      },
      config
    );

    const finalStatus: ShipmentStatus =
      requestedStatus === 'DELIVERED' || requestedStatus === 'CANCELLED'
        ? requestedStatus
        : requestedStatus === 'PLANNED' && risk.deliveryDelayStatus !== 'DELAYED'
          ? 'PLANNED'
          : risk.suggestedStatus;

    const updated = await prisma.shipment.update({
      where: { id: existing.id },
      data: {
        shipmentCode: parsed.shipmentCode ?? existing.shipmentCode,
        originCity: parsed.originCity ?? existing.originCity,
        originLat: parsed.originLat ?? existing.originLat,
        originLng: parsed.originLng ?? existing.originLng,
        destinationCity: parsed.destinationCity ?? existing.destinationCity,
        destinationLat: parsed.destinationLat ?? existing.destinationLat,
        destinationLng: parsed.destinationLng ?? existing.destinationLng,
        currentLocation: parsed.currentLocation ?? existing.currentLocation,
        currentLat: parsed.currentLat ?? existing.currentLat,
        currentLng: parsed.currentLng ?? existing.currentLng,
        plannedDeparture: nextPlannedDeparture,
        plannedDelivery: nextPlannedDelivery,
        estimatedArrival: risk.estimatedArrival,
        remainingDistanceKm: nextRemainingDistance,
        averageSpeedKmh: nextAvgSpeed,
        trafficCondition: nextTraffic,
        weatherCondition: nextWeather,
        historicalRouteDelayMin: nextHistorical,
        driverContinuousDrivingMin: nextContinuousDriving ?? null,
        status: finalStatus,
        expectedDelayMinutes: risk.expectedDelayMinutes,
        riskScore: risk.riskScore,
        riskLevel: risk.riskCategory,
        primaryDelayFactor: risk.primaryDelayFactor,
        cargoDescription:
          parsed.cargoDescription !== undefined
            ? parsed.cargoDescription
            : existing.cargoDescription,
        customerName:
          parsed.customerName !== undefined ? parsed.customerName : existing.customerName,
        notes: parsed.notes !== undefined ? parsed.notes : existing.notes,
        vehicleId: vehicle.id,
        driverId: driver.id,
      },
      include: {
        vehicle: true,
        driver: true,
      },
    });

    await prisma.riskAnalysis.create({
      data: {
        shipmentId: updated.id,
        remainingDistanceKm: updated.remainingDistanceKm,
        averageSpeedKmh: updated.averageSpeedKmh,
        effectiveSpeedKmh: risk.effectiveSpeedKmh,
        trafficCondition: updated.trafficCondition,
        weatherCondition: updated.weatherCondition,
        vehicleHasBreakdown: effectiveHasBreakdown,
        historicalRouteDelayMin: updated.historicalRouteDelayMin,
        driverContinuousDrivingMin: nextContinuousDriving ?? null,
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
        isSimulated: existing.isSimulated,
      },
    });

    await syncOperationalAlerts({
      shipmentId: updated.id,
      shipmentCode: updated.shipmentCode,
      originCity: updated.originCity,
      destinationCity: updated.destinationCity,
      plannedDelivery: updated.plannedDelivery,
      weatherCondition: nextWeather,
      vehicleHasBreakdown: effectiveHasBreakdown,
      vehicleCondition: effectiveVehicleCondition,
      vehicleBreakdownDetails: parsed.vehicleBreakdownDetails ?? vehicle.breakdownDetails,
      status: finalStatus,
      isSimulated: existing.isSimulated,
      risk,
    });

    res.json({
      success: true,
      data: updated,
    });
  })
);

shipmentsRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const existing = await prisma.shipment.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw new AppError('Silinecek sevkiyat kaydı bulunamadı.', 404, 'SHIPMENT_NOT_FOUND');
    }

    await prisma.shipment.delete({ where: { id: req.params.id } });

    res.json({
      success: true,
      data: {
        deletedId: existing.id,
        shipmentCode: existing.shipmentCode,
      },
    });
  })
);

/**
 * Deterministik risk analizini yeniden çalıştırır ve SQLite veritabanına kaydeder.
 * Gemini / n8n bağlantısından tamamen bağımsızdır.
 */
shipmentsRouter.post(
  '/:id/analyze',
  asyncHandler(async (req, res) => {
    const shipment = await prisma.shipment.findUnique({
      where: { id: req.params.id },
      include: { vehicle: true, driver: true },
    });

    if (!shipment) {
      throw new AppError('Analiz edilecek sevkiyat bulunamadı.', 404, 'SHIPMENT_NOT_FOUND');
    }

    const config = await getRiskConfig();
    const effectiveContinuousDrivingMin =
      shipment.driverContinuousDrivingMin ?? shipment.driver.currentContinuousDrivingMin;

    const risk = calculateDeterministicRisk(
      {
        remainingDistanceKm: shipment.remainingDistanceKm,
        averageSpeedKmh: shipment.averageSpeedKmh,
        trafficCondition: shipment.trafficCondition as TrafficCondition,
        weatherCondition: shipment.weatherCondition as WeatherCondition,
        vehicleHasBreakdown: shipment.vehicle.hasBreakdown,
        vehicleCondition: shipment.vehicle.condition as VehicleCondition,
        plannedDeparture: shipment.plannedDeparture,
        plannedDelivery: shipment.plannedDelivery,
        historicalRouteDelayMin: shipment.historicalRouteDelayMin,
        driverContinuousDrivingMin: effectiveContinuousDrivingMin,
        status: shipment.status as ShipmentStatus,
      },
      config
    );

    const nextStatus: ShipmentStatus =
      shipment.status === 'DELIVERED' || shipment.status === 'CANCELLED'
        ? (shipment.status as ShipmentStatus)
        : risk.suggestedStatus;

    const [updatedShipment, analysis] = await prisma.$transaction([
      prisma.shipment.update({
        where: { id: shipment.id },
        data: {
          estimatedArrival: risk.estimatedArrival,
          expectedDelayMinutes: risk.expectedDelayMinutes,
          riskScore: risk.riskScore,
          riskLevel: risk.riskCategory,
          primaryDelayFactor: risk.primaryDelayFactor,
          status: nextStatus,
        },
        include: { vehicle: true, driver: true },
      }),
      prisma.riskAnalysis.create({
        data: {
          shipmentId: shipment.id,
          remainingDistanceKm: shipment.remainingDistanceKm,
          averageSpeedKmh: shipment.averageSpeedKmh,
          effectiveSpeedKmh: risk.effectiveSpeedKmh,
          trafficCondition: shipment.trafficCondition,
          weatherCondition: shipment.weatherCondition,
          vehicleHasBreakdown: shipment.vehicle.hasBreakdown,
          historicalRouteDelayMin: shipment.historicalRouteDelayMin,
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
          isSimulated: shipment.isSimulated,
        },
      }),
    ]);

    const alertsCreated = await syncOperationalAlerts({
      shipmentId: shipment.id,
      shipmentCode: shipment.shipmentCode,
      originCity: shipment.originCity,
      destinationCity: shipment.destinationCity,
      plannedDelivery: shipment.plannedDelivery,
      weatherCondition: shipment.weatherCondition as WeatherCondition,
      vehicleHasBreakdown: shipment.vehicle.hasBreakdown,
      vehicleCondition: shipment.vehicle.condition as VehicleCondition,
      vehicleBreakdownDetails: shipment.vehicle.breakdownDetails,
      status: nextStatus,
      isSimulated: shipment.isSimulated,
      risk,
    });

    res.json({
      success: true,
      data: {
        shipment: updatedShipment,
        analysis,
        factorBreakdown: risk.factorBreakdown,
        alertsCreated,
      },
    });
  })
);

/**
 * Önce deterministik hesaplama yapar, ardından sonuçları n8n Webhook üzerinden Gemini'ye iletir.
 * n8n erişilemezse sahte Gemini yanıtı üretmez; deterministik sonucu koruyarak açık bağlantı uyarısı döndürür.
 */
shipmentsRouter.post(
  '/:id/ai-analyze',
  asyncHandler(async (req, res) => {
    const shipment = await prisma.shipment.findUnique({
      where: { id: req.params.id },
      include: { vehicle: true, driver: true },
    });

    if (!shipment) {
      throw new AppError('AI analizi yapılacak sevkiyat bulunamadı.', 404, 'SHIPMENT_NOT_FOUND');
    }

    const config = await getRiskConfig();
    const effectiveContinuousDrivingMin =
      shipment.driverContinuousDrivingMin ?? shipment.driver.currentContinuousDrivingMin;

    const risk = calculateDeterministicRisk(
      {
        remainingDistanceKm: shipment.remainingDistanceKm,
        averageSpeedKmh: shipment.averageSpeedKmh,
        trafficCondition: shipment.trafficCondition as TrafficCondition,
        weatherCondition: shipment.weatherCondition as WeatherCondition,
        vehicleHasBreakdown: shipment.vehicle.hasBreakdown,
        vehicleCondition: shipment.vehicle.condition as VehicleCondition,
        plannedDeparture: shipment.plannedDeparture,
        plannedDelivery: shipment.plannedDelivery,
        historicalRouteDelayMin: shipment.historicalRouteDelayMin,
        driverContinuousDrivingMin: effectiveContinuousDrivingMin,
        status: shipment.status as ShipmentStatus,
      },
      config
    );

    const nextStatus: ShipmentStatus =
      shipment.status === 'DELIVERED' || shipment.status === 'CANCELLED'
        ? (shipment.status as ShipmentStatus)
        : risk.suggestedStatus;

    const [updatedShipment, analysis] = await prisma.$transaction([
      prisma.shipment.update({
        where: { id: shipment.id },
        data: {
          estimatedArrival: risk.estimatedArrival,
          expectedDelayMinutes: risk.expectedDelayMinutes,
          riskScore: risk.riskScore,
          riskLevel: risk.riskCategory,
          primaryDelayFactor: risk.primaryDelayFactor,
          status: nextStatus,
        },
        include: { vehicle: true, driver: true },
      }),
      prisma.riskAnalysis.create({
        data: {
          shipmentId: shipment.id,
          remainingDistanceKm: shipment.remainingDistanceKm,
          averageSpeedKmh: shipment.averageSpeedKmh,
          effectiveSpeedKmh: risk.effectiveSpeedKmh,
          trafficCondition: shipment.trafficCondition,
          weatherCondition: shipment.weatherCondition,
          vehicleHasBreakdown: shipment.vehicle.hasBreakdown,
          historicalRouteDelayMin: shipment.historicalRouteDelayMin,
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
          isSimulated: shipment.isSimulated,
        },
      }),
    ]);

    await syncOperationalAlerts({
      shipmentId: shipment.id,
      shipmentCode: shipment.shipmentCode,
      originCity: shipment.originCity,
      destinationCity: shipment.destinationCity,
      plannedDelivery: shipment.plannedDelivery,
      weatherCondition: shipment.weatherCondition as WeatherCondition,
      vehicleHasBreakdown: shipment.vehicle.hasBreakdown,
      vehicleCondition: shipment.vehicle.condition as VehicleCondition,
      vehicleBreakdownDetails: shipment.vehicle.breakdownDetails,
      status: nextStatus,
      isSimulated: shipment.isSimulated,
      risk,
    });

    const n8nResult = await requestGeminiAnalysisViaN8n({
      requestId: crypto.randomUUID(),
      product: 'YOLNEXA Intelligence',
      version: APP_VERSION,
      requestedAt: new Date().toISOString(),
      shipment: {
        id: updatedShipment.id,
        shipmentCode: updatedShipment.shipmentCode,
        originCity: updatedShipment.originCity,
        destinationCity: updatedShipment.destinationCity,
        currentLocation: updatedShipment.currentLocation,
        plannedDeparture: updatedShipment.plannedDeparture.toISOString(),
        plannedDelivery: updatedShipment.plannedDelivery.toISOString(),
        remainingDistanceKm: updatedShipment.remainingDistanceKm,
        averageSpeedKmh: updatedShipment.averageSpeedKmh,
        trafficCondition: updatedShipment.trafficCondition,
        weatherCondition: updatedShipment.weatherCondition,
        historicalRouteDelayMin: updatedShipment.historicalRouteDelayMin,
        driverContinuousDrivingMin: updatedShipment.driverContinuousDrivingMin,
        status: updatedShipment.status,
        cargoDescription: updatedShipment.cargoDescription,
        customerName: updatedShipment.customerName,
        vehicle: {
          plateNumber: updatedShipment.vehicle.plateNumber,
          model: updatedShipment.vehicle.model,
          vehicleType: updatedShipment.vehicle.vehicleType,
          condition: updatedShipment.vehicle.condition,
          hasBreakdown: updatedShipment.vehicle.hasBreakdown,
          breakdownDetails: updatedShipment.vehicle.breakdownDetails,
        },
        driver: {
          employeeCode: updatedShipment.driver.employeeCode,
          fullName: updatedShipment.driver.fullName,
          experienceYears: updatedShipment.driver.experienceYears,
          currentContinuousDrivingMin: updatedShipment.driver.currentContinuousDrivingMin,
        },
      },
      deterministicAnalysis: {
        riskAnalysisId: analysis.id,
        calculationMethod: risk.calculationMethod,
        effectiveSpeedKmh: risk.effectiveSpeedKmh,
        estimatedTravelMinutes: risk.estimatedTravelMinutes,
        mandatoryBreakMinutes: risk.mandatoryBreakMinutes,
        requiredBreakCount: risk.requiredBreakCount,
        estimatedArrival: risk.estimatedArrival.toISOString(),
        expectedDelayMinutes: risk.expectedDelayMinutes,
        deliveryDelayStatus: risk.deliveryDelayStatus,
        riskScore: risk.riskScore,
        riskCategory: risk.riskCategory,
        primaryDelayFactor: risk.primaryDelayFactor,
        factorBreakdown: risk.factorBreakdown,
        rule: 'Sayısal tahminler deterministik motor (RG-RISK-1.1) tarafından hesaplanmıştır. Yeni sayısal tahmin uydurma; zorunlu mola ve risk puanını değiştirme; yalnızca bu hesaplanmış verileri yorumla ve Türkçe operasyonel öneri üret.',
      },
    });

    if (!n8nResult.ok) {
      res.status(n8nResult.statusCode).json({
        success: false,
        n8nConnected: false,
        deterministicSaved: true,
        data: {
          shipment: updatedShipment,
          analysis,
          factorBreakdown: risk.factorBreakdown,
        },
        error: {
          code: n8nResult.code,
          message: n8nResult.message,
        },
      });
      return;
    }

    const recommendation = await prisma.aIRecommendation.create({
      data: {
        shipmentId: updatedShipment.id,
        riskAnalysisId: analysis.id,
        riskExplanation: n8nResult.data.riskExplanation,
        recommendedAction: n8nResult.data.recommendedAction,
        actionCategory: n8nResult.data.actionCategory,
        priority: n8nResult.data.priority,
        requiresHumanApproval: true,
        approvalStatus: 'PENDING',
        source: 'N8N_GEMINI',
        modelName: n8nResult.data.modelName,
        workflowExecutionId: n8nResult.data.workflowExecutionId ?? null,
        rawSummaryJson: JSON.stringify(n8nResult.data.rawResponse),
        isSimulated: false,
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

    res.status(201).json({
      success: true,
      n8nConnected: true,
      data: {
        shipment: updatedShipment,
        analysis,
        factorBreakdown: risk.factorBreakdown,
        recommendation,
      },
    });
  })
);
