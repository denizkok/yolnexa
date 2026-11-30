import { useCallback, useEffect, useId, useState } from 'react';
import {
  BrainCircuit,
  Edit3,
  Eye,
  Filter,
  Loader2,
  Plus,
  Search,
  Trash2,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  formatDurationMinutes,
  formatShortTimeTR,
  TRAFFIC_LABELS,
  WEATHER_LABELS,
} from '../../lib/formatters';
import type { Shipment } from '../../types';
import {
  DataSourceTag,
  RiskBadge,
  StatusBadge,
} from '../../components/ui/RiskBadge';
import { EmptyState, ErrorBanner, PageSkeleton } from '../../components/ui/StateViews';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/ToastProvider';
import { ShipmentFormModal } from './ShipmentFormModal';

interface ShipmentsPageProps {
  refreshSignal: number;
  externalCreateTrigger: number;
  onDataChanged: () => void;
  onOpenShipmentDetail: (id: string) => void;
}

export function ShipmentsPage({
  refreshSignal,
  externalCreateTrigger,
  onDataChanged,
  onOpenShipmentDetail,
}: ShipmentsPageProps) {
  const { notify } = useToast();
  const captionId = useId();

  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingShipment, setEditingShipment] = useState<Shipment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Shipment | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);

  const loadShipments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.getShipments({
        search,
        status: statusFilter,
        riskLevel: riskFilter,
        source: sourceFilter,
      });
      setShipments(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sevkiyat listesi alınamadı.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, riskFilter, sourceFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadShipments();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadShipments, refreshSignal]);

  useEffect(() => {
    if (externalCreateTrigger > 0) {
      setEditingShipment(null);
      setFormOpen(true);
    }
  }, [externalCreateTrigger]);

  const handleAnalyzeRow = async (shipment: Shipment) => {
    setAnalyzingId(shipment.id);
    try {
      const res = await api.analyzeShipment(shipment.id);
      notify(
        'success',
        'Risk analizi güncellendi',
        `${shipment.shipmentCode} için yeni deterministik risk skoru: ${res.shipment.riskScore}/100.`
      );
      await loadShipments();
      onDataChanged();
    } catch (err) {
      notify('error', 'Analiz başarısız', err instanceof Error ? err.message : 'Hata oluştu.');
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteShipment(deleteTarget.id);
      notify(
        'success',
        'Sevkiyat silindi',
        `${deleteTarget.shipmentCode} ve ilişkili analiz kayıtları kaldırıldı.`
      );
      setDeleteTarget(null);
      await loadShipments();
      onDataChanged();
    } catch (err) {
      notify('error', 'Silme işlemi başarısız', err instanceof Error ? err.message : 'Hata oluştu.');
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters =
    search.trim().length > 0 ||
    statusFilter !== 'ALL' ||
    riskFilter !== 'ALL' ||
    sourceFilter !== 'ALL';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setRiskFilter('ALL');
    setSourceFilter('ALL');
  };

  return (
    <div className="space-y-4">
      {/* Arama ve Filtre Araç Çubuğu */}
      <div className="rg-panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Sevkiyat ara"
              placeholder="Kod, şehir, konum, plaka, sürücü veya müşteri ara..."
              className="rg-input pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Filtreler:</span>
            </div>

            <select
              aria-label="Durum filtresi"
              className="rg-select w-auto py-1.5 text-xs"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Tüm Durumlar</option>
              <option value="PLANNED">Planlandı</option>
              <option value="IN_TRANSIT">Yolda</option>
              <option value="AT_RISK">Risk Altında</option>
              <option value="DELAYED">Gecikiyor</option>
              <option value="DELIVERED">Teslim Edildi</option>
              <option value="CANCELLED">İptal Edildi</option>
            </select>

            <select
              aria-label="Risk seviyesi filtresi"
              className="rg-select w-auto py-1.5 text-xs"
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
            >
              <option value="ALL">Tüm Riskler</option>
              <option value="HIGH">Yüksek Risk (60–100)</option>
              <option value="MEDIUM">Orta Risk (30–59)</option>
              <option value="LOW">Düşük Risk (0–29)</option>
            </select>

            <select
              aria-label="Veri kaynağı filtresi"
              className="rg-select w-auto py-1.5 text-xs"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
            >
              <option value="ALL">Tüm Kaynaklar</option>
              <option value="SIMULATED">Simülasyon Verisi</option>
              <option value="USER">Kullanıcı Kaydı</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="rg-btn rg-btn-ghost py-1.5 text-xs text-amber-300"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Temizle
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setEditingShipment(null);
                setFormOpen(true);
              }}
              className="rg-btn rg-btn-primary py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Sevkiyat Ekle
            </button>
          </div>
        </div>
      </div>

      {/* Durum: Hata / Yükleniyor / Boş / Tablo */}
      {error && <ErrorBanner message={error} onRetry={loadShipments} />}

      {loading && shipments.length === 0 ? (
        <PageSkeleton cards={4} />
      ) : shipments.length === 0 ? (
        <EmptyState
          icon={<Truck className="h-5 w-5" />}
          title={hasFilters ? 'Filtrelere uygun sevkiyat bulunamadı' : 'Henüz sevkiyat kaydı yok'}
          description={
            hasFilters
              ? 'Arama kriterlerinizi veya risk/durum filtrelerinizi temizleyerek tüm kayıtları görüntüleyebilirsiniz.'
              : 'Yeni sevkiyat oluşturarak deterministik risk analizi başlatabilirsiniz.'
          }
          action={
            hasFilters ? (
              <button type="button" onClick={clearFilters} className="rg-btn rg-btn-secondary">
                Filtreleri Temizle
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditingShipment(null);
                  setFormOpen(true);
                }}
                className="rg-btn rg-btn-primary"
              >
                <Plus className="h-3.5 w-3.5" /> İlk Sevkiyatı Oluştur
              </button>
            )
          }
        />
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby={captionId}
          className="rg-table-wrapper"
        >
          <table className="rg-table rg-table-responsive">
            <caption id={captionId} className="visually-hidden">
              YOLNEXA Intelligence Sevkiyat Yönetim Tablosu ({shipments.length} kayıt)
            </caption>
            <thead>
              <tr>
                <th>Sevkiyat ID</th>
                <th>Güzergâh ve Konum</th>
                <th>Planlanan / Tahmini Varış</th>
                <th>Mesafe &amp; Hız</th>
                <th>Trafik &amp; Hava</th>
                <th>Araç &amp; Sürücü</th>
                <th>Durum</th>
                <th>Risk Skoru</th>
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {shipments.map((s) => (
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
                    <div className="max-w-[220px] min-w-0">
                      <div className="truncate font-medium text-slate-100">
                        {s.originCity} → {s.destinationCity}
                      </div>
                      <div
                        className="truncate text-[11px] text-[var(--text-muted)]"
                        title={s.currentLocation}
                      >
                        {s.currentLocation}
                      </div>
                    </div>
                  </td>
                  <td data-label="Varış Zamanı">
                    <div className="font-mono-num text-xs">
                      <div className="text-[var(--text-secondary)]">
                        Plan: {formatShortTimeTR(s.plannedDelivery)}
                      </div>
                      <div className="font-medium text-cyan-200">
                        ETA: {formatShortTimeTR(s.estimatedArrival)}
                      </div>
                      {s.expectedDelayMinutes > 0 && (
                        <div className="text-[11px] font-semibold text-amber-300">
                          +{formatDurationMinutes(s.expectedDelayMinutes)} gecikme
                        </div>
                      )}
                    </div>
                  </td>
                  <td data-label="Mesafe / Hız" className="font-mono-num whitespace-nowrap">
                    <div className="text-slate-200">{s.remainingDistanceKm} km</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {s.averageSpeedKmh} km/s
                    </div>
                  </td>
                  <td data-label="Koşullar" className="whitespace-nowrap">
                    <div className="text-xs text-slate-200">
                      {TRAFFIC_LABELS[s.trafficCondition]}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {WEATHER_LABELS[s.weatherCondition]}
                    </div>
                  </td>
                  <td data-label="Araç / Sürücü">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-num text-xs font-medium text-slate-100">
                        {s.vehicle.plateNumber}
                      </span>
                      {s.vehicle.hasBreakdown && (
                        <span
                          title={s.vehicle.breakdownDetails || 'Araç arızası'}
                          className="inline-flex items-center gap-0.5 rounded bg-red-500/20 px-1 py-0.5 text-[10px] font-semibold text-red-300"
                        >
                          <Wrench className="h-2.5 w-2.5" /> Arıza
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">{s.driver.fullName}</div>
                  </td>
                  <td data-label="Durum">
                    <StatusBadge status={s.status} />
                  </td>
                  <td data-label="Risk">
                    <RiskBadge level={s.riskLevel} score={s.riskScore} />
                  </td>
                  <td data-label="İşlemler">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenShipmentDetail(s.id)}
                        className="rg-btn rg-btn-ghost p-1.5"
                        title="Detayları ve dökümü görüntüle"
                        aria-label={`${s.shipmentCode} detaylarını görüntüle`}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAnalyzeRow(s)}
                        disabled={analyzingId === s.id}
                        className="rg-btn rg-btn-ghost p-1.5 text-cyan-300"
                        title="Yeni deterministik risk analizi tetikle"
                        aria-label={`${s.shipmentCode} risk analizini yeniden hesapla`}
                      >
                        {analyzingId === s.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <BrainCircuit className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingShipment(s);
                          setFormOpen(true);
                        }}
                        className="rg-btn rg-btn-ghost p-1.5"
                        title="Sevkiyatı düzenle"
                        aria-label={`${s.shipmentCode} kaydını düzenle`}
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(s)}
                        className="rg-btn rg-btn-ghost p-1.5 text-red-400 hover:text-red-300"
                        title="Sevkiyatı sil"
                        aria-label={`${s.shipmentCode} kaydını sil`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Ekle / Düzenle Modalı */}
      <ShipmentFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editingShipment={editingShipment}
        onSaved={() => {
          void loadShipments();
          onDataChanged();
        }}
      />

      {/* Silme Onay Dialogu (Native <dialog>, güvenli Vazgeç odaklı) */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        pending={deleting}
        variant="danger"
        title="Sevkiyat kaydını silmek istiyor musunuz?"
        description={
          deleteTarget
            ? `${deleteTarget.shipmentCode} (${deleteTarget.originCity} → ${deleteTarget.destinationCity}) sevkiyatı ile buna bağlı risk analizleri, operasyonel uyarılar ve AI önerileri kalıcı olarak silinecektir.`
            : ''
        }
        confirmLabel="Kalıcı Olarak Sil"
        cancelLabel="Vazgeç"
      />
    </div>
  );
}
