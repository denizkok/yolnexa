import { describe, it, expect } from 'vitest';
import {
  calculateDeterministicRisk,
  calculateDriverBreakSchedule,
  DEFAULT_RISK_CONFIG,
  DRIVER_CONTINUOUS_DRIVING_LIMIT_MIN,
  DRIVER_MANDATORY_BREAK_MIN,
  RISK_ENGINE_VERSION,
} from '../services/riskEngine';

describe('YOLNEXA Intelligence — RG-RISK-1.1 Deterministik Risk Motoru', () => {
  const baseTime = new Date('2026-11-30T12:00:00.000Z');

  it('normal koşullardaki zamanında sevkiyat için Düşük Risk (0–29) hesaplar', () => {
    const result = calculateDeterministicRisk(
      {
        remainingDistanceKm: 160,
        averageSpeedKmh: 85,
        trafficCondition: 'LOW',
        weatherCondition: 'CLEAR',
        vehicleHasBreakdown: false,
        vehicleCondition: 'NORMAL',
        plannedDelivery: new Date(baseTime.getTime() + 4 * 3_600_000),
        historicalRouteDelayMin: 10,
        driverContinuousDrivingMin: 60,
        referenceTime: baseTime,
      },
      DEFAULT_RISK_CONFIG
    );

    expect(result.calculationMethod).toBe(RISK_ENGINE_VERSION);
    expect(result.riskScore).toBeGreaterThanOrEqual(0);
    expect(result.riskScore).toBeLessThanOrEqual(29);
    expect(result.riskCategory).toBe('LOW');
    expect(result.expectedDelayMinutes).toBe(0);
    expect(result.mandatoryBreakMinutes).toBe(0);
    expect(result.effectiveSpeedKmh).toBe(85);
    expect(result.primaryDelayFactor).toBe('NONE');
    expect(result.suggestedStatus).toBe('IN_TRANSIT');
    expect(result.deliveryDelayStatus).toBe('ON_TIME');
  });

  it('araç arızası durumunda teknik müdahale tamponu ekler ve Yüksek Risk üretir', () => {
    const result = calculateDeterministicRisk(
      {
        remainingDistanceKm: 150,
        averageSpeedKmh: 75,
        trafficCondition: 'MODERATE',
        weatherCondition: 'CLEAR',
        vehicleHasBreakdown: true,
        vehicleCondition: 'BREAKDOWN',
        plannedDelivery: new Date(baseTime.getTime() + 2.5 * 3_600_000),
        historicalRouteDelayMin: 15,
        driverContinuousDrivingMin: 90,
        referenceTime: baseTime,
      },
      DEFAULT_RISK_CONFIG
    );

    expect(result.riskScore).toBeGreaterThanOrEqual(60);
    expect(result.riskCategory).toBe('HIGH');
    expect(result.expectedDelayMinutes).toBeGreaterThan(120);
    expect(result.factorBreakdown.timeComponents.repairBufferMinutes).toBe(150);
    expect(result.primaryDelayFactor).toBe('VEHICLE_BREAKDOWN');
  });

  it('birden fazla şiddetli risk faktörü birleştiğinde bileşik risk puanı ve MULTIPLE_FACTORS üretir', () => {
    const result = calculateDeterministicRisk(
      {
        remainingDistanceKm: 200,
        averageSpeedKmh: 70,
        trafficCondition: 'SEVERE',
        weatherCondition: 'STORM',
        vehicleHasBreakdown: false,
        vehicleCondition: 'WARNING',
        plannedDelivery: new Date(baseTime.getTime() + 2 * 3_600_000),
        historicalRouteDelayMin: 65,
        driverContinuousDrivingMin: 240,
        referenceTime: baseTime,
      },
      DEFAULT_RISK_CONFIG
    );

    expect(result.riskCategory).toBe('HIGH');
    expect(result.factorBreakdown.synergyBonus).toBeGreaterThan(0);
    expect(result.primaryDelayFactor).toBe('MULTIPLE_FACTORS');
    expect(result.riskScore).toBeGreaterThanOrEqual(0);
    expect(result.riskScore).toBeLessThanOrEqual(100);
  });

  it('yapılandırılabilir risk eşiklerine göre kategori sınırlarını dinamik olarak günceller', () => {
    const input = {
      remainingDistanceKm: 160,
      averageSpeedKmh: 75,
      trafficCondition: 'HEAVY' as const,
      weatherCondition: 'RAIN' as const,
      vehicleHasBreakdown: false,
      vehicleCondition: 'NORMAL' as const,
      plannedDelivery: new Date(baseTime.getTime() + 3.2 * 3_600_000),
      historicalRouteDelayMin: 25,
      driverContinuousDrivingMin: 60,
      referenceTime: baseTime,
    };

    const defaultResult = calculateDeterministicRisk(input, DEFAULT_RISK_CONFIG);
    const strictResult = calculateDeterministicRisk(input, {
      ...DEFAULT_RISK_CONFIG,
      lowRiskMax: 15,
      mediumRiskMax: 35,
    });

    expect(defaultResult.riskScore).toBe(strictResult.riskScore);
    if (defaultResult.riskScore > 35 && defaultResult.riskScore <= 59) {
      expect(defaultResult.riskCategory).toBe('MEDIUM');
      expect(strictResult.riskCategory).toBe('HIGH');
    }
  });

  it('aynı girdiler için her zaman birebir aynı deterministik sonucu üretir', () => {
    const input = {
      remainingDistanceKm: 310,
      averageSpeedKmh: 80,
      trafficCondition: 'MODERATE' as const,
      weatherCondition: 'FOG' as const,
      vehicleHasBreakdown: false,
      vehicleCondition: 'NORMAL' as const,
      plannedDelivery: new Date(baseTime.getTime() + 4.5 * 3_600_000),
      historicalRouteDelayMin: 20,
      driverContinuousDrivingMin: 180,
      referenceTime: baseTime,
    };

    const first = calculateDeterministicRisk(input, DEFAULT_RISK_CONFIG);
    const second = calculateDeterministicRisk(input, DEFAULT_RISK_CONFIG);
    expect(first).toEqual(second);
  });

  it('LOW/AT_RISK tutarsızlığını çözer: RG-2026-1010 (LOW risk + 16 dk sapma) AT_RISK yerine IN_TRANSIT + MINOR_DELAY olur', () => {
    const result = calculateDeterministicRisk(
      {
        remainingDistanceKm: 74,
        averageSpeedKmh: 68,
        trafficCondition: 'MODERATE',
        weatherCondition: 'FOG',
        vehicleHasBreakdown: false,
        vehicleCondition: 'NORMAL',
        plannedDelivery: new Date(baseTime.getTime() + 90 * 60_000),
        historicalRouteDelayMin: 25,
        driverContinuousDrivingMin: 60,
        status: 'IN_TRANSIT',
        referenceTime: baseTime,
      },
      DEFAULT_RISK_CONFIG
    );

    expect(result.riskCategory).toBe('LOW');
    expect(result.riskScore).toBeLessThanOrEqual(29);
    expect(result.expectedDelayMinutes).toBeGreaterThan(0);
    expect(result.expectedDelayMinutes).toBeLessThan(45);
    expect(result.deliveryDelayStatus).toBe('MINOR_DELAY');
    expect(result.suggestedStatus).toBe('IN_TRANSIT');
    expect(result.suggestedStatus).not.toBe('AT_RISK');
  });
});

describe('RG-RISK-1.1 — Sürücü 4,5 Saat Kesintisiz Sürüş ve 45 Dakika Zorunlu Mola Kuralı', () => {
  const baseTime = new Date('2026-11-30T12:00:00.000Z');

  it('Senaryo 1 (2 saat kesintisiz sürüş + kısa rota): ek mola gerekmez (0 dk)', () => {
    const breakRes = calculateDriverBreakSchedule({
      driverContinuousDrivingMin: 120,
      remainingDrivingMinutes: 90,
      status: 'IN_TRANSIT',
      referenceTime: baseTime,
    });

    expect(breakRes.requiredBreakCount).toBe(0);
    expect(breakRes.mandatoryBreakMinutes).toBe(0);
    expect(breakRes.ruleApplied).toBe(false);
    expect(breakRes.immediateBreakRequired).toBe(false);
    expect(breakRes.overtimeMinutes).toBe(0);
  });

  it('Senaryo 2 (4 saat kesintisiz sürüş + 20 dk kısa rota, toplam 260 dk < 270 dk): eşik aşılmadığından mola eklenmez', () => {
    const result = calculateDeterministicRisk(
      {
        remainingDistanceKm: 25,
        averageSpeedKmh: 75, // 20 dk sürüş
        trafficCondition: 'LOW',
        weatherCondition: 'CLEAR',
        vehicleHasBreakdown: false,
        vehicleCondition: 'NORMAL',
        plannedDelivery: new Date(baseTime.getTime() + 60 * 60_000),
        historicalRouteDelayMin: 0,
        driverContinuousDrivingMin: 240,
        referenceTime: baseTime,
      },
      DEFAULT_RISK_CONFIG
    );

    expect(result.requiredBreakCount).toBe(0);
    expect(result.mandatoryBreakMinutes).toBe(0);
    expect(result.estimatedTravelMinutes).toBe(20);
  });

  it('Senaryo 3 (4,5 saat = 270 dk kesintisiz sürüş): derhal 45 dk zorunlu mola eklenir ve çift sayılmaz', () => {
    const result = calculateDeterministicRisk(
      {
        remainingDistanceKm: 80,
        averageSpeedKmh: 80, // 60 dk kalan sürüş
        trafficCondition: 'LOW',
        weatherCondition: 'CLEAR',
        vehicleHasBreakdown: false,
        vehicleCondition: 'NORMAL',
        plannedDelivery: new Date(baseTime.getTime() + 75 * 60_000),
        historicalRouteDelayMin: 0,
        driverContinuousDrivingMin: DRIVER_CONTINUOUS_DRIVING_LIMIT_MIN, // 270 dk
        referenceTime: baseTime,
      },
      DEFAULT_RISK_CONFIG
    );

    expect(result.requiredBreakCount).toBe(1);
    expect(result.mandatoryBreakMinutes).toBe(DRIVER_MANDATORY_BREAK_MIN); // 45 dk
    expect(result.driverBreak.immediateBreakRequired).toBe(true);
    expect(result.driverBreak.overtimeMinutes).toBe(0);
    // 60 dk sürüş + 45 dk mola = 105 dk (çift eklenmediği doğrulanır)
    expect(result.estimatedTravelMinutes).toBe(105);
    expect(result.expectedDelayMinutes).toBe(30); // 105 - 75
  });

  it('Senaryo 4 (5 saat = 300 dk kesintisiz sürüş): 30 dk eşik aşımı, 45 dk zorunlu mola ve uyum risk puanı hesaplanır', () => {
    const result = calculateDeterministicRisk(
      {
        remainingDistanceKm: 80,
        averageSpeedKmh: 80, // 60 dk kalan sürüş
        trafficCondition: 'LOW',
        weatherCondition: 'CLEAR',
        vehicleHasBreakdown: false,
        vehicleCondition: 'NORMAL',
        plannedDelivery: new Date(baseTime.getTime() + 90 * 60_000),
        historicalRouteDelayMin: 0,
        driverContinuousDrivingMin: 300,
        referenceTime: baseTime,
      },
      DEFAULT_RISK_CONFIG
    );

    expect(result.driverBreak.immediateBreakRequired).toBe(true);
    expect(result.driverBreak.overtimeMinutes).toBe(30);
    expect(result.requiredBreakCount).toBe(1);
    expect(result.mandatoryBreakMinutes).toBe(45);
    expect(result.driverBreak.complianceRiskPoints).toBeGreaterThan(0);
    expect(result.estimatedTravelMinutes).toBe(105);
    expect(result.riskScore).toBeLessThanOrEqual(100);
  });

  it('Senaryo 5 (uzun rota): tekrar eden 4,5 saat blokları için çoklu 45 dk molalar doğru hesaplanır', () => {
    // 120 dk mevcut + 600 dk (10 saat) kalan = 720 dk -> floor(720 / 270) = 2 mola = 90 dk
    const longNormal = calculateDriverBreakSchedule({
      driverContinuousDrivingMin: 120,
      remainingDrivingMinutes: 600,
      status: 'IN_TRANSIT',
      referenceTime: baseTime,
    });
    expect(longNormal.requiredBreakCount).toBe(2);
    expect(longNormal.mandatoryBreakMinutes).toBe(90);

    // 300 dk mevcut (derhal 1 mola -> sayaç 0) + 600 dk kalan (floor(600 / 270) = 2 ek mola) = 3 mola = 135 dk
    const longWithImmediate = calculateDriverBreakSchedule({
      driverContinuousDrivingMin: 300,
      remainingDrivingMinutes: 600,
      status: 'IN_TRANSIT',
      referenceTime: baseTime,
    });
    expect(longWithImmediate.requiredBreakCount).toBe(3);
    expect(longWithImmediate.mandatoryBreakMinutes).toBe(135);
    expect(longWithImmediate.overtimeMinutes).toBe(30);
  });

  it('Senaryo 6 (sınır değeri): 4 saat 29 dk (269 dk) -> 0 mola; 4 saat 30 dk (270 dk) -> 45 dk mola', () => {
    // Mevcut sürüş sınırı
    const at269 = calculateDriverBreakSchedule({
      driverContinuousDrivingMin: 269,
      remainingDrivingMinutes: 0,
      status: 'IN_TRANSIT',
      referenceTime: baseTime,
    });
    const at270 = calculateDriverBreakSchedule({
      driverContinuousDrivingMin: 270,
      remainingDrivingMinutes: 0,
      status: 'IN_TRANSIT',
      referenceTime: baseTime,
    });

    expect(at269.requiredBreakCount).toBe(0);
    expect(at269.mandatoryBreakMinutes).toBe(0);
    expect(at270.requiredBreakCount).toBe(1);
    expect(at270.mandatoryBreakMinutes).toBe(45);

    // Toplam sürüş sınırı: 240 + 29 = 269 vs 240 + 30 = 270
    const combined269 = calculateDriverBreakSchedule({
      driverContinuousDrivingMin: 240,
      remainingDrivingMinutes: 29,
      status: 'IN_TRANSIT',
      referenceTime: baseTime,
    });
    const combined270 = calculateDriverBreakSchedule({
      driverContinuousDrivingMin: 240,
      remainingDrivingMinutes: 30,
      status: 'IN_TRANSIT',
      referenceTime: baseTime,
    });

    expect(combined269.requiredBreakCount).toBe(0);
    expect(combined269.mandatoryBreakMinutes).toBe(0);
    expect(combined270.requiredBreakCount).toBe(1);
    expect(combined270.mandatoryBreakMinutes).toBe(45);
  });

  it('eksik veya belirsiz sürüş süresi sessizce 0 kabul edilmez; veri durumu açıkça işaretlenir', () => {
    const missing = calculateDriverBreakSchedule({
      driverContinuousDrivingMin: null,
      remainingDrivingMinutes: 90,
      status: 'IN_TRANSIT',
      referenceTime: baseTime,
    });
    expect(missing.dataStatus).toBe('MISSING_UNREPORTED');
    expect(missing.reportedContinuousDrivingMin).toBeNull();
    expect(missing.summary).toContain('bildirilmedi');

    const estimated = calculateDriverBreakSchedule({
      driverContinuousDrivingMin: null,
      remainingDrivingMinutes: 90,
      status: 'IN_TRANSIT',
      plannedDeparture: new Date(baseTime.getTime() - 210 * 60_000), // 3,5 saat önce çıkmış
      referenceTime: baseTime,
    });
    expect(estimated.dataStatus).toBe('ESTIMATED_FROM_DEPARTURE');
    expect(estimated.effectiveContinuousDrivingMin).toBe(210);
    expect(estimated.requiredBreakCount).toBe(1); // 210 + 90 = 300 >= 270 -> 1 mola
    expect(estimated.mandatoryBreakMinutes).toBe(45);
  });
});
