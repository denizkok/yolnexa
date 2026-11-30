import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Truck,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../lib/api';
import {
  DELAY_FACTOR_LABELS,
  formatDurationMinutes,
  formatShortTimeTR,
} from '../../lib/formatters';
import type { ReportSummary } from '../../types';
import { KpiCard } from '../../components/ui/KpiCard';
import { DataSourceTag, RiskBadge, StatusBadge } from '../../components/ui/RiskBadge';
import { EmptyState, ErrorBanner, PageSkeleton } from '../../components/ui/StateViews';
import { useToast } from '../../components/ui/ToastProvider';

interface ReportsPageProps {
  refreshSignal: number;
  onOpenShipmentDetail: (id: string) => void;
}

const TOOLTIP_STYLE = {
  backgroundColor: '#0b1629',
  border: '1px solid rgba(148, 163, 184, 0.28)',
  borderRadius: '6px',
  fontSize: '12px',
  color: '#f1f5f9',
};

const RISK_COLORS: Record<string, string> = {
  LOW: '#10b981',
  MEDIUM: '#f59e0b',
  HIGH: '#ef4444',
};

export function ReportsPage({ refreshSignal, onOpenShipmentDetail }: ReportsPageProps) {
  const { notify } = useToast();

  const [report, setReport] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [riskLevel, setRiskLevel] = useState('ALL');
  const [source, setSource] = useState('ALL');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getReportSummary({
        startDate,
        endDate,
        riskLevel,
        source,
      });
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rapor verileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, riskLevel, source]);

  useEffect(() => {
    void loadReport();
  }, [loadReport, refreshSignal]);

  const handleExportCsv = () => {
    const url = api.getCsvExportUrl({
      startDate,
      endDate,
      riskLevel,
      source,
    });
    const link = document.createElement('a');
    link.href = url;
    link.download = `rotaguard-rapor-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    notify('success', 'CSV raporu indiriliyor', 'Filtrelenmiş sevkiyat raporu UTF-8 CSV olarak hazırlandı.');
  };

  const hasFilters =
    Boolean(startDate) || Boolean(endDate) || riskLevel !== 'ALL' || source !== 'ALL';

  const clearFilters = () => {
    setStartDate('');
    setEndDate('');
    setRiskLevel('ALL');
    setSource('ALL');
  };

  if (loading && !report) return <PageSkeleton cards={4} />;
  if (error && !report) return <ErrorBanner message={error} onRetry={loadReport} />;
  if (!report) return null;

  return (
    <div className="space-y-5">
      {/* Filtreler ve CSV İndirme */}
      <div className="rg-panel p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="rep-start" className="mb-1 block text-xs text-slate-300">
                Başlangıç Tarihi (Planlanan Teslimat)
              </label>
              <input
                id="rep-start"
                type="date"
                className="rg-input font-mono-num w-44 py-1.5 text-xs"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="rep-end" className="mb-1 block text-xs text-slate-300">
                Bitiş Tarihi
              </label>
              <input
                id="rep-end"
                type="date"
                className="rg-input font-mono-num w-44 py-1.5 text-xs"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="rep-risk" className="mb-1 block text-xs text-slate-300">
                Risk Kategorisi
              </label>
              <select
                id="rep-risk"
                className="rg-select w-auto py-1.5 text-xs"
                value={riskLevel}
                onChange={(e) => setRiskLevel(e.target.value)}
              >
                <option value="ALL">Tüm Kategoriler</option>
                <option value="HIGH">Yüksek Risk</option>
                <option value="MEDIUM">Orta Risk</option>
                <option value="LOW">Düşük Risk</option>
              </select>
            </div>

            <div>
              <label htmlFor="rep-src" className="mb-1 block text-xs text-slate-300">
                Veri Kaynağı
              </label>
              <select
                id="rep-src"
                className="rg-select w-auto py-1.5 text-xs"
                value={source}
                onChange={(e) => setSource(e.target.value)}
              >
                <option value="ALL">Tümü</option>
                <option value="SIMULATED">Simülasyon Verisi</option>
                <option value="USER">Kullanıcı Kaydı</option>
              </select>
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="rg-btn rg-btn-ghost py-1.5 text-xs text-amber-300"
              >
                <X className="h-3.5 w-3.5" /> Temizle
              </button>
            )}
          </div>

          <button type="button" onClick={handleExportCsv} className="rg-btn rg-btn-primary">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            CSV Dışa Aktar
          </button>
        </div>
      </div>

      {/* Gerçek Veritabanı Özet Metrikleri */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Toplam Sevkiyat Sayısı"
          value={report.summary.totalShipments}
          detail={`Simülasyon: ${report.summary.simulatedCount} • Kullanıcı: ${report.summary.userCount}`}
          icon={<Truck className="h-4 w-4" />}
          accent="cyan"
        />
        <KpiCard
          label="Geciken Sevkiyat Sayısı"
          value={report.summary.delayedShipmentCount}
          detail="Tahmini gecikmesi 0 dk üzerinde"
          icon={<AlertTriangle className="h-4 w-4" />}
          accent="red"
        />
        <KpiCard
          label="Zamanında Teslimat Oranı"
          value={`%${report.summary.onTimeDeliveryRatio.toFixed(1)}`}
          detail={`${report.summary.onTimeShipmentCount} zamanında sevkiyat`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="green"
        />
        <KpiCard
          label="Ortalama Gecikme / Risk"
          value={formatDurationMinutes(report.summary.averageDelayMinutes)}
          detail={`Ortalama Risk Skoru: ${report.summary.averageRiskScore}/100`}
          icon={<Clock className="h-4 w-4" />}
          accent="amber"
        />
      </section>

      {report.summary.totalShipments === 0 ? (
        <EmptyState
          icon={<FileSpreadsheet className="h-5 w-5" />}
          title="Seçili filtrelere ait rapor kaydı bulunamadı"
          description="Tarih aralığını genişleterek veya risk/kaynak filtrelerini temizleyerek rapor oluşturabilirsiniz."
          action={
            <button type="button" onClick={clearFilters} className="rg-btn rg-btn-secondary">
              Filtreleri Sıfırla
            </button>
          }
        />
      ) : (
        <>
          {/* Grafikler */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rg-panel p-5 lg:col-span-7">
              <div className="mb-4">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                  <BarChart3 className="h-4 w-4 text-cyan-400" />
                  Sevkiyat Performans Trendi (Risk Skoru ve Tahmini Gecikme)
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Filtrelenmiş sevkiyatların veritabanındaki gerçek risk ve gecikme değerleri
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={report.performanceTrends}
                    margin={{ top: 8, right: 10, left: -12, bottom: 20 }}
                  >
                    <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
                    <XAxis
                      dataKey="shipmentCode"
                      angle={-30}
                      textAnchor="end"
                      height={48}
                      tick={{ fill: '#94a3b8', fontSize: 10 }}
                    />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar
                      dataKey="riskScore"
                      name="Risk Skoru (0-100)"
                      fill="#06b6d4"
                      radius={[3, 3, 0, 0]}
                    />
                    <Bar
                      dataKey="expectedDelayMinutes"
                      name="Tahmini Gecikme (dk)"
                      fill="#f59e0b"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rg-panel flex flex-col justify-between gap-4 p-5 lg:col-span-5">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Risk Dağılımı ve Gecikme Nedenleri
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Gerçek deterministik hesaplama çıktılarından özetlenmiştir
                </p>
              </div>

              <div className="h-36 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.riskDistribution} margin={{ top: 4, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="count" name="Sevkiyat Sayısı" radius={[4, 4, 0, 0]} maxBarSize={44}>
                      {report.riskDistribution.map((r) => (
                        <Cell key={r.level} fill={RISK_COLORS[r.level]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs">
                <p className="font-semibold text-slate-300">Gecikme Nedenleri Dökümü</p>
                {report.delayCauseDistribution.length === 0 ? (
                  <p className="text-[var(--text-muted)]">Gecikme nedeni kaydı bulunmuyor.</p>
                ) : (
                  report.delayCauseDistribution.map((c) => (
                    <div
                      key={c.code}
                      className="flex items-center justify-between rounded bg-[var(--bg-surface-2)]/50 px-2.5 py-1.5"
                    >
                      <span className="text-slate-200">{c.label}</span>
                      <span className="font-mono-num text-[var(--text-secondary)]">
                        {c.count} sevkiyat • Ort. {formatDurationMinutes(c.avgDelayMinutes)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Rapor Detay Tablosu */}
          <div className="rg-table-wrapper">
            <table className="rg-table rg-table-responsive">
              <thead>
                <tr>
                  <th>Sevkiyat ID</th>
                  <th>Güzergâh</th>
                  <th>Planlanan Teslimat</th>
                  <th>Durum</th>
                  <th>Tahmini Gecikme</th>
                  <th>Birincil Gecikme Nedeni</th>
                  <th>Risk</th>
                </tr>
              </thead>
              <tbody>
                {report.shipments.map((s) => (
                  <tr key={s.id}>
                    <th scope="row">
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenShipmentDetail(s.id)}
                          className="font-mono-num text-left text-xs font-semibold text-cyan-300 hover:underline"
                        >
                          {s.shipmentCode}
                        </button>
                        <DataSourceTag isSimulated={s.isSimulated} />
                      </div>
                    </th>
                    <td data-label="Güzergâh">
                      {s.originCity} → {s.destinationCity}
                    </td>
                    <td data-label="Teslimat" className="font-mono-num text-xs">
                      {formatShortTimeTR(s.plannedDelivery)}
                    </td>
                    <td data-label="Durum">
                      <StatusBadge status={s.status} />
                    </td>
                    <td data-label="Gecikme" className="font-mono-num text-xs text-amber-300">
                      {s.expectedDelayMinutes > 0
                        ? `+${formatDurationMinutes(s.expectedDelayMinutes)}`
                        : '0 dk'}
                    </td>
                    <td data-label="Neden" className="text-xs">
                      {DELAY_FACTOR_LABELS[s.primaryDelayFactor] ?? s.primaryDelayFactor}
                    </td>
                    <td data-label="Risk">
                      <RiskBadge level={s.riskLevel} score={s.riskScore} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
