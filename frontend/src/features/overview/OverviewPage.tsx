import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
  Sparkles,
  Truck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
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
import type { DashboardOverview, PageKey } from '../../types';
import { KpiCard } from '../../components/ui/KpiCard';
import {
  AiSourceTag,
  ApprovalBadge,
  DataSourceTag,
  PriorityBadge,
  RiskBadge,
  SeverityBadge,
  StatusBadge,
} from '../../components/ui/RiskBadge';
import {
  EmptyState,
  ErrorBanner,
  N8nStatusBanner,
  PageSkeleton,
} from '../../components/ui/StateViews';

interface OverviewPageProps {
  refreshSignal: number;
  onNavigate: (page: PageKey) => void;
  onOpenShipmentDetail: (shipmentId: string) => void;
}

const RISK_PIE_COLORS: Record<string, string> = {
  LOW: '#10b981',
  MEDIUM: '#f59e0b',
  HIGH: '#ef4444',
};

const TOOLTIP_STYLE = {
  backgroundColor: '#0b1629',
  border: '1px solid rgba(148, 163, 184, 0.28)',
  borderRadius: '6px',
  fontSize: '12px',
  color: '#f1f5f9',
};

export function OverviewPage({
  refreshSignal,
  onNavigate,
  onOpenShipmentDetail,
}: OverviewPageProps) {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const overview = await api.getDashboardOverview();
      setData(overview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operasyon verileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshSignal]);

  if (loading && !data) {
    return <PageSkeleton cards={5} />;
  }

  if (error && !data) {
    return <ErrorBanner message={error} onRetry={loadData} />;
  }

  if (!data) return null;

  const { kpis } = data;
  const totalRiskCount = data.riskDistribution.reduce((acc, r) => acc + r.count, 0);

  return (
    <div className="space-y-5">
      {/* Veri Kaynağı ve n8n Şeffaflık Çubuğu */}
      <div className="space-y-2.5">
        {kpis.simulatedShipmentsCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-cyan-500/25 bg-cyan-950/20 px-4 py-2 text-xs text-cyan-100">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
              <span>
                Gösterge panelindeki tüm metrikler SQLite veritabanından canlı olarak hesaplanır.
                Başlangıç veri seti <strong className="font-semibold">simülasyon demo verisi</strong>{' '}
                içermektedir ({kpis.simulatedShipmentsCount} simülasyon, {kpis.userShipmentsCount}{' '}
                kullanıcı kaydı).
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('shipments')}
              className="text-xs font-medium text-cyan-300 underline-offset-4 hover:underline"
            >
              Sevkiyatları Yönet
            </button>
          </div>
        )}
        <N8nStatusBanner status={data.n8nStatus} />
      </div>

      {/* 5 Temel Operasyonel KPI Kartı */}
      <section aria-label="Temel performans göstergeleri" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          label="Aktif Sevkiyat Sayısı"
          value={kpis.activeShipmentsCount}
          detail={`Toplam ${kpis.totalShipments} kayıt içinde`}
          icon={<Truck className="h-4 w-4" aria-hidden="true" />}
          accent="cyan"
        />
        <KpiCard
          label="Zamanında Teslimat Oranı"
          value={`%${kpis.onTimeDeliveryRate.toFixed(1)}`}
          detail="İptal edilmeyen sevkiyatlar bazında"
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          accent={kpis.onTimeDeliveryRate >= 70 ? 'green' : 'amber'}
        />
        <KpiCard
          label="Yüksek Riskli Sevkiyat"
          value={kpis.highRiskShipmentsCount}
          detail="60–100 puan bandındaki sevkiyatlar"
          icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
          accent="red"
        />
        <KpiCard
          label="Geciken Sevkiyat Sayısı"
          value={kpis.delayedShipmentsCount}
          detail="Planlanan teslimat süresini aşan"
          icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
          accent="amber"
        />
        <KpiCard
          label="Ortalama Tahmini Gecikme"
          value={formatDurationMinutes(kpis.averageEstimatedDelayMin)}
          detail="Aktif sevkiyatların ortalaması"
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          accent="slate"
        />
      </section>

      {/* Grafikler: Sevkiyat Performansı + Risk Dağılımı */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rg-panel p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Sevkiyat Performans Grafiği</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Durumlara göre sevkiyat adedi ve ortalama deterministik risk puanı
              </p>
            </div>
            <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
              SQLite Canlı Özet
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.performanceByStatus}
                margin={{ top: 8, right: 12, left: -14, bottom: 4 }}
              >
                <CartesianGrid stroke="rgba(148,163,184,0.1)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 100]}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="count"
                  name="Sevkiyat Adedi"
                  fill="#06b6d4"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={38}
                />
                <Bar
                  yAxisId="right"
                  dataKey="avgRiskScore"
                  name="Ort. Risk Skoru"
                  fill="#f59e0b"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={38}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rg-panel p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Risk Dağılımı</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Deterministik skor kategorilerine göre filo dağılımı
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('risk-analysis')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              Eşikleri İncele
            </button>
          </div>

          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.riskDistribution}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {data.riskDistribution.map((entry) => (
                      <Cell key={entry.level} fill={RISK_PIE_COLORS[entry.level]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-3">
              {data.riskDistribution.map((item) => {
                const pct =
                  totalRiskCount > 0 ? Math.round((item.count / totalRiskCount) * 100) : 0;
                return (
                  <div
                    key={item.level}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/70 p-2.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-medium text-slate-200">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: RISK_PIE_COLORS[item.level] }}
                        />
                        {item.label}
                      </span>
                      <span className="font-mono-num font-semibold text-slate-100">
                        {item.count} <span className="text-[var(--text-muted)]">(%{pct})</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Gecikme Nedenleri Grafiği + En Yüksek Riskli Sevkiyatlar */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rg-panel p-5 lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-100">Gecikme Nedenleri Grafiği</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Risk taşıyan sevkiyatlardaki birincil gecikme etkenleri
            </p>
          </div>
          {data.delayCauses.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="Aktif gecikme nedeni bulunmuyor"
              description="Tüm sevkiyatlar düşük riskli ve zamanında ilerliyor."
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.delayCauses}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid stroke="rgba(148,163,184,0.1)" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={142}
                    tick={{ fill: '#cbd5e1', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  />
                  <Bar
                    dataKey="count"
                    name="Sevkiyat Sayısı"
                    fill="#ef4444"
                    radius={[0, 4, 4, 0]}
                    barSize={20}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rg-panel p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Öncelikli Riskli Sevkiyatlar
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Deterministik risk puanına göre yakın takip gerektiren aktif sevkiyatlar
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('shipments')}
              className="rg-btn rg-btn-ghost text-xs text-cyan-300"
            >
              Tümünü Gör <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="rg-table">
              <thead>
                <tr>
                  <th>Sevkiyat</th>
                  <th>Güzergâh</th>
                  <th>Durum</th>
                  <th>Tahmini Gecikme</th>
                  <th>Risk</th>
                </tr>
              </thead>
              <tbody>
                {data.topRiskShipments.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => onOpenShipmentDetail(s.id)}
                    className="cursor-pointer"
                  >
                    <th>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-cyan-300">{s.shipmentCode}</span>
                        <DataSourceTag isSimulated={s.isSimulated} />
                      </div>
                    </th>
                    <td>
                      <div className="font-medium text-slate-200">
                        {s.originCity} → {s.destinationCity}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {DELAY_FACTOR_LABELS[s.primaryDelayFactor] ?? s.primaryDelayFactor}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="font-mono-num text-slate-200">
                      {s.expectedDelayMinutes > 0
                        ? `+${formatDurationMinutes(s.expectedDelayMinutes)}`
                        : 'Zamanında'}
                    </td>
                    <td>
                      <RiskBadge level={s.riskLevel} score={s.riskScore} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Alt Grid: Son Operasyonel Uyarılar + AI Önemli Öneriler */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rg-panel p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-red-400" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Son Operasyonel Uyarılar
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {kpis.unreviewedAlertsCount} incelenmemiş aktif alarm
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              className="rg-btn rg-btn-ghost text-xs text-cyan-300"
            >
              Uyarı Merkezi <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {data.recentAlerts.length === 0 ? (
            <EmptyState
              icon={<BellRing className="h-5 w-5" />}
              title="Aktif operasyonel uyarı yok"
              description="Kritik gecikme, araç arızası veya hava riski tespit edildiğinde burada listelenir."
            />
          ) : (
            <ul className="space-y-2.5">
              {data.recentAlerts.map((alert) => (
                <li
                  key={alert.id}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/60 p-3 transition-colors hover:border-[var(--border-default)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={alert.severity} />
                      <span className="text-xs font-semibold text-slate-100">{alert.title}</span>
                    </div>
                    <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                      {formatShortTimeTR(alert.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {alert.message}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-[var(--text-muted)]">
                      Durum:{' '}
                      <strong className={alert.isReviewed ? 'text-emerald-300' : 'text-amber-300'}>
                        {alert.isReviewed ? 'İncelendi' : 'İnceleme Bekliyor'}
                      </strong>
                    </span>
                    {alert.shipment && (
                      <button
                        type="button"
                        onClick={() => onOpenShipmentDetail(alert.shipment!.id)}
                        className="font-medium text-cyan-300 hover:underline"
                      >
                        Sevkiyatı Aç ({alert.shipment.shipmentCode})
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rg-panel p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  AI Operasyonel Karar Önerileri
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Tüm AI önerileri insan operatör onayı gerektiren karar destek çıktılarıdır
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('recommendations')}
              className="rg-btn rg-btn-ghost text-xs text-cyan-300"
            >
              Öneri Merkezi <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {data.recentRecommendations.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-5 w-5" />}
              title="Henüz AI operasyon önerisi bulunmuyor"
              description="n8n webhook bağlantısını yapılandırdıktan sonra herhangi bir sevkiyat için canlı Gemini analizi başlatabilirsiniz."
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('recommendations')}
                  className="rg-btn rg-btn-primary"
                >
                  Öneri Merkezine Git
                </button>
              }
            />
          ) : (
            <ul className="space-y-2.5">
              {data.recentRecommendations.map((rec) => (
                <li
                  key={rec.id}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/60 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {rec.shipment && (
                        <button
                          type="button"
                          onClick={() => onOpenShipmentDetail(rec.shipment!.id)}
                          className="font-mono-num text-xs font-semibold text-cyan-300 hover:underline"
                        >
                          {rec.shipment.shipmentCode}
                        </button>
                      )}
                      <PriorityBadge priority={rec.priority} />
                      <ApprovalBadge status={rec.approvalStatus} />
                    </div>
                    <AiSourceTag source={rec.source} />
                  </div>
                  <p className="mt-2 text-xs font-medium leading-relaxed text-slate-100">
                    {rec.recommendedAction}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {rec.riskExplanation}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
