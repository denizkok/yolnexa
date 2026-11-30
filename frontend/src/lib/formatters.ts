import type {
  ActionCategory,
  AlertSeverity,
  AlertType,
  ApprovalStatus,
  PriorityLevel,
  RiskLevel,
  ShipmentStatus,
  TrafficCondition,
  VehicleCondition,
  WeatherCondition,
} from '../types';

export const STATUS_LABELS: Record<ShipmentStatus, string> = {
  PLANNED: 'Planlandı',
  IN_TRANSIT: 'Yolda',
  AT_RISK: 'Risk Altında',
  DELAYED: 'Gecikiyor',
  DELIVERED: 'Teslim Edildi',
  CANCELLED: 'İptal Edildi',
};

export const RISK_LABELS: Record<RiskLevel, string> = {
  LOW: 'Düşük Risk',
  MEDIUM: 'Orta Risk',
  HIGH: 'Yüksek Risk',
};

export const TRAFFIC_LABELS: Record<TrafficCondition, string> = {
  LOW: 'Akıcı',
  MODERATE: 'Orta Yoğun',
  HEAVY: 'Yoğun',
  SEVERE: 'Kilitli / Kritik',
};

export const WEATHER_LABELS: Record<WeatherCondition, string> = {
  CLEAR: 'Açık',
  RAIN: 'Yağmurlu',
  FOG: 'Yoğun Sis',
  STORM: 'Fırtına',
  SNOW: 'Kar Yağışı',
};

export const VEHICLE_CONDITION_LABELS: Record<VehicleCondition, string> = {
  NORMAL: 'Normal',
  WARNING: 'Teknik Uyarı',
  BREAKDOWN: 'Arızalı',
};

export const DELAY_FACTOR_LABELS: Record<string, string> = {
  NONE: 'Gecikme Yok',
  TRAFFIC: 'Trafik Yoğunluğu',
  WEATHER: 'Olumsuz Hava Koşulları',
  VEHICLE_BREAKDOWN: 'Araç Arızası',
  HISTORICAL_ROUTE: 'Tarihsel Rota Gecikmesi',
  SCHEDULE_PRESSURE: 'Süre / Plan Baskısı',
  DRIVER_BREAK_COMPLIANCE: 'Sürücü Zorunlu Mola / Takograf',
  MULTIPLE_FACTORS: 'Çoklu Risk Faktörü',
};

export const DELIVERY_DELAY_STATUS_LABELS: Record<string, string> = {
  ON_TIME: 'Zamanında',
  MINOR_DELAY: 'Hafif Sapma (<45 dk)',
  DELAYED: 'Gecikiyor (≥45 dk)',
};

export const DRIVING_DATA_STATUS_LABELS: Record<string, string> = {
  EXPLICIT: 'Kayıtlı Takograf Verisi',
  ESTIMATED_FROM_DEPARTURE: 'Çıkış Saatinden Tahmini',
  NOT_STARTED: 'Sevkiyat Başlamadı / Tamamlandı',
  MISSING_UNREPORTED: 'Bildirilmedi (Eksik Veri)',
};

export const ALERT_TYPE_LABELS: Record<AlertType, string> = {
  HIGH_DELAY_RISK: 'Yüksek Gecikme Riski',
  VEHICLE_BREAKDOWN: 'Olası Araç Arızası',
  SEVERE_WEATHER: 'Şiddetli Hava Koşulu',
  DEADLINE_APPROACHING: 'Teslimat Süresi Yaklaşıyor',
  CRITICAL_SHIPMENT: 'Kritik Sevkiyat',
};

export const ALERT_SEVERITY_LABELS: Record<AlertSeverity, string> = {
  INFO: 'Bilgi',
  WARNING: 'Uyarı',
  CRITICAL: 'Kritik',
};

export const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  LOW: 'Düşük Öncelik',
  MEDIUM: 'Orta Öncelik',
  HIGH: 'Yüksek Öncelik',
  CRITICAL: 'Kritik Öncelik',
};

export const ACTION_CATEGORY_LABELS: Record<ActionCategory, string> = {
  ALTERNATIVE_ROUTE: 'Alternatif Rota Değerlendirmesi',
  CUSTOMER_NOTIFICATION: 'Müşteri Gecikme Bilgilendirmesi',
  TECHNICAL_INSPECTION: 'Araç Teknik Kontrolü',
  OPERATIONS_REVIEW: 'Operasyon Ekibi İncelemesi',
  DISPATCH_SUPPORT: 'Sevk ve Destek Koordinasyonu',
};

export const APPROVAL_STATUS_LABELS: Record<ApprovalStatus, string> = {
  PENDING: 'İnsan Onayı Bekliyor',
  APPROVED: 'Onaylandı',
  REJECTED: 'Reddedildi',
  IMPLEMENTED: 'Uygulandı',
};

export function formatDateTimeTR(iso: string | Date | null | undefined): string {
  if (!iso) return '—';
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortTimeTR(iso: string | Date | null | undefined): string {
  if (!iso) return '—';
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDurationMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0 dk';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins} dk`;
  if (mins === 0) return `${hrs} sa`;
  return `${hrs} sa ${mins} dk`;
}

export function toDateTimeLocalValue(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function getRiskColorHex(level: RiskLevel): string {
  if (level === 'HIGH') return '#ef4444';
  if (level === 'MEDIUM') return '#f59e0b';
  return '#10b981';
}
