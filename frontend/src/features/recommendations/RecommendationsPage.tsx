import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCheck,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import {
  ACTION_CATEGORY_LABELS,
  formatDateTimeTR,
} from '../../lib/formatters';
import type {
  AIRecommendation,
  ApprovalStatus,
  N8nHealthStatus,
  Shipment,
} from '../../types';
import {
  AiSourceTag,
  ApprovalBadge,
  PriorityBadge,
  RiskBadge,
} from '../../components/ui/RiskBadge';
import {
  EmptyState,
  ErrorBanner,
  N8nStatusBanner,
  PageSkeleton,
} from '../../components/ui/StateViews';
import { useToast } from '../../components/ui/ToastProvider';

interface RecommendationsPageProps {
  refreshSignal: number;
  n8nStatus?: N8nHealthStatus | null;
  onDataChanged: () => void;
  onOpenShipmentDetail: (id: string) => void;
}

export function RecommendationsPage({
  refreshSignal,
  n8nStatus,
  onDataChanged,
  onOpenShipmentDetail,
}: RecommendationsPageProps) {
  const { notify } = useToast();

  const [recommendations, setRecommendations] = useState<AIRecommendation[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [selectedShipmentId, setSelectedShipmentId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');

  const [triggeringAi, setTriggeringAi] = useState(false);
  const [liveErrorBanner, setLiveErrorBanner] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [recs, ships] = await Promise.all([
        api.getRecommendations({
          search,
          approvalStatus: statusFilter,
          priority: priorityFilter,
          source: sourceFilter,
        }),
        api.getShipments(),
      ]);
      setRecommendations(recs);
      setShipments(ships);
      if (ships.length > 0 && !selectedShipmentId) {
        const highRisk = ships.find((s) => s.riskLevel === 'HIGH') ?? ships[0];
        setSelectedShipmentId(highRisk.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Operasyon önerileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, sourceFilter, selectedShipmentId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadData(), 140);
    return () => window.clearTimeout(timer);
  }, [loadData, refreshSignal]);

  const handleRunLiveGemini = async () => {
    if (!selectedShipmentId) return;
    setTriggeringAi(true);
    setLiveErrorBanner(null);
    try {
      const res = await api.aiAnalyzeShipment(selectedShipmentId);
      notify(
        'success',
        'Canlı n8n + Gemini önerisi oluşturuldu',
        `${res.shipment.shipmentCode} için yeni operasyon önerisi onay kuyruğuna eklendi.`
      );
      await loadData();
      onDataChanged();
    } catch (err) {
      if (err instanceof ApiError && (err.status === 502 || err.status === 503)) {
        setLiveErrorBanner(err.message);
        notify('warning', 'n8n bağlantısı kurulamadı', 'Deterministik hesaplama korundu.');
      } else {
        notify('error', 'AI analizi hatası', err instanceof Error ? err.message : 'Hata oluştu.');
      }
    } finally {
      setTriggeringAi(false);
    }
  };

  const handleApprovalChange = async (id: string, nextStatus: ApprovalStatus) => {
    setUpdatingId(id);
    try {
      await api.updateRecommendationStatus(id, nextStatus, noteDrafts[id]);
      notify('success', 'Öneri onay durumu güncellendi', `Yeni durum: ${nextStatus}`);
      await loadData();
      onDataChanged();
    } catch (err) {
      notify('error', 'Durum güncellenemedi', err instanceof Error ? err.message : 'Hata oluştu.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <N8nStatusBanner status={n8nStatus} />

      {/* İnsan Onayı Gerekliliği Bildirimi */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-cyan-500/25 bg-cyan-950/20 px-4 py-3 text-xs text-cyan-100">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
          <div>
            <strong className="font-semibold text-cyan-50">
              İnsan Onayı Gerektiren Karar Destek Sistemi:
            </strong>{' '}
            Burada listelenen tüm öneriler operasyon yöneticisinin değerlendirmesi ve onayı için
            üretilir. Sistem hiçbir zaman insan onayı olmadan sevkiyat güzergâhını değiştirmez veya
            müşteriye otomatik bildirim göndermez.
          </div>
        </div>
      </div>

      {/* Canlı n8n + Gemini Analizi Tetikleme Paneli */}
      <div className="rg-panel p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-[260px] flex-1">
            <label htmlFor="ai-shipment-select" className="mb-1 block text-xs font-medium text-slate-300">
              Canlı n8n Webhook + Gemini Analizi İçin Sevkiyat Seçin
            </label>
            <select
              id="ai-shipment-select"
              className="rg-select"
              value={selectedShipmentId}
              onChange={(e) => setSelectedShipmentId(e.target.value)}
            >
              {shipments.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shipmentCode} — {s.originCity} → {s.destinationCity} (Risk: {s.riskScore}/100)
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleRunLiveGemini}
            disabled={triggeringAi || !selectedShipmentId}
            className="rg-btn rg-btn-primary"
          >
            {triggeringAi ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            n8n + Gemini ile Canlı Öneri Üret
          </button>
        </div>

        {liveErrorBanner && (
          <div
            role="alert"
            className="mt-3 rounded-md border border-amber-500/40 bg-amber-950/35 p-3 text-xs text-amber-100"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p className="font-semibold text-amber-200">
                  n8n Webhook Bağlantısı Kurulamadığı İçin Canlı Gemini Önerisi Üretilemedi
                </p>
                <p className="mt-1 text-amber-100/90">{liveErrorBanner}</p>
                <p className="mt-1 text-[11px] text-amber-300/90">
                  Doğruluk kuralı gereği sahte Gemini yanıtı oluşturulmadı.{' '}
                  <code className="font-mono-num">backend/.env</code> içindeki{' '}
                  <code className="font-mono-num">N8N_WEBHOOK_URL</code> değerini tanımlayıp{' '}
                  <code className="font-mono-num">n8n/yolnexa-intelligence-workflow.json</code> akışını
                  etkinleştirin.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filtre Çubuğu */}
      <div className="rg-panel p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              aria-label="Öneri ara"
              placeholder="Sevkiyat kodu, aksiyon veya açıklama ara..."
              className="rg-input pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label="Onay durumu"
            className="rg-select w-auto py-1.5 text-xs"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">Tüm Onay Durumları</option>
            <option value="PENDING">İnsan Onayı Bekliyor</option>
            <option value="APPROVED">Onaylandı</option>
            <option value="IMPLEMENTED">Uygulandı</option>
            <option value="REJECTED">Reddedildi</option>
          </select>
          <select
            aria-label="Öncelik filtresi"
            className="rg-select w-auto py-1.5 text-xs"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="ALL">Tüm Öncelikler</option>
            <option value="CRITICAL">Kritik</option>
            <option value="HIGH">Yüksek</option>
            <option value="MEDIUM">Orta</option>
            <option value="LOW">Düşük</option>
          </select>
          <select
            aria-label="Kaynak filtresi"
            className="rg-select w-auto py-1.5 text-xs"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
          >
            <option value="ALL">Tüm Kaynaklar</option>
            <option value="N8N_GEMINI">Yalnızca Canlı n8n + Gemini</option>
            <option value="SIMULATED_DEMO">Simülasyon Örneği</option>
          </select>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {loading && recommendations.length === 0 ? (
        <PageSkeleton cards={3} />
      ) : recommendations.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-5 w-5" />}
          title="Gösterilecek operasyon önerisi bulunamadı"
          description="Filtreleri temizleyebilir veya yukarıdan bir sevkiyat seçerek n8n + Gemini üzerinden canlı operasyon önerisi oluşturabilirsiniz."
        />
      ) : (
        <div className="space-y-3.5">
          {recommendations.map((rec) => (
            <article key={rec.id} className="rg-panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {rec.shipment && (
                    <button
                      type="button"
                      onClick={() => onOpenShipmentDetail(rec.shipment!.id)}
                      className="font-mono-num rounded border border-cyan-500/35 bg-cyan-500/12 px-2 py-0.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
                    >
                      {rec.shipment.shipmentCode}
                    </button>
                  )}
                  {rec.shipment && (
                    <span className="text-xs font-medium text-slate-300">
                      {rec.shipment.originCity} → {rec.shipment.destinationCity}
                    </span>
                  )}
                  {rec.shipment && (
                    <RiskBadge level={rec.shipment.riskLevel} score={rec.shipment.riskScore} />
                  )}
                  <PriorityBadge priority={rec.priority} />
                  <ApprovalBadge status={rec.approvalStatus} />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <AiSourceTag source={rec.source} />
                  <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                    {formatDateTimeTR(rec.createdAt)}
                  </span>
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-3.5 lg:grid-cols-2">
                <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/50 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-300">
                    Risk Açıklaması
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    {rec.riskExplanation}
                  </p>
                </div>

                <div className="rounded-md border border-cyan-500/25 bg-cyan-950/15 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-cyan-300">
                      Önerilen Operasyonel Aksiyon
                    </p>
                    <span className="text-[11px] text-cyan-200/80">
                      {ACTION_CATEGORY_LABELS[rec.actionCategory]}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-100">
                    {rec.recommendedAction}
                  </p>
                </div>
              </div>

              {/* Operatör Onay ve Not Çubuğu */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3.5">
                <div className="flex min-w-[220px] flex-1 items-center gap-2">
                  <input
                    type="text"
                    aria-label="Operatör inceleme notu"
                    placeholder="Operatör karar notu ekle (opsiyonel)..."
                    className="rg-input max-w-md py-1.5 text-xs"
                    value={noteDrafts[rec.id] ?? rec.operatorNote ?? ''}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [rec.id]: e.target.value }))
                    }
                  />
                  {rec.modelName && (
                    <span className="hidden text-[11px] text-[var(--text-muted)] xl:inline">
                      Model: {rec.modelName}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={updatingId === rec.id}
                    onClick={() => handleApprovalChange(rec.id, 'APPROVED')}
                    className="rg-btn rg-btn-secondary py-1.5 text-xs text-cyan-200"
                  >
                    <Check className="h-3.5 w-3.5" /> Onayla
                  </button>
                  <button
                    type="button"
                    disabled={updatingId === rec.id}
                    onClick={() => handleApprovalChange(rec.id, 'IMPLEMENTED')}
                    className="rg-btn rg-btn-secondary py-1.5 text-xs text-emerald-300"
                  >
                    <CheckCheck className="h-3.5 w-3.5" /> Uygulandı
                  </button>
                  <button
                    type="button"
                    disabled={updatingId === rec.id}
                    onClick={() => handleApprovalChange(rec.id, 'REJECTED')}
                    className="rg-btn rg-btn-ghost py-1.5 text-xs text-red-300"
                  >
                    <X className="h-3.5 w-3.5" /> Reddet
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
