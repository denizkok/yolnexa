import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import type {
  RiskLevel,
  ShipmentStatus,
  TrafficCondition,
  VehicleCondition,
  WeatherCondition,
} from '../lib/validation';

export const RISK_ENGINE_VERSION = 'RG-RISK-1.1';
export const DRIVER_CONTINUOUS_DRIVING_LIMIT_MIN = 270; // 4,5 saat = 270 dakika
export const DRIVER_MANDATORY_BREAK_MIN = 45; // 45 dakika zorunlu mola

export type DelayFactorCode =
  | 'NONE'
  | 'TRAFFIC'
  | 'WEATHER'
  | 'VEHICLE_BREAKDOWN'
  | 'HISTORICAL_ROUTE'
  | 'SCHEDULE_PRESSURE'
  | 'DRIVER_BREAK_COMPLIANCE'
  | 'MULTIPLE_FACTORS';

export type DeliveryDelayStatus = 'ON_TIME' | 'MINOR_DELAY' | 'DELAYED';

export type DrivingDataStatus =
  | 'EXPLICIT'
  | 'ESTIMATED_FROM_DEPARTURE'
  | 'NOT_STARTED'
  | 'MISSING_UNREPORTED';

export interface DriverBreakAssessment {
  ruleApplied: boolean;
  dataStatus: DrivingDataStatus;
  reportedContinuousDrivingMin: number | null;
  effectiveContinuousDrivingMin: number;
  thresholdMinutes: number;
  breakDurationMinutes: number;
  immediateBreakRequired: boolean;
  overtimeMinutes: number;
  requiredBreakCount: number;
  mandatoryBreakMinutes: number;
  complianceRiskPoints: number;
  summary: string;
}

export interface RiskConfigParams {
  lowRiskMax: number;
  mediumRiskMax: number;
  weightDelay: number;
  weightTraffic: number;
  weightWeather: number;
  weightBreakdown: number;
  weightHistorical: number;
}

export interface RiskCalculationInput {
  remainingDistanceKm: number;
  averageSpeedKmh: number;
  trafficCondition: TrafficCondition;
  weatherCondition: WeatherCondition;
  vehicleHasBreakdown: boolean;
  vehicleCondition: VehicleCondition;
  plannedDeparture?: Date;
  plannedDelivery: Date;
  historicalRouteDelayMin: number;
  driverContinuousDrivingMin?: number | null;
  status?: ShipmentStatus;
  referenceTime?: Date;
}

export interface FactorBreakdown {
  engineVersion: string;
  subScores: {
    delay: number;
    traffic: number;
    weather: number;
    breakdown: number;
    historical: number;
  };
  weightedPoints: {
    delay: number;
    traffic: number;
    weather: number;
    breakdown: number;
    historical: number;
  };
  synergyBonus: number;
  breakCompliancePoints: number;
  speedMultipliers: {
    traffic: number;
    weather: number;
    vehicle: number;
  };
  timeComponents: {
    drivingMinutes: number;
    mandatoryBreakMinutes: number;
    repairBufferMinutes: number;
    historicalBufferMinutes: number;
  };
  driverBreak: DriverBreakAssessment;
  deliveryDelayStatus: DeliveryDelayStatus;
  thresholdsUsed: {
    lowRiskMax: number;
    mediumRiskMax: number;
  };
  weightsUsed: {
    delay: number;
    traffic: number;
    weather: number;
    breakdown: number;
    historical: number;
  };
  notes: string[];
}

export interface RiskCalculationOutput {
  calculationMethod: string;
  effectiveSpeedKmh: number;
  estimatedTravelMinutes: number;
  estimatedArrival: Date;
  expectedDelayMinutes: number;
  deliveryDelayStatus: DeliveryDelayStatus;
  mandatoryBreakMinutes: number;
  requiredBreakCount: number;
  driverBreak: DriverBreakAssessment;
  riskScore: number;
  riskCategory: RiskLevel;
  primaryDelayFactor: DelayFactorCode;
  suggestedStatus: ShipmentStatus;
  factorBreakdown: FactorBreakdown;
}

export const DEFAULT_RISK_CONFIG: RiskConfigParams = {
  lowRiskMax: env.RISK_LOW_MAX,
  mediumRiskMax: env.RISK_MEDIUM_MAX,
  weightDelay: 0.35,
  weightTraffic: 0.2,
  weightWeather: 0.18,
  weightBreakdown: 0.17,
  weightHistorical: 0.1,
};

const TRAFFIC_SPEED_FACTOR: Record<TrafficCondition, number> = {
  LOW: 1.0,
  MODERATE: 0.88,
  HEAVY: 0.72,
  SEVERE: 0.55,
};

const TRAFFIC_SUB_SCORE: Record<TrafficCondition, number> = {
  LOW: 8,
  MODERATE: 35,
  HEAVY: 72,
  SEVERE: 95,
};

const WEATHER_SPEED_FACTOR: Record<WeatherCondition, number> = {
  CLEAR: 1.0,
  RAIN: 0.9,
  FOG: 0.82,
  STORM: 0.74,
  SNOW: 0.65,
};

const WEATHER_SUB_SCORE: Record<WeatherCondition, number> = {
  CLEAR: 5,
  RAIN: 32,
  FOG: 58,
  STORM: 82,
  SNOW: 94,
};

function computeDelaySubScore(expectedDelayMinutes: number, rawDeltaMinutes: number): number {
  if (expectedDelayMinutes <= 0) {
    // Teslimat zamanına 30 dakikadan az tampon kalmışsa hafif zaman baskısı puanı uygula
    if (rawDeltaMinutes >= -30) {
      return Math.round(8 + ((rawDeltaMinutes + 30) / 30) * 10);
    }
    return 0;
  }
  if (expectedDelayMinutes <= 30) {
    return Math.round(12 + (expectedDelayMinutes / 30) * 24);
  }
  if (expectedDelayMinutes <= 90) {
    return Math.round(36 + ((expectedDelayMinutes - 30) / 60) * 30);
  }
  if (expectedDelayMinutes <= 180) {
    return Math.round(66 + ((expectedDelayMinutes - 90) / 90) * 22);
  }
  return Math.min(100, Math.round(88 + (expectedDelayMinutes - 180) * 0.08));
}

function normalizeWeights(config: RiskConfigParams) {
  const total =
    config.weightDelay +
    config.weightTraffic +
    config.weightWeather +
    config.weightBreakdown +
    config.weightHistorical;

  if (total <= 0) {
    return {
      delay: 0.35,
      traffic: 0.2,
      weather: 0.18,
      breakdown: 0.17,
      historical: 0.1,
    };
  }

  return {
    delay: config.weightDelay / total,
    traffic: config.weightTraffic / total,
    weather: config.weightWeather / total,
    breakdown: config.weightBreakdown / total,
    historical: config.weightHistorical / total,
  };
}

/**
 * RG-RISK-1.1 — Sürücü 4,5 saat (270 dk) kesintisiz sürüş / 45 dakika zorunlu mola hesaplayıcısı.
 * Eksik veya belirsiz sürüş süresi asla sessizce sıfır kabul edilmez;
 * veri kaynağı (EXPLICIT / ESTIMATED_FROM_DEPARTURE / NOT_STARTED / MISSING_UNREPORTED) açıkça raporlanır.
 */
export function calculateDriverBreakSchedule(params: {
  driverContinuousDrivingMin?: number | null;
  remainingDrivingMinutes: number;
  status?: ShipmentStatus;
  plannedDeparture?: Date;
  referenceTime: Date;
}): DriverBreakAssessment {
  const threshold = DRIVER_CONTINUOUS_DRIVING_LIMIT_MIN;
  const breakDuration = DRIVER_MANDATORY_BREAK_MIN;
  const isCompleted = params.status === 'DELIVERED' || params.status === 'CANCELLED';

  if (isCompleted) {
    return {
      ruleApplied: false,
      dataStatus: 'NOT_STARTED',
      reportedContinuousDrivingMin: params.driverContinuousDrivingMin ?? null,
      effectiveContinuousDrivingMin: 0,
      thresholdMinutes: threshold,
      breakDurationMinutes: breakDuration,
      immediateBreakRequired: false,
      overtimeMinutes: 0,
      requiredBreakCount: 0,
      mandatoryBreakMinutes: 0,
      complianceRiskPoints: 0,
      summary: 'Sevkiyat tamamlandığı/iptal edildiği için mola kuralı uygulanmadı.',
    };
  }

  let dataStatus: DrivingDataStatus;
  let effectiveCurrentDriving = 0;

  if (
    params.driverContinuousDrivingMin !== undefined &&
    params.driverContinuousDrivingMin !== null &&
    Number.isFinite(params.driverContinuousDrivingMin)
  ) {
    dataStatus = 'EXPLICIT';
    effectiveCurrentDriving = Math.max(0, Math.round(params.driverContinuousDrivingMin));
  } else if (params.status === 'PLANNED') {
    dataStatus = 'NOT_STARTED';
    effectiveCurrentDriving = 0;
  } else if (
    params.plannedDeparture &&
    params.referenceTime.getTime() > params.plannedDeparture.getTime()
  ) {
    // Mevcut takograf değeri girilmediyse çıkış saatinden tahmini aktif sürüş döngüsü çıkarılır (4.5s + 45dk = 315dk döngüsü)
    const elapsedMin = Math.round(
      (params.referenceTime.getTime() - params.plannedDeparture.getTime()) / 60_000
    );
    const cycleMod = elapsedMin % (threshold + breakDuration);
    effectiveCurrentDriving = Math.min(threshold, Math.max(0, cycleMod));
    dataStatus = 'ESTIMATED_FROM_DEPARTURE';
  } else {
    // Açık takograf süresi veya geçerli çıkış referansı yok: sessizce 0 varsaymak yerine eksik veri bildir
    dataStatus = 'MISSING_UNREPORTED';
    effectiveCurrentDriving = 0;
  }

  const remaining = Math.max(0, Math.round(params.remainingDrivingMinutes));
  let requiredBreakCount = 0;
  let immediateBreakRequired = false;
  let overtimeMinutes = 0;
  let activeCycleDriving = effectiveCurrentDriving;

  // 1) Mevcut kesintisiz sürüş halihazırda 270 dk (4,5 saat) sınırına ulaştıysa/aştıysa derhal 45 dk mola eklenir
  if (activeCycleDriving >= threshold) {
    immediateBreakRequired = true;
    overtimeMinutes = Math.max(0, activeCycleDriving - threshold);
    requiredBreakCount += 1;
    // Zorunlu 45 dk mola sonrası kesintisiz sürüş sayacı sıfırlanır (çift sayım engellenir)
    activeCycleDriving = 0;
  }

  // 2) Kalan sürüş süresinde 270 dk sınırına ulaşan tekrar eden sürüş blokları için zorunlu molalar eklenir
  if (remaining > 0) {
    const totalAfterImmediate = activeCycleDriving + remaining;
    if (totalAfterImmediate >= threshold) {
      requiredBreakCount += Math.floor(totalAfterImmediate / threshold);
    }
  }

  const mandatoryBreakMinutes = requiredBreakCount * breakDuration;
  const ruleApplied = requiredBreakCount > 0;

  let complianceRiskPoints = 0;
  if (overtimeMinutes > 0) {
    complianceRiskPoints = Math.min(12, 6 + Math.ceil(overtimeMinutes / 15) * 2);
  } else if (immediateBreakRequired) {
    complianceRiskPoints = 4;
  }

  let summary: string;
  if (dataStatus === 'MISSING_UNREPORTED') {
    summary =
      requiredBreakCount > 0
        ? `Önceki sürüş süresi bildirilmedi (eksik takograf verisi); yalnızca kalan rota sürüşü için ${requiredBreakCount} zorunlu mola (${mandatoryBreakMinutes} dk) eklendi.`
        : 'Önceki sürüş süresi bildirilmedi (eksik takograf verisi); kalan rota tek başına 4,5 saat eşiğini aşmadığı için mola eklenmedi.';
  } else if (overtimeMinutes > 0) {
    summary = `Sürücü 4,5 saat kesintisiz sürüş sınırını ${overtimeMinutes} dk aştı. Derhal 45 dk zorunlu mola dahil toplam ${requiredBreakCount} mola (${mandatoryBreakMinutes} dk) eklendi.`;
  } else if (immediateBreakRequired) {
    summary = `Sürücü 4,5 saat (270 dk) sınırına ulaştı. Toplam ${requiredBreakCount} zorunlu mola (${mandatoryBreakMinutes} dk) tahmini varışa eklendi.`;
  } else if (requiredBreakCount > 0) {
    summary = `Mevcut sürüş (${effectiveCurrentDriving} dk) + kalan sürüş (${remaining} dk) 4,5 saat sınırını aştığı için ${requiredBreakCount} zorunlu mola (${mandatoryBreakMinutes} dk) eklendi.`;
  } else {
    summary = `Toplam kesintisiz sürüş (${effectiveCurrentDriving + remaining} dk) 4,5 saat (270 dk) sınırının altında; ek mola gerekmiyor.`;
  }

  return {
    ruleApplied,
    dataStatus,
    reportedContinuousDrivingMin: params.driverContinuousDrivingMin ?? null,
    effectiveContinuousDrivingMin: effectiveCurrentDriving,
    thresholdMinutes: threshold,
    breakDurationMinutes: breakDuration,
    immediateBreakRequired,
    overtimeMinutes,
    requiredBreakCount,
    mandatoryBreakMinutes,
    complianceRiskPoints,
    summary,
  };
}

export async function getRiskConfig(): Promise<RiskConfigParams> {
  const existing = await prisma.riskConfig.findUnique({ where: { id: 'default' } });
  if (existing) {
    return {
      lowRiskMax: existing.lowRiskMax,
      mediumRiskMax: existing.mediumRiskMax,
      weightDelay: existing.weightDelay,
      weightTraffic: existing.weightTraffic,
      weightWeather: existing.weightWeather,
      weightBreakdown: existing.weightBreakdown,
      weightHistorical: existing.weightHistorical,
    };
  }

  const created = await prisma.riskConfig.create({
    data: {
      id: 'default',
      ...DEFAULT_RISK_CONFIG,
    },
  });

  return {
    lowRiskMax: created.lowRiskMax,
    mediumRiskMax: created.mediumRiskMax,
    weightDelay: created.weightDelay,
    weightTraffic: created.weightTraffic,
    weightWeather: created.weightWeather,
    weightBreakdown: created.weightBreakdown,
    weightHistorical: created.weightHistorical,
  };
}

/**
 * RG-RISK-1.1 — Deterministik, şeffaf ve Gemini'den tamamen bağımsız sevkiyat gecikme ve risk motoru.
 * 4,5 saat kesintisiz sürüş / 45 dakika zorunlu mola kuralını ve tutarlı operasyonel durum ayrımını uygular.
 * Not: Varsayılan 0-29 / 30-59 / 60-100 eşikleri bilimsel olarak doğrulanmış sabitler değil,
 * operasyon yöneticileri tarafından yapılandırılabilen başlangıç proje parametreleridir.
 */
export function calculateDeterministicRisk(
  input: RiskCalculationInput,
  config: RiskConfigParams = DEFAULT_RISK_CONFIG
): RiskCalculationOutput {
  const referenceTime = input.referenceTime ?? new Date();
  const weights = normalizeWeights(config);

  const trafficFactor = TRAFFIC_SPEED_FACTOR[input.trafficCondition];
  const weatherFactor = WEATHER_SPEED_FACTOR[input.weatherCondition];

  const isBreakdown = input.vehicleHasBreakdown || input.vehicleCondition === 'BREAKDOWN';
  const isVehicleWarning = !isBreakdown && input.vehicleCondition === 'WARNING';

  const vehicleFactor = isBreakdown ? 0.6 : isVehicleWarning ? 0.9 : 1.0;
  const repairBufferMinutes = isBreakdown ? 150 : isVehicleWarning ? 25 : 0;

  const rawEffectiveSpeed = input.averageSpeedKmh * trafficFactor * weatherFactor * vehicleFactor;
  const effectiveSpeedKmh = Math.max(12, Math.round(rawEffectiveSpeed * 10) / 10);

  const isCompleted = input.status === 'DELIVERED' || input.status === 'CANCELLED';

  const drivingMinutes =
    !isCompleted && input.remainingDistanceKm > 0
      ? Math.round((input.remainingDistanceKm / effectiveSpeedKmh) * 60)
      : 0;

  const driverBreak = calculateDriverBreakSchedule({
    driverContinuousDrivingMin: input.driverContinuousDrivingMin,
    remainingDrivingMinutes: drivingMinutes,
    status: input.status,
    plannedDeparture: input.plannedDeparture,
    referenceTime,
  });

  const historicalBufferMinutes = isCompleted
    ? 0
    : Math.round(Math.max(0, input.historicalRouteDelayMin) * 0.65);

  // Mola süresi tam olarak bir kez yolculuk süresine eklenir
  const estimatedTravelMinutes = isCompleted
    ? 0
    : drivingMinutes + driverBreak.mandatoryBreakMinutes + repairBufferMinutes + historicalBufferMinutes;

  const estimatedArrival = isCompleted
    ? input.plannedDelivery
    : new Date(referenceTime.getTime() + estimatedTravelMinutes * 60_000);

  const rawDeltaMinutes = Math.round(
    (estimatedArrival.getTime() - input.plannedDelivery.getTime()) / 60_000
  );
  const expectedDelayMinutes = isCompleted ? 0 : Math.max(0, rawDeltaMinutes);
  const alreadyPastDeadline = !isCompleted && referenceTime.getTime() > input.plannedDelivery.getTime();

  const deliveryDelayStatus: DeliveryDelayStatus = isCompleted
    ? 'ON_TIME'
    : alreadyPastDeadline || expectedDelayMinutes >= 45
      ? 'DELAYED'
      : expectedDelayMinutes > 0
        ? 'MINOR_DELAY'
        : 'ON_TIME';

  const delaySubScore = isCompleted ? 0 : computeDelaySubScore(expectedDelayMinutes, rawDeltaMinutes);
  const trafficSubScore = isCompleted ? 0 : TRAFFIC_SUB_SCORE[input.trafficCondition];
  const weatherSubScore = isCompleted ? 0 : WEATHER_SUB_SCORE[input.weatherCondition];
  const breakdownSubScore = isCompleted
    ? 0
    : isBreakdown
      ? 100
      : isVehicleWarning
        ? 50
        : 5;
  const historicalSubScore = isCompleted
    ? 0
    : Math.min(100, Math.round((Math.max(0, input.historicalRouteDelayMin) / 120) * 100));

  const weightedPoints = {
    delay: Math.round(delaySubScore * weights.delay * 10) / 10,
    traffic: Math.round(trafficSubScore * weights.traffic * 10) / 10,
    weather: Math.round(weatherSubScore * weights.weather * 10) / 10,
    breakdown: Math.round(breakdownSubScore * weights.breakdown * 10) / 10,
    historical: Math.round(historicalSubScore * weights.historical * 10) / 10,
  };

  const severeOperationalFlags = [
    trafficSubScore >= 70,
    weatherSubScore >= 75,
    breakdownSubScore >= 90,
    historicalSubScore >= 60,
    driverBreak.overtimeMinutes > 0,
  ].filter(Boolean).length;

  const severeTotalFlags = severeOperationalFlags + (delaySubScore >= 65 ? 1 : 0);
  const synergyBonus = isCompleted
    ? 0
    : severeTotalFlags >= 3
      ? 12
      : severeTotalFlags === 2
        ? 6
        : 0;

  const breakCompliancePoints = isCompleted ? 0 : driverBreak.complianceRiskPoints;

  const rawScore =
    weightedPoints.delay +
    weightedPoints.traffic +
    weightedPoints.weather +
    weightedPoints.breakdown +
    weightedPoints.historical +
    synergyBonus +
    breakCompliancePoints;

  const riskScore = isCompleted ? 0 : Math.max(0, Math.min(100, Math.round(rawScore)));

  let riskCategory: RiskLevel = 'LOW';
  if (riskScore > config.mediumRiskMax) {
    riskCategory = 'HIGH';
  } else if (riskScore > config.lowRiskMax) {
    riskCategory = 'MEDIUM';
  }

  // Birincil gecikme nedeni tespiti
  let primaryDelayFactor: DelayFactorCode = 'NONE';
  if (!isCompleted && (riskScore >= 20 || expectedDelayMinutes > 0 || driverBreak.overtimeMinutes > 0)) {
    if (severeOperationalFlags >= 2) {
      primaryDelayFactor = 'MULTIPLE_FACTORS';
    } else if (isBreakdown) {
      primaryDelayFactor = 'VEHICLE_BREAKDOWN';
    } else {
      const candidates: Array<{ factor: DelayFactorCode; score: number }> = [
        {
          factor: 'TRAFFIC',
          score: trafficSubScore >= 35 ? weightedPoints.traffic + trafficSubScore * 0.15 : 0,
        },
        {
          factor: 'WEATHER',
          score: weatherSubScore >= 32 ? weightedPoints.weather + weatherSubScore * 0.15 : 0,
        },
        { factor: 'VEHICLE_BREAKDOWN', score: isVehicleWarning ? weightedPoints.breakdown + 12 : 0 },
        {
          factor: 'HISTORICAL_ROUTE',
          score:
            input.historicalRouteDelayMin >= 35
              ? weightedPoints.historical + historicalSubScore * 0.12
              : 0,
        },
        {
          factor: 'DRIVER_BREAK_COMPLIANCE',
          score:
            driverBreak.mandatoryBreakMinutes > 0
              ? breakCompliancePoints + (driverBreak.mandatoryBreakMinutes >= 45 ? 14 : 0)
              : 0,
        },
        {
          factor: 'SCHEDULE_PRESSURE',
          score: expectedDelayMinutes > 0 ? weightedPoints.delay * 0.85 : 0,
        },
      ];
      candidates.sort((a, b) => b.score - a.score);
      primaryDelayFactor = candidates[0].score > 0 ? candidates[0].factor : 'SCHEDULE_PRESSURE';
    }
  }

  // Tutarlı Operasyonel Durum Türetme (V.1.0.3):
  // - DELAYED: Teslimat saati aşıldıysa veya beklenen gecikme >= 45 dk ise
  // - AT_RISK: Yalnızca risk seviyesi HIGH ise VEYA (MEDIUM risk + >=15 dk gecikme / acil zorunlu mola)
  // - LOW riskli bir sevkiyat ASLA AT_RISK olarak işaretlenmez; küçük sapmalar deliveryDelayStatus='MINOR_DELAY' ile ayrıştırılır.
  let suggestedStatus: ShipmentStatus = input.status ?? 'IN_TRANSIT';
  if (input.status !== 'DELIVERED' && input.status !== 'CANCELLED') {
    if (deliveryDelayStatus === 'DELAYED') {
      suggestedStatus = 'DELAYED';
    } else if (
      riskCategory === 'HIGH' ||
      (riskCategory === 'MEDIUM' && (expectedDelayMinutes >= 15 || driverBreak.immediateBreakRequired))
    ) {
      suggestedStatus = 'AT_RISK';
    } else if (input.status === 'PLANNED') {
      suggestedStatus = 'PLANNED';
    } else {
      suggestedStatus = 'IN_TRANSIT';
    }
  }

  const notes: string[] = [];
  if (driverBreak.dataStatus === 'ESTIMATED_FROM_DEPARTURE') {
    notes.push(
      `Sürücü kesintisiz sürüş verisi girilmediği için çıkış saatine göre tahmini ${driverBreak.effectiveContinuousDrivingMin} dk sürüş varsayıldı.`
    );
  } else if (driverBreak.dataStatus === 'MISSING_UNREPORTED') {
    notes.push(
      'Sürücü mevcut kesintisiz sürüş süresi bildirilmedi; kesin takograf analizi için sürüş süresi girilmelidir.'
    );
  }
  if (driverBreak.ruleApplied) {
    notes.push(driverBreak.summary);
  }
  if (isBreakdown) {
    notes.push('Araç arızası nedeniyle 150 dk teknik müdahale tamponu ve %40 hız düşüşü uygulandı.');
  } else if (isVehicleWarning) {
    notes.push('Araç teknik uyarısı nedeniyle 25 dk kontrol tamponu ve %10 hız düşüşü uygulandı.');
  }
  if (trafficSubScore >= 72) {
    notes.push('Yoğun/kilitli trafik koşulları etkin ortalama hızı düşürdü.');
  }
  if (weatherSubScore >= 58) {
    notes.push('Olumsuz hava koşulları sürüş güvenliği ve varış süresini etkiledi.');
  }
  if (input.historicalRouteDelayMin >= 30) {
    notes.push(`Güzergâh geçmişinde ortalama ${input.historicalRouteDelayMin} dk gecikme gözlemlendi.`);
  }
  if (synergyBonus > 0) {
    notes.push(
      `Birden fazla kritik risk faktörünün çakışması nedeniyle +${synergyBonus} bileşik risk puanı eklendi.`
    );
  }
  if (notes.length === 0) {
    notes.push('Sevkiyat mevcut parametrelerle planlanan zaman aralığında ilerlemektedir.');
  }

  return {
    calculationMethod: RISK_ENGINE_VERSION,
    effectiveSpeedKmh,
    estimatedTravelMinutes,
    estimatedArrival,
    expectedDelayMinutes,
    deliveryDelayStatus,
    mandatoryBreakMinutes: driverBreak.mandatoryBreakMinutes,
    requiredBreakCount: driverBreak.requiredBreakCount,
    driverBreak,
    riskScore,
    riskCategory,
    primaryDelayFactor,
    suggestedStatus,
    factorBreakdown: {
      engineVersion: RISK_ENGINE_VERSION,
      subScores: {
        delay: delaySubScore,
        traffic: trafficSubScore,
        weather: weatherSubScore,
        breakdown: breakdownSubScore,
        historical: historicalSubScore,
      },
      weightedPoints,
      synergyBonus,
      breakCompliancePoints,
      speedMultipliers: {
        traffic: trafficFactor,
        weather: weatherFactor,
        vehicle: vehicleFactor,
      },
      timeComponents: {
        drivingMinutes,
        mandatoryBreakMinutes: driverBreak.mandatoryBreakMinutes,
        repairBufferMinutes,
        historicalBufferMinutes,
      },
      driverBreak,
      deliveryDelayStatus,
      thresholdsUsed: {
        lowRiskMax: config.lowRiskMax,
        mediumRiskMax: config.mediumRiskMax,
      },
      weightsUsed: {
        delay: Math.round(weights.delay * 1000) / 1000,
        traffic: Math.round(weights.traffic * 1000) / 1000,
        weather: Math.round(weights.weather * 1000) / 1000,
        breakdown: Math.round(weights.breakdown * 1000) / 1000,
        historical: Math.round(weights.historical * 1000) / 1000,
      },
      notes,
    },
  };
}
