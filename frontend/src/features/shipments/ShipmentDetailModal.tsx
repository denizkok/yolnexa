import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  Clock,
  Loader2,
  MapPin,
  RefreshCw,
  Sparkles,
  Truck,
  User,
  Wrench,
} from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import {
  ACTION_CATEGORY_LABELS,
  DELAY_FACTOR_LABELS,
  DELIVERY_DELAY_STATUS_LABELS,
  DRIVING_DATA_STATUS_LABELS,
  formatDateTimeTR,
  formatDurationMinutes,
  TRAFFIC_LABELS,
  VEHICLE_CONDITION_LABELS,
  WEATHER_LABELS,
} from '../../lib/formatters';
import type { FactorBreakdown, Shipment } from '../../types';
import { ModalDialog } from '../../components/ui/ModalDialog';
import {
  AiSourceTag,
  ApprovalBadge,
  DataSourceTag,
  PriorityBadge,
  RiskBadge,
  SeverityBadge,
  StatusBadge,
} from '../../components/ui/RiskBadge';
import { ErrorBanner } from '../../components/ui/StateViews';
import { useToast } from '../../components/ui/ToastProvider';

interface ShipmentDetailModalProps {
  shipmentId: string | null;
  onClose: () => void;
  onUpdated: () => void;
}

function parseBreakdown(jsonStr?: string): FactorBreakdown | null {
  if (!jsonStr) return null;
  try {
    return JSON.parse(jsonStr) as FactorBreakdown;
  } catch {
    return null;
  }
}

export function ShipmentDetailModal({
  shipmentId,
  onClose,
  onUpdated,
}: ShipmentDetailModalProps) {
  const { notify } = useToast();
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [n8nWarning, setN8nWarning] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!shipmentId) return;
    setLoading(true);
    setError(null);
    setN8nWarning(null);
    try {
      const detail = await api.getShipmentDetail(shipmentId);
      setShipment(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sevkiyat detayı alınamadı.');
    } finally {
      setLoading(false);
    }
  }, [shipmentId]);

  useEffect(() => {
    if (shipmentId) {
      void loadDetail();
    } else {
      setShipment(null);
    }
  }, [shipmentId, loadDetail]);

  const handleDeterministicAnalyze = async () => {
    if (!shipmentId) return;
    setAnalyzing(true);
    setN8nWarning(null);
    try {
      const res = await api.analyzeShipment(shipmentId);
      notify(
        'success',
        'Deterministik risk analizi tamamlandı',
        `${res.shipment.shipmentCode} yeni risk skoru: ${res.shipment.riskScore}/100.`
      );
      await loadDetail();
      onUpdated();
    } catch (err) {
      notify('error', 'Risk analizi başarısız', err instanceof Error ? err.message : 'Hata oluştu.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAiAnalyze = async () => {
    if (!shipmentId) return;
    setAiAnalyzing(true);
    setN8nWarning(null);
    try {
      const res = await api.aiAnalyzeShipment(shipmentId);
      notify(
        'success',
        'Canlı n8n + Gemini analizi tamamlandı',
        `${res.shipment.shipmentCode} için yeni operasyon önerisi SQLite veritabanına kaydedildi.`
      );
      await loadDetail();
      onUpdated();
    } catch (err) {
      if (err instanceof ApiError && (err.status === 503 || err.status === 502)) {
        setN8nWarning(err.message);
        await loadDetail();
        onUpdated();
      } else {
        notify('error', 'AI analizi başarısız', err instanceof Error ? err.message : 'Hata oluştu.');
      }
    } finally {
      setAiAnalyzing(false);
    }
  };

  const latestAnalysis = shipment?.riskAnalyses?.[0];
  const breakdown = parseBreakdown(latestAnalysis?.factorBreakdownJson);

  return (
    <ModalDialog
      open={Boolean(shipmentId)}
      onClose={onClose}
      size="lg"
      title={
        shipment
          ? `Sevkiyat Detayı — ${shipment.shipmentCode}`
          : 'Sevkiyat Detayı Yükleniyor...'
      }
      subtitle={
        shipment
          ? `${shipment.originCity} → ${shipment.destinationCity} | ${shipment.currentLocation}`
          : undefined
      }
      footer={
        shipment ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDeterministicAnalyze}
                disabled={analyzing || aiAnalyzing}
                className="rg-btn rg-btn-secondary"
              >
                {analyzing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Deterministik Risk Analizi
              </button>
              <button
                type="button"
                onClick={handleAiAnalyze}
                disabled={analyzing || aiAnalyzing}
                className="rg-btn rg-btn-primary"
              >
                {aiAnalyzing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                n8n + Gemini AI Analizi Başlat
              </button>
            </div>
            <button type="button" onClick={onClose} className="rg-btn rg-btn-ghost">
              Kapat
            </button>
          </div>
        ) : undefined
      }
    >
      {loading && !shipment && (
        <div className="flex items-center justify-center py-12 text-sm text-[var(--text-secondary)]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-cyan-400" />
          Sevkiyat kayıtları yükleniyor...
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={loadDetail} />}

      {shipment && (
        <div className="space-y-5">
          {/* Üst Durum Rozetleri */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <RiskBadge level={shipment.riskLevel} score={shipment.riskScore} />
              <StatusBadge status={shipment.status} />
              <DataSourceTag isSimulated={shipment.isSimulated} />
            </div>
            <span className="text-xs text-[var(--text-muted)]">
              Birincil Etken:{' '}
              <strong className="text-slate-200">
                {DELAY_FACTOR_LABELS[shipment.primaryDelayFactor] ?? shipment.primaryDelayFactor}
              </strong>
            </span>
          </div>

          {/* n8n Bağlantı Uyarısı (Sahte Gemini Yanıtı Asla Gösterilmez) */}
          {n8nWarning && (
            <div
              role="alert"
              className="rounded-md border border-amber-500/40 bg-amber-950/35 p-3.5 text-xs text-amber-100"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <p className="font-semibold text-amber-200">
                    Canlı Gemini Analizi Gerçekleştirilemedi (n8n Bağlantı Uyarısı)
                  </p>
                  <p className="mt-1 leading-relaxed text-amber-100/90">{n8nWarning}</p>
                  <p className="mt-1 text-[11px] text-amber-300/90">
                    Not: Sahte Gemini çıktısı üretilmemiştir. Deterministik hesaplama güncellenerek
                    SQLite veritabanına kaydedilmiştir.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Temel Operasyon Bilgileri */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rg-panel-sub p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
                <Clock className="h-3.5 w-3.5" /> Zamanlama ve Mesafe
              </div>
              <dl className="mt-2.5 space-y-1.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Planlanan Çıkış:</dt>
                  <dd className="font-mono-num text-slate-200">
                    {formatDateTimeTR(shipment.plannedDeparture)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Planlanan Teslimat:</dt>
                  <dd className="font-mono-num text-slate-200">
                    {formatDateTimeTR(shipment.plannedDelivery)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Tahmini Varış (ETA):</dt>
                  <dd className="font-mono-num font-semibold text-cyan-200">
                    {formatDateTimeTR(shipment.estimatedArrival)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Tahmini Gecikme:</dt>
                  <dd className="font-mono-num font-semibold text-amber-300">
                    {shipment.expectedDelayMinutes > 0
                      ? `+${formatDurationMinutes(shipment.expectedDelayMinutes)}`
                      : 'Zamanında'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Kalan Mesafe / Hız:</dt>
                  <dd className="font-mono-num text-slate-200">
                    {shipment.remainingDistanceKm} km • {shipment.averageSpeedKmh} km/s
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rg-panel-sub p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
                <MapPin className="h-3.5 w-3.5" /> Çevresel ve Rota Koşulları
              </div>
              <dl className="mt-2.5 space-y-1.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Trafik:</dt>
                  <dd className="text-slate-200">{TRAFFIC_LABELS[shipment.trafficCondition]}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Hava Durumu:</dt>
                  <dd className="text-slate-200">{WEATHER_LABELS[shipment.weatherCondition]}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Tarihsel Rota Gecikmesi:</dt>
                  <dd className="font-mono-num text-slate-200">
                    {shipment.historicalRouteDelayMin} dk
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Koordinat (Simülasyon):</dt>
                  <dd className="font-mono-num text-slate-300">
                    {shipment.currentLat.toFixed(4)}, {shipment.currentLng.toFixed(4)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Müşteri:</dt>
                  <dd className="truncate text-slate-200">{shipment.customerName || '—'}</dd>
                </div>
              </dl>
            </div>

            <div className="rg-panel-sub p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
                <Truck className="h-3.5 w-3.5" /> Araç ve Sürücü
              </div>
              <dl className="mt-2.5 space-y-1.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Plaka:</dt>
                  <dd className="font-mono-num font-semibold text-slate-100">
                    {shipment.vehicle.plateNumber}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Model:</dt>
                  <dd className="truncate text-slate-200">{shipment.vehicle.model}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Araç Durumu:</dt>
                  <dd
                    className={
                      shipment.vehicle.hasBreakdown
                        ? 'font-semibold text-red-300'
                        : 'text-emerald-300'
                    }
                  >
                    {VEHICLE_CONDITION_LABELS[shipment.vehicle.condition]}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Sürücü:</dt>
                  <dd className="flex items-center gap-1 text-slate-200">
                    <User className="h-3 w-3 text-slate-400" />
                    {shipment.driver.fullName}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Telefon:</dt>
                  <dd className="font-mono-num text-slate-300">{shipment.driver.phone}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-muted)]">Kesintisiz Sürüş:</dt>
                  <dd className="font-mono-num text-cyan-200">
                    {shipment.driverContinuousDrivingMin !== undefined &&
                    shipment.driverContinuousDrivingMin !== null
                      ? formatDurationMinutes(shipment.driverContinuousDrivingMin)
                      : breakdown?.driverBreak
                        ? `${formatDurationMinutes(breakdown.driverBreak.effectiveContinuousDrivingMin)} (${DRIVING_DATA_STATUS_LABELS[breakdown.driverBreak.dataStatus]})`
                        : 'Bildirilmedi'}
                  </dd>
                </div>
              </dl>
              {shipment.vehicle.breakdownDetails && (
                <div className="mt-2 flex items-start gap-1.5 rounded border border-red-500/30 bg-red-950/30 p-2 text-[11px] text-red-200">
                  <Wrench className="mt-0.5 h-3 w-3 shrink-0 text-red-400" />
                  <span>{shipment.vehicle.breakdownDetails}</span>
                </div>
              )}
            </div>
          </div>

          {/* Şeffaf Deterministik Skor Dağılımı */}
          {breakdown && latestAnalysis && (
            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-cyan-300">
                  <BrainCircuit className="h-4 w-4" />
                  Deterministik Risk Hesaplama Dökümü ({latestAnalysis.calculationMethod})
                </h2>
                <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                  Etkin Hız: {latestAnalysis.effectiveSpeedKmh} km/s • Tahmini Süre:{' '}
                  {formatDurationMinutes(latestAnalysis.estimatedTravelMinutes)}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {[
                  { label: 'Gecikme Katkısı', pts: breakdown.weightedPoints.delay, sub: breakdown.subScores.delay },
                  { label: 'Trafik Katkısı', pts: breakdown.weightedPoints.traffic, sub: breakdown.subScores.traffic },
                  { label: 'Hava Katkısı', pts: breakdown.weightedPoints.weather, sub: breakdown.subScores.weather },
                  { label: 'Araç Arıza Katkısı', pts: breakdown.weightedPoints.breakdown, sub: breakdown.subScores.breakdown },
                  { label: 'Tarihsel Katkı', pts: breakdown.weightedPoints.historical, sub: breakdown.subScores.historical },
                ].map((f) => (
                  <div
                    key={f.label}
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-1)] p-2.5"
                  >
                    <div className="text-[11px] text-[var(--text-muted)]">{f.label}</div>
                    <div className="font-mono-num mt-1 text-base font-semibold text-slate-100">
                      +{f.pts}
                    </div>
                    <div className="font-mono-num text-[10px] text-[var(--text-muted)]">
                      Alt puan: {f.sub}/100
                    </div>
                  </div>
                ))}
              </div>

              {breakdown.driverBreak && (
                <div className="mt-3 grid grid-cols-1 gap-2.5 rounded border border-cyan-500/25 bg-cyan-950/15 p-3 text-xs sm:grid-cols-4">
                  <div>
                    <div className="text-[11px] text-cyan-300/80">Sürücü Mola Kuralı (4,5s/45dk)</div>
                    <div className="mt-0.5 font-semibold text-cyan-100">
                      {breakdown.driverBreak.ruleApplied ? 'Uygulandı' : 'Ek Mola Gerekmedi'}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      {DRIVING_DATA_STATUS_LABELS[breakdown.driverBreak.dataStatus]}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Gerekli Mola Süresi</div>
                    <div className="font-mono-num mt-0.5 font-semibold text-cyan-200">
                      {breakdown.driverBreak.mandatoryBreakMinutes > 0
                        ? `+${formatDurationMinutes(breakdown.driverBreak.mandatoryBreakMinutes)} (${breakdown.driverBreak.requiredBreakCount}×45 dk)`
                        : '0 dk'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Yolculuk Süresi Dökümü</div>
                    <div className="font-mono-num mt-0.5 text-slate-200">
                      Sürüş {formatDurationMinutes(breakdown.timeComponents.drivingMinutes)} + Mola{' '}
                      {formatDurationMinutes(breakdown.timeComponents.mandatoryBreakMinutes ?? 0)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Teslimat Gecikme Durumu</div>
                    <div className="mt-0.5 font-medium text-amber-200">
                      {breakdown.deliveryDelayStatus
                        ? DELIVERY_DELAY_STATUS_LABELS[breakdown.deliveryDelayStatus]
                        : shipment.expectedDelayMinutes > 0
                          ? 'Gecikiyor'
                          : 'Zamanında'}
                    </div>
                  </div>
                </div>
              )}

              <ul className="mt-3 space-y-1 text-xs text-[var(--text-secondary)]">
                {breakdown.notes.map((note, idx) => (
                  <li key={idx}>• {note}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Sevkiyata Ait AI Önerileri */}
          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-300">
              AI Operasyon Önerileri ({shipment.recommendations?.length ?? 0})
            </h2>
            {!shipment.recommendations || shipment.recommendations.length === 0 ? (
              <p className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/30 p-3 text-xs text-[var(--text-muted)]">
                Bu sevkiyat için henüz AI önerisi oluşturulmamış. Yukarıdaki{' '}
                <strong>n8n + Gemini AI Analizi Başlat</strong> düğmesiyle canlı analiz
                tetikleyebilirsiniz.
              </p>
            ) : (
              <div className="space-y-2.5">
                {shipment.recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/50 p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <PriorityBadge priority={rec.priority} />
                        <ApprovalBadge status={rec.approvalStatus} />
                        <span className="text-[11px] text-cyan-300">
                          {ACTION_CATEGORY_LABELS[rec.actionCategory]}
                        </span>
                      </div>
                      <AiSourceTag source={rec.source} />
                    </div>
                    <p className="mt-2 font-medium text-slate-100">{rec.recommendedAction}</p>
                    <p className="mt-1 text-[var(--text-secondary)]">{rec.riskExplanation}</p>
                    <p className="mt-2 text-[11px] text-amber-300/90">
                      * Bu öneri yapay zekâ destekli bir karar destek çıktısıdır; operasyonel uygulama
                      için insan onayı gerektirir.
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sevkiyata Ait Uyarı Geçmişi */}
          {shipment.alerts && shipment.alerts.length > 0 && (
            <div>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-300">
                İlişkili Operasyonel Uyarılar ({shipment.alerts.length})
              </h2>
              <div className="space-y-2">
                {shipment.alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/40 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={alert.severity} />
                      <span className="font-medium text-slate-200">{alert.title}</span>
                    </div>
                    <span className={alert.isReviewed ? 'text-emerald-300' : 'text-amber-300'}>
                      {alert.isReviewed ? 'İncelendi' : 'İncelenmedi'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </ModalDialog>
  );
}
