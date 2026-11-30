import { prisma } from '../lib/prisma';
import type { RiskCalculationOutput } from './riskEngine';
import type { ShipmentStatus, VehicleCondition, WeatherCondition } from '../lib/validation';

export type AlertType =
  | 'HIGH_DELAY_RISK'
  | 'VEHICLE_BREAKDOWN'
  | 'SEVERE_WEATHER'
  | 'DEADLINE_APPROACHING'
  | 'CRITICAL_SHIPMENT';

export type AlertSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

interface AlertSyncContext {
  shipmentId: string;
  shipmentCode: string;
  originCity: string;
  destinationCity: string;
  plannedDelivery: Date;
  weatherCondition: WeatherCondition;
  vehicleHasBreakdown: boolean;
  vehicleCondition: VehicleCondition;
  vehicleBreakdownDetails?: string | null;
  status: ShipmentStatus;
  isSimulated: boolean;
  risk: RiskCalculationOutput;
  referenceTime?: Date;
}

interface CandidateAlert {
  alertType: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
}

export async function syncOperationalAlerts(ctx: AlertSyncContext): Promise<number> {
  if (ctx.status === 'DELIVERED' || ctx.status === 'CANCELLED') {
    return 0;
  }

  const now = ctx.referenceTime ?? new Date();
  const candidates: CandidateAlert[] = [];

  if (ctx.risk.riskScore >= 80 || ctx.risk.expectedDelayMinutes >= 150) {
    candidates.push({
      alertType: 'CRITICAL_SHIPMENT',
      severity: 'CRITICAL',
      title: `Kritik Sevkiyat Alarmı (${ctx.shipmentCode})`,
      message: `${ctx.originCity} → ${ctx.destinationCity} sevkiyatı ${ctx.risk.riskScore}/100 risk puanına ve tahmini ${ctx.risk.expectedDelayMinutes} dk gecikmeye ulaştı. Acil operasyonel inceleme gerekiyor.`,
    });
  } else if (ctx.risk.riskCategory === 'HIGH' || ctx.risk.expectedDelayMinutes >= 60) {
    candidates.push({
      alertType: 'HIGH_DELAY_RISK',
      severity: 'WARNING',
      title: `Yüksek Gecikme Riski (${ctx.shipmentCode})`,
      message: `${ctx.originCity} → ${ctx.destinationCity} güzergâhında tahmini ${ctx.risk.expectedDelayMinutes} dk gecikme öngörülüyor (Risk Puanı: ${ctx.risk.riskScore}/100).`,
    });
  }

  if (ctx.vehicleHasBreakdown || ctx.vehicleCondition === 'BREAKDOWN') {
    candidates.push({
      alertType: 'VEHICLE_BREAKDOWN',
      severity: 'CRITICAL',
      title: `Olası Araç Arızası Bildirimi (${ctx.shipmentCode})`,
      message: `${ctx.shipmentCode} sevkiyatındaki araçta arıza kaydı bulunuyor${
        ctx.vehicleBreakdownDetails ? `: ${ctx.vehicleBreakdownDetails}` : ''
      }. Teknik ekip ve yedek araç koordinasyonu önerilir.`,
    });
  }

  if (ctx.weatherCondition === 'STORM' || ctx.weatherCondition === 'SNOW') {
    const weatherLabel = ctx.weatherCondition === 'SNOW' ? 'Yoğun kar yağışı' : 'Şiddetli fırtına';
    candidates.push({
      alertType: 'SEVERE_WEATHER',
      severity: 'WARNING',
      title: `Şiddetli Hava Koşulu Riski (${ctx.shipmentCode})`,
      message: `${ctx.originCity} → ${ctx.destinationCity} hattında ${weatherLabel.toLowerCase()} nedeniyle sürüş güvenliği ve varış süresi risk altında.`,
    });
  }

  const minutesUntilDeadline = Math.round(
    (ctx.plannedDelivery.getTime() - now.getTime()) / 60_000
  );
  if (minutesUntilDeadline <= 180 && ctx.risk.expectedDelayMinutes > 0) {
    candidates.push({
      alertType: 'DEADLINE_APPROACHING',
      severity: minutesUntilDeadline <= 0 ? 'CRITICAL' : 'WARNING',
      title:
        minutesUntilDeadline <= 0
          ? `Teslimat Süresi Aşıldı (${ctx.shipmentCode})`
          : `Teslimat Süresi Yaklaşıyor (${ctx.shipmentCode})`,
      message:
        minutesUntilDeadline <= 0
          ? `${ctx.shipmentCode} sevkiyatının planlanan teslimat saati aşıldı. Tahmini toplam gecikme: ${ctx.risk.expectedDelayMinutes} dk.`
          : `${ctx.shipmentCode} sevkiyatının planlanan teslimatına ${minutesUntilDeadline} dk kaldı ve ${ctx.risk.expectedDelayMinutes} dk gecikme riski mevcut.`,
    });
  }

  if (candidates.length === 0) {
    return 0;
  }

  // Aynı sevkiyat + uyarı tipi için incelenmemiş aktif bir uyarı varsa tekrar oluşturma
  const existingUnreviewed = await prisma.operationalAlert.findMany({
    where: {
      shipmentId: ctx.shipmentId,
      isReviewed: false,
    },
    select: { alertType: true },
  });
  const existingTypes = new Set(existingUnreviewed.map((a) => a.alertType));

  const toCreate = candidates.filter((c) => !existingTypes.has(c.alertType));
  if (toCreate.length === 0) {
    return 0;
  }

  await prisma.operationalAlert.createMany({
    data: toCreate.map((c) => ({
      shipmentId: ctx.shipmentId,
      alertType: c.alertType,
      severity: c.severity,
      title: c.title,
      message: c.message,
      isSimulated: ctx.isSimulated,
    })),
  });

  return toCreate.length;
}
