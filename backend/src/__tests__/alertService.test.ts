import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '../lib/prisma';
import { syncOperationalAlerts } from '../services/alertService';
import { calculateDeterministicRisk, DEFAULT_RISK_CONFIG } from '../services/riskEngine';

describe('alertService.ts — Operasyonel Uyarı Üretimi ve Tekrar Engelleme', () => {
  let shipmentId = '';
  let vehicleId = '';
  let driverId = '';

  beforeAll(async () => {
    const vehicle = await prisma.vehicle.create({
      data: {
        plateNumber: '99 TST 001',
        model: 'Test Truck',
        vehicleType: 'TIR',
        condition: 'BREAKDOWN',
        hasBreakdown: true,
        breakdownDetails: 'Test motor arızası',
        isSimulated: false,
      },
    });
    const driver = await prisma.driver.create({
      data: {
        employeeCode: 'TST-DRV-01',
        fullName: 'Test Sürücü',
        phone: '+90 500 000 0001',
        isSimulated: false,
      },
    });
    const now = new Date();
    const shipment = await prisma.shipment.create({
      data: {
        shipmentCode: 'RG-TEST-ALERT-1',
        originCity: 'İstanbul',
        originLat: 41.0082,
        originLng: 28.9784,
        destinationCity: 'Ankara',
        destinationLat: 39.9334,
        destinationLng: 32.8597,
        currentLocation: 'Test Konumu',
        currentLat: 40.5,
        currentLng: 31.0,
        plannedDeparture: new Date(now.getTime() - 2 * 3_600_000),
        plannedDelivery: new Date(now.getTime() + 1 * 3_600_000),
        estimatedArrival: new Date(now.getTime() + 5 * 3_600_000),
        remainingDistanceKm: 200,
        averageSpeedKmh: 75,
        trafficCondition: 'SEVERE',
        weatherCondition: 'STORM',
        status: 'DELAYED',
        vehicleId: vehicle.id,
        driverId: driver.id,
        isSimulated: false,
      },
    });
    vehicleId = vehicle.id;
    driverId = driver.id;
    shipmentId = shipment.id;
  });

  afterAll(async () => {
    await prisma.shipment.deleteMany({ where: { id: shipmentId } });
    await prisma.vehicle.deleteMany({ where: { id: vehicleId } });
    await prisma.driver.deleteMany({ where: { id: driverId } });
    await prisma.$disconnect();
  });

  it('kritik sevkiyat, araç arızası, şiddetli hava ve yaklaşan teslimat uyarılarını oluşturur ve tekrarını engeller', async () => {
    const now = new Date();
    const plannedDelivery = new Date(now.getTime() + 90 * 60_000);
    const risk = calculateDeterministicRisk(
      {
        remainingDistanceKm: 220,
        averageSpeedKmh: 70,
        trafficCondition: 'SEVERE',
        weatherCondition: 'STORM',
        vehicleHasBreakdown: true,
        vehicleCondition: 'BREAKDOWN',
        plannedDelivery,
        historicalRouteDelayMin: 40,
        driverContinuousDrivingMin: 270,
        referenceTime: now,
      },
      DEFAULT_RISK_CONFIG
    );

    const createdFirst = await syncOperationalAlerts({
      shipmentId,
      shipmentCode: 'RG-TEST-ALERT-1',
      originCity: 'İstanbul',
      destinationCity: 'Ankara',
      plannedDelivery,
      weatherCondition: 'STORM',
      vehicleHasBreakdown: true,
      vehicleCondition: 'BREAKDOWN',
      vehicleBreakdownDetails: 'Test motor arızası',
      status: 'DELAYED',
      isSimulated: false,
      risk,
      referenceTime: now,
    });

    // CRITICAL_SHIPMENT + VEHICLE_BREAKDOWN + SEVERE_WEATHER + DEADLINE_APPROACHING = 4 uyarı
    expect(createdFirst).toBe(4);

    // Aynı koşul tekrar çalıştırıldığında incelenmemiş uyarılar olduğu için 0 yeni uyarı üretilmeli
    const createdSecond = await syncOperationalAlerts({
      shipmentId,
      shipmentCode: 'RG-TEST-ALERT-1',
      originCity: 'İstanbul',
      destinationCity: 'Ankara',
      plannedDelivery,
      weatherCondition: 'STORM',
      vehicleHasBreakdown: true,
      vehicleCondition: 'BREAKDOWN',
      vehicleBreakdownDetails: 'Test motor arızası',
      status: 'DELAYED',
      isSimulated: false,
      risk,
      referenceTime: now,
    });

    expect(createdSecond).toBe(0);
  });

  it('DELIVERED veya CANCELLED sevkiyatlar için yeni uyarı oluşturmaz', async () => {
    const now = new Date();
    const risk = calculateDeterministicRisk(
      {
        remainingDistanceKm: 0,
        averageSpeedKmh: 80,
        trafficCondition: 'LOW',
        weatherCondition: 'STORM',
        vehicleHasBreakdown: true,
        vehicleCondition: 'BREAKDOWN',
        plannedDelivery: now,
        historicalRouteDelayMin: 0,
        status: 'DELIVERED',
        referenceTime: now,
      },
      DEFAULT_RISK_CONFIG
    );

    const created = await syncOperationalAlerts({
      shipmentId,
      shipmentCode: 'RG-TEST-ALERT-1',
      originCity: 'İstanbul',
      destinationCity: 'Ankara',
      plannedDelivery: now,
      weatherCondition: 'STORM',
      vehicleHasBreakdown: true,
      vehicleCondition: 'BREAKDOWN',
      status: 'DELIVERED',
      isSimulated: false,
      risk,
      referenceTime: now,
    });

    expect(created).toBe(0);
  });
});
