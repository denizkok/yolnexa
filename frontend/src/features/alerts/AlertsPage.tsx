import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BellOff,
  BellRing,
  CheckCircle2,
  CheckCheck,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../../lib/api';
import { ALERT_TYPE_LABELS, formatDateTimeTR } from '../../lib/formatters';
import type { OperationalAlert } from '../../types';
import { KpiCard } from '../../components/ui/KpiCard';
import { DataSourceTag, SeverityBadge } from '../../components/ui/RiskBadge';
import { EmptyState, ErrorBanner, PageSkeleton } from '../../components/ui/StateViews';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/ToastProvider';

interface AlertsPageProps {
  refreshSignal: number;
  onDataChanged: () => void;
  onOpenShipmentDetail: (id: string) => void;
}

export function AlertsPage({
  refreshSignal,
  onDataChanged,
  onOpenShipmentDetail,
}: AlertsPageProps) {
  const { notify } = useToast();

  const [alerts, setAlerts] = useState<OperationalAlert[]>([]);
  const [summary, setSummary] = useState({
    totalCount: 0,
    unreviewedCount: 0,
    reviewedCount: 0,
    criticalUnreviewedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reviewFilter, setReviewFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [noteByAlertId, setNoteByAlertId] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reviewAllOpen, setReviewAllOpen] = useState(false);
  const [reviewingAll, setReviewingAll] = useState(false);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getAlerts({
        isReviewed: reviewFilter,
        severity: severityFilter,
        alertType: typeFilter,
        search,
      });
      setAlerts(res.alerts);
      setSummary(res.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Uyarı geçmişi yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [reviewFilter, severityFilter, typeFilter, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadAlerts(), 140);
    return () => window.clearTimeout(timer);
  }, [loadAlerts, refreshSignal]);

  const handleToggleReview = async (alert: OperationalAlert) => {
    setBusyId(alert.id);
    try {
      await api.reviewAlert(alert.id, {
        isReviewed: !alert.isReviewed,
        reviewedBy: 'Operasyon Yöneticisi',
        reviewNote: noteByAlertId[alert.id] || undefined,
      });
      notify(
        'success',
        alert.isReviewed ? 'Uyarı yeniden açıldı' : 'Uyarı incelendi olarak işaretlendi',
        alert.title
      );
      await loadAlerts();
      onDataChanged();
    } catch (err) {
      notify('error', 'Uyarı güncellenemedi', err instanceof Error ? err.message : 'Hata oluştu.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewAll = async () => {
    setReviewingAll(true);
    try {
      const res = await api.reviewAllAlerts('Operasyon Yöneticisi');
      notify(
        'success',
        'Tüm açık uyarılar incelendi işaretlendi',
        `${res.updatedCount} uyarı inceleme geçmişine aktarıldı.`
      );
      setReviewAllOpen(false);
      await loadAlerts();
      onDataChanged();
    } catch (err) {
      notify('error', 'Toplu işlem başarısız', err instanceof Error ? err.message : 'Hata oluştu.');
    } finally {
      setReviewingAll(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Uyarı Özet Kartları */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Toplam Uyarı Geçmişi"
          value={summary.totalCount}
          detail="SQLite veritabanında kayıtlı"
          icon={<BellRing className="h-4 w-4" />}
          accent="cyan"
        />
        <KpiCard
          label="İnceleme Bekleyen"
          value={summary.unreviewedCount}
          detail="Operatör aksiyonu bekleyen alarmlar"
          icon={<AlertTriangle className="h-4 w-4" />}
          accent="amber"
        />
        <KpiCard
          label="Kritik Aktif Uyarı"
          value={summary.criticalUnreviewedCount}
          detail="Yüksek öncelikli açık alarmlar"
          icon={<ShieldAlert className="h-4 w-4" />}
          accent="red"
        />
        <KpiCard
          label="İncelenen Uyarılar"
          value={summary.reviewedCount}
          detail="İncelemesi tamamlanan geçmiş"
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="green"
        />
      </section>

      {/* Filtre ve Toplu Aksiyon Çubuğu */}
      <div className="rg-panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative min-w-[210px] flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                aria-label="Uyarı ara"
                placeholder="Uyarı başlığı, mesaj veya sevkiyat kodu..."
                className="rg-input py-1.5 pl-9 text-xs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              aria-label="İnceleme durumu"
              className="rg-select w-auto py-1.5 text-xs"
              value={reviewFilter}
              onChange={(e) => setReviewFilter(e.target.value)}
            >
              <option value="ALL">Tüm Durumlar</option>
              <option value="false">İncelenmedi</option>
              <option value="true">İncelendi</option>
            </select>

            <select
              aria-label="Uyarı tipi"
              className="rg-select w-auto py-1.5 text-xs"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="ALL">Tüm Uyarı Tipleri</option>
              <option value="CRITICAL_SHIPMENT">Kritik Sevkiyat</option>
              <option value="HIGH_DELAY_RISK">Yüksek Gecikme Riski</option>
              <option value="VEHICLE_BREAKDOWN">Olası Araç Arızası</option>
              <option value="SEVERE_WEATHER">Şiddetli Hava Koşulu</option>
              <option value="DEADLINE_APPROACHING">Teslimat Süresi Yaklaşıyor</option>
            </select>

            <select
              aria-label="Önem derecesi"
              className="rg-select w-auto py-1.5 text-xs"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
            >
              <option value="ALL">Tüm Önem Düzeyleri</option>
              <option value="CRITICAL">Kritik</option>
              <option value="WARNING">Uyarı</option>
              <option value="INFO">Bilgi</option>
            </select>
          </div>

          {summary.unreviewedCount > 0 && (
            <button
              type="button"
              onClick={() => setReviewAllOpen(true)}
              className="rg-btn rg-btn-secondary py-1.5 text-xs"
            >
              <CheckCheck className="h-3.5 w-3.5 text-emerald-400" />
              Tümünü İncelendi İşaretle ({summary.unreviewedCount})
            </button>
          )}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadAlerts} />}

      {loading && alerts.length === 0 ? (
        <PageSkeleton cards={3} />
      ) : alerts.length === 0 ? (
        <EmptyState
          icon={<BellOff className="h-5 w-5" />}
          title="Eşleşen operasyonel uyarı bulunamadı"
          description="Seçilen filtrelere uygun alarm kaydı yok."
        />
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <article
              key={alert.id}
              className={`rg-panel p-4 transition-colors ${
                alert.isReviewed
                  ? 'opacity-80'
                  : alert.severity === 'CRITICAL'
                    ? 'border-red-500/35'
                    : 'border-amber-500/30'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge severity={alert.severity} />
                  <span className="rounded border border-[var(--border-default)] bg-[var(--bg-surface-2)] px-2 py-0.5 text-[11px] font-medium text-slate-200">
                    {ALERT_TYPE_LABELS[alert.alertType]}
                  </span>
                  <h2 className="text-sm font-semibold text-slate-100">{alert.title}</h2>
                  <DataSourceTag isSimulated={alert.isSimulated} />
                </div>
                <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                  {formatDateTimeTR(alert.createdAt)}
                </span>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {alert.message}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  {alert.shipment && (
                    <button
                      type="button"
                      onClick={() => onOpenShipmentDetail(alert.shipment!.id)}
                      className="font-mono-num font-semibold text-cyan-300 hover:underline"
                    >
                      {alert.shipment.shipmentCode} ({alert.shipment.originCity} →{' '}
                      {alert.shipment.destinationCity})
                    </button>
                  )}

                  {alert.isReviewed && alert.reviewedAt && (
                    <span className="text-[11px] text-emerald-300">
                      İncelendi: {formatDateTimeTR(alert.reviewedAt)}
                      {alert.reviewedBy ? ` • ${alert.reviewedBy}` : ''}
                      {alert.reviewNote ? ` — "${alert.reviewNote}"` : ''}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!alert.isReviewed && (
                    <input
                      type="text"
                      aria-label="İnceleme notu"
                      placeholder="İnceleme notu (opsiyonel)..."
                      className="rg-input w-56 py-1 text-xs"
                      value={noteByAlertId[alert.id] ?? ''}
                      onChange={(e) =>
                        setNoteByAlertId((prev) => ({ ...prev, [alert.id]: e.target.value }))
                      }
                    />
                  )}
                  <button
                    type="button"
                    disabled={busyId === alert.id}
                    onClick={() => handleToggleReview(alert)}
                    className={`rg-btn py-1.5 text-xs ${
                      alert.isReviewed ? 'rg-btn-ghost' : 'rg-btn-primary'
                    }`}
                  >
                    {alert.isReviewed ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" /> Tekrar Aç
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> İncelendi İşaretle
                      </>
                    )}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={reviewAllOpen}
        onCancel={() => setReviewAllOpen(false)}
        onConfirm={handleReviewAll}
        pending={reviewingAll}
        variant="primary"
        title="Tüm açık uyarıları incelendi olarak işaretle?"
        description={`İnceleme bekleyen ${summary.unreviewedCount} operasyonel uyarı geçmişe aktarılacaktır.`}
        confirmLabel="Tümünü İncelendi İşaretle"
        cancelLabel="Vazgeç"
      />
    </div>
  );
}
