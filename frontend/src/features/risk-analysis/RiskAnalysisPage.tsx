import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  BrainCircuit,
  Calculator,
  Info,
  Loader2,
  RotateCcw,
  Save,
  Sliders,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  DELAY_FACTOR_LABELS,
  DELIVERY_DELAY_STATUS_LABELS,
  DRIVING_DATA_STATUS_LABELS,
  formatDateTimeTR,
  formatDurationMinutes,
  STATUS_LABELS,
  TRAFFIC_LABELS,
  WEATHER_LABELS,
} from '../../lib/formatters';
import type {
  RiskAnalysisRecord,
  RiskConfigParams,
  RiskSimulationOutput,
  TrafficCondition,
  VehicleCondition,
  WeatherCondition,
} from '../../types';
import { DataSourceTag, RiskBadge } from '../../components/ui/RiskBadge';
import { ErrorBanner, PageSkeleton } from '../../components/ui/StateViews';
import { useToast } from '../../components/ui/ToastProvider';

interface RiskAnalysisPageProps {
  refreshSignal: number;
  onDataChanged: () => void;
  onOpenShipmentDetail: (id: string) => void;
}

export function RiskAnalysisPage({
  refreshSignal,
  onDataChanged,
  onOpenShipmentDetail,
}: RiskAnalysisPageProps) {
  const { notify } = useToast();

  const [config, setConfig] = useState<RiskConfigParams | null>(null);
  const [disclaimer, setDisclaimer] = useState('');
  const [analyses, setAnalyses] = useState<RiskAnalysisRecord[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);

  // İnteraktif Simülatör State
  const [simDistance, setSimDistance] = useState('240');
  const [simSpeed, setSimSpeed] = useState('76');
  const [simTraffic, setSimTraffic] = useState<TrafficCondition>('HEAVY');
  const [simWeather, setSimWeather] = useState<WeatherCondition>('RAIN');
  const [simVehicleCondition, setSimVehicleCondition] = useState<VehicleCondition>('NORMAL');
  const [simBreakdown, setSimBreakdown] = useState(false);
  const [simHoursToDeadline, setSimHoursToDeadline] = useState('3');
  const [simHistoricalDelay, setSimHistoricalDelay] = useState('35');
  const [simContinuousDrivingMin, setSimContinuousDrivingMin] = useState('180');
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState<RiskSimulationOutput | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cfgRes, listRes] = await Promise.all([
        api.getRiskConfig(),
        api.getRiskAnalyses(categoryFilter),
      ]);
      setConfig(cfgRes.config);
      setDisclaimer(cfgRes.parameterDisclaimer);
      setAnalyses(listRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Risk analizi verileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData, refreshSignal]);

  const handleSimulate = async (e?: FormEvent) => {
    e?.preventDefault();
    setSimulating(true);
    try {
      const hours = Math.max(-6, Math.min(72, Number(simHoursToDeadline) || 3));
      const plannedDelivery = new Date(Date.now() + hours * 3_600_000).toISOString();
      const result = await api.simulateRisk({
        remainingDistanceKm: Number(simDistance),
        averageSpeedKmh: Number(simSpeed),
        trafficCondition: simTraffic,
        weatherCondition: simWeather,
        vehicleHasBreakdown: simBreakdown,
        vehicleCondition: simBreakdown ? 'BREAKDOWN' : simVehicleCondition,
        plannedDelivery,
        historicalRouteDelayMin: Number(simHistoricalDelay),
        driverContinuousDrivingMin:
          simContinuousDrivingMin.trim() === '' ? null : Number(simContinuousDrivingMin),
      });
      setSimResult(result);
    } catch (err) {
      notify('error', 'Simülasyon hesaplanamadı', err instanceof Error ? err.message : 'Hata.');
    } finally {
      setSimulating(false);
    }
  };

  useEffect(() => {
    // İlk açılışta örnek simülasyon sonucunu göster
    void handleSimulate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    if (!config) return;
    setSavingConfig(true);
    try {
      const res = await api.updateRiskConfig({
        ...config,
        recalculateAll: true,
      });
      setConfig(res.config);
      notify(
        'success',
        'Risk motoru parametreleri güncellendi',
        `${res.recalculatedCount} aktif sevkiyat yeni eşik ve ağırlıklarla yeniden hesaplandı.`
      );
      await loadData();
      onDataChanged();
      void handleSimulate();
    } catch (err) {
      notify('error', 'Parametreler kaydedilemedi', err instanceof Error ? err.message : 'Hata.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleResetConfig = async () => {
    setSavingConfig(true);
    try {
      const res = await api.resetRiskConfig();
      setConfig(res.config);
      notify(
        'info',
        'Varsayılan parametreler geri yüklendi',
        `0–${res.config.lowRiskMax} Düşük, ${res.config.lowRiskMax + 1}–${res.config.mediumRiskMax} Orta, ${res.config.mediumRiskMax + 1}–100 Yüksek risk eşikleri uygulandı.`
      );
      await loadData();
      onDataChanged();
      void handleSimulate();
    } catch (err) {
      notify('error', 'Sıfırlama başarısız', err instanceof Error ? err.message : 'Hata.');
    } finally {
      setSavingConfig(false);
    }
  };

  if (loading && !config) return <PageSkeleton cards={3} />;
  if (error && !config) return <ErrorBanner message={error} onRetry={loadData} />;

  return (
    <div className="space-y-5">
      {/* Metodoloji Şeffaflık Bildirimi */}
      <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/20 p-4 text-xs text-cyan-100">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-cyan-50">
              Şeffaf ve Gemini’den Bağımsız Deterministik Hesaplama Motoru
            </p>
            <p className="leading-relaxed text-cyan-100/90">
              {disclaimer ||
                '0–29 Düşük, 30–59 Orta, 60–100 Yüksek risk eşikleri bilimsel olarak doğrulanmış sabitler değil, yapılandırılabilir başlangıç proje parametreleridir.'}{' '}
              Sayısal varış süresi, beklenen gecikme ve risk skoru tamamen deterministik formüllerle
              hesaplanır; Gemini bu sayıları değiştirmez, yalnızca yorumlayıp Türkçe operasyonel
              öneri üretir.
            </p>
          </div>
        </div>
      </div>

      {/* Üst Grid: İnteraktif Risk Simülatörü + Parametre Kalibrasyonu */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* İnteraktif Deterministik Risk Simülatörü */}
        <section className="rg-panel p-5 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Deterministik Risk Simülatörü
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Veritabanı kayıtlarını değiştirmeden farklı lojistik senaryolarını test edin
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSimulate} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label htmlFor="sim-dist" className="mb-1 block text-xs text-slate-300">
                  Kalan Mesafe (km)
                </label>
                <input
                  id="sim-dist"
                  type="number"
                  min={0}
                  max={3000}
                  className="rg-input font-mono-num"
                  value={simDistance}
                  onChange={(e) => setSimDistance(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="sim-speed" className="mb-1 block text-xs text-slate-300">
                  Ortalama Hız (km/s)
                </label>
                <input
                  id="sim-speed"
                  type="number"
                  min={10}
                  max={140}
                  className="rg-input font-mono-num"
                  value={simSpeed}
                  onChange={(e) => setSimSpeed(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="sim-deadline" className="mb-1 block text-xs text-slate-300">
                  Teslimata Kalan (sa)
                </label>
                <input
                  id="sim-deadline"
                  type="number"
                  step="0.5"
                  min={-6}
                  max={72}
                  className="rg-input font-mono-num"
                  value={simHoursToDeadline}
                  onChange={(e) => setSimHoursToDeadline(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="sim-hist" className="mb-1 block text-xs text-slate-300">
                  Tarihsel Gecikme (dk)
                </label>
                <input
                  id="sim-hist"
                  type="number"
                  min={0}
                  max={600}
                  className="rg-input font-mono-num"
                  value={simHistoricalDelay}
                  onChange={(e) => setSimHistoricalDelay(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label htmlFor="sim-traffic" className="mb-1 block text-xs text-slate-300">
                  Trafik Koşulu
                </label>
                <select
                  id="sim-traffic"
                  className="rg-select"
                  value={simTraffic}
                  onChange={(e) => setSimTraffic(e.target.value as TrafficCondition)}
                >
                  <option value="LOW">Akıcı</option>
                  <option value="MODERATE">Orta Yoğun</option>
                  <option value="HEAVY">Yoğun</option>
                  <option value="SEVERE">Kilitli / Kritik</option>
                </select>
              </div>
              <div>
                <label htmlFor="sim-weather" className="mb-1 block text-xs text-slate-300">
                  Hava Koşulu
                </label>
                <select
                  id="sim-weather"
                  className="rg-select"
                  value={simWeather}
                  onChange={(e) => setSimWeather(e.target.value as WeatherCondition)}
                >
                  <option value="CLEAR">Açık</option>
                  <option value="RAIN">Yağmurlu</option>
                  <option value="FOG">Yoğun Sis</option>
                  <option value="STORM">Fırtına</option>
                  <option value="SNOW">Kar Yağışı</option>
                </select>
              </div>
              <div>
                <label htmlFor="sim-vcond" className="mb-1 block text-xs text-slate-300">
                  Araç Teknik Durumu
                </label>
                <select
                  id="sim-vcond"
                  className="rg-select"
                  value={simBreakdown ? 'BREAKDOWN' : simVehicleCondition}
                  onChange={(e) => {
                    const v = e.target.value as VehicleCondition;
                    setSimVehicleCondition(v);
                    setSimBreakdown(v === 'BREAKDOWN');
                  }}
                >
                  <option value="NORMAL">Normal</option>
                  <option value="WARNING">Teknik Uyarı (+25 dk)</option>
                  <option value="BREAKDOWN">Arızalı (+150 dk)</option>
                </select>
              </div>
              <div>
                <label htmlFor="sim-driving" className="mb-1 block text-xs text-slate-300">
                  Kesintisiz Sürüş (dk)
                </label>
                <input
                  id="sim-driving"
                  type="number"
                  min={0}
                  max={900}
                  placeholder="Boş = Bildirilmedi"
                  className="rg-input font-mono-num"
                  value={simContinuousDrivingMin}
                  onChange={(e) => setSimContinuousDrivingMin(e.target.value)}
                />
                <span className="mt-0.5 block text-[10px] text-[var(--text-muted)]">
                  4,5 sa (270 dk) → +45 dk mola
                </span>
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={simulating} className="rg-btn rg-btn-primary">
                {simulating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <BrainCircuit className="h-3.5 w-3.5" />
                )}
                Simülasyonu Hesapla
              </button>
            </div>
          </form>

          {simResult && (
            <div className="mt-4 space-y-3 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface-2)]/55 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono-num text-2xl font-bold text-slate-100">
                    {simResult.riskScore}
                    <span className="text-sm font-normal text-[var(--text-muted)]">/100</span>
                  </span>
                  <RiskBadge level={simResult.riskCategory} />
                </div>
                <span className="text-xs text-[var(--text-secondary)]">
                  Birincil Neden:{' '}
                  <strong className="text-slate-100">
                    {DELAY_FACTOR_LABELS[simResult.primaryDelayFactor] ??
                      simResult.primaryDelayFactor}
                  </strong>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-1)] p-2.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Etkin Hız</div>
                  <div className="font-mono-num mt-0.5 font-semibold text-slate-100">
                    {simResult.effectiveSpeedKmh} km/s
                  </div>
                </div>
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-1)] p-2.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Tahmini Seyahat</div>
                  <div className="font-mono-num mt-0.5 font-semibold text-slate-100">
                    {formatDurationMinutes(simResult.estimatedTravelMinutes)}
                  </div>
                </div>
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-1)] p-2.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Beklenen Gecikme</div>
                  <div className="font-mono-num mt-0.5 font-semibold text-amber-300">
                    {simResult.expectedDelayMinutes > 0
                      ? `+${formatDurationMinutes(simResult.expectedDelayMinutes)}`
                      : 'Zamanında'}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">
                    {DELIVERY_DELAY_STATUS_LABELS[simResult.deliveryDelayStatus]} • Durum:{' '}
                    {STATUS_LABELS[simResult.suggestedStatus]}
                  </div>
                </div>
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface-1)] p-2.5">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Zorunlu Mola (4,5s / 45dk)
                  </div>
                  <div className="font-mono-num mt-0.5 font-semibold text-cyan-300">
                    {simResult.mandatoryBreakMinutes > 0
                      ? `+${formatDurationMinutes(simResult.mandatoryBreakMinutes)} (${simResult.requiredBreakCount}×45 dk)`
                      : '0 dk (Gerekmiyor)'}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">
                    Mevcut sürüş:{' '}
                    {simResult.driverBreak.reportedContinuousDrivingMin !== null
                      ? formatDurationMinutes(simResult.driverBreak.reportedContinuousDrivingMin)
                      : DRIVING_DATA_STATUS_LABELS[simResult.driverBreak.dataStatus]}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-cyan-500/20 bg-cyan-950/15 px-3 py-2 text-[11px] text-cyan-100">
                <span>
                  <strong>Mola Kuralı ({simResult.calculationMethod}):</strong>{' '}
                  {simResult.driverBreak.ruleApplied ? 'Uygulandı' : 'Ek Mola Gerekmedi'} —{' '}
                  {simResult.driverBreak.summary}
                </span>
                <span className="font-mono-num text-cyan-300">
                  Sürüş: {formatDurationMinutes(simResult.factorBreakdown.timeComponents.drivingMinutes)}{' '}
                  + Mola: {formatDurationMinutes(simResult.mandatoryBreakMinutes)}
                </span>
              </div>

              <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                {simResult.factorBreakdown.notes.map((n, i) => (
                  <li key={i}>• {n}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Yapılandırılabilir Eşik ve Ağırlık Ayarları */}
        <section className="rg-panel p-5 xl:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <Sliders className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Yapılandırılabilir Eşik ve Ağırlık Parametreleri
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Değişiklikler SQLite veritabanına kaydedilir ve aktif sevkiyatları yeniden puanlar
              </p>
            </div>
          </div>

          {config && (
            <form onSubmit={handleSaveConfig} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cfg-low" className="mb-1 block text-xs text-slate-300">
                    Düşük Risk Üst Sınırı (0–X)
                  </label>
                  <input
                    id="cfg-low"
                    type="number"
                    min={10}
                    max={49}
                    className="rg-input font-mono-num"
                    value={config.lowRiskMax}
                    onChange={(e) =>
                      setConfig({ ...config, lowRiskMax: Number(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <label htmlFor="cfg-med" className="mb-1 block text-xs text-slate-300">
                    Orta Risk Üst Sınırı ({config.lowRiskMax + 1}–Y)
                  </label>
                  <input
                    id="cfg-med"
                    type="number"
                    min={40}
                    max={89}
                    className="rg-input font-mono-num"
                    value={config.mediumRiskMax}
                    onChange={(e) =>
                      setConfig({ ...config, mediumRiskMax: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              <div className="space-y-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/40 p-3.5 text-xs">
                <p className="font-semibold text-slate-200">Faktör Ağırlıkları (Otomatik Normalize Edilir)</p>
                {[
                  { key: 'weightDelay' as const, label: 'Tahmini Gecikme Ağırlığı' },
                  { key: 'weightTraffic' as const, label: 'Trafik Koşulu Ağırlığı' },
                  { key: 'weightWeather' as const, label: 'Hava Koşulu Ağırlığı' },
                  { key: 'weightBreakdown' as const, label: 'Araç Arızası Ağırlığı' },
                  { key: 'weightHistorical' as const, label: 'Tarihsel Rota Gecikmesi Ağırlığı' },
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-3">
                    <label
                      htmlFor={`cfg-${item.key}`}
                      className="min-w-0 flex-1 text-[var(--text-secondary)]"
                    >
                      {item.label}
                    </label>
                    <input
                      id={`cfg-${item.key}`}
                      type="number"
                      step="0.01"
                      min={0.05}
                      max={0.7}
                      className="rg-input font-mono-num w-24 shrink-0 py-1 text-right text-xs"
                      value={config[item.key]}
                      onChange={(e) =>
                        setConfig({ ...config, [item.key]: Number(e.target.value) })
                      }
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResetConfig}
                  disabled={savingConfig}
                  className="rg-btn rg-btn-secondary"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Varsayılanlara Dön
                </button>
                <button type="submit" disabled={savingConfig} className="rg-btn rg-btn-primary">
                  {savingConfig ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Kaydet ve Yeniden Hesapla
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

      {/* Kayıtlı Risk Analizi Geçmişi */}
      <section className="rg-panel p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Veritabanındaki Deterministik Risk Analizi Kayıtları
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              SQLite <code className="font-mono-num text-cyan-300">RiskAnalysis</code> tablosunda
              saklanan son hesaplamalar
            </p>
          </div>
          <select
            aria-label="Risk kategorisine göre filtrele"
            className="rg-select w-auto py-1.5 text-xs"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="ALL">Tüm Kategoriler</option>
            <option value="HIGH">Yüksek Risk</option>
            <option value="MEDIUM">Orta Risk</option>
            <option value="LOW">Düşük Risk</option>
          </select>
        </div>

        <div className="rg-table-wrapper">
          <table className="rg-table rg-table-responsive">
            <thead>
              <tr>
                <th>Sevkiyat</th>
                <th>Hesaplama Zamanı</th>
                <th>Etkin Hız / Süre</th>
                <th>Zorunlu Mola</th>
                <th>Trafik &amp; Hava</th>
                <th>Beklenen Gecikme</th>
                <th>Birincil Etken</th>
                <th>Risk Skoru</th>
              </tr>
            </thead>
            <tbody>
              {analyses.map((a) => (
                <tr key={a.id}>
                  <th scope="row">
                    {a.shipment ? (
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenShipmentDetail(a.shipment!.id)}
                          className="font-mono-num text-left text-xs font-semibold text-cyan-300 hover:underline"
                        >
                          {a.shipment.shipmentCode}
                        </button>
                        <DataSourceTag isSimulated={a.shipment.isSimulated} />
                      </div>
                    ) : (
                      a.shipmentId
                    )}
                  </th>
                  <td data-label="Tarih" className="font-mono-num text-xs text-[var(--text-secondary)]">
                    {formatDateTimeTR(a.calculatedAt)}
                  </td>
                  <td data-label="Hız / Süre" className="font-mono-num text-xs">
                    {a.effectiveSpeedKmh} km/s • {formatDurationMinutes(a.estimatedTravelMinutes)}
                  </td>
                  <td data-label="Zorunlu Mola" className="font-mono-num text-xs text-cyan-300">
                    {(a.mandatoryBreakMinutes ?? 0) > 0
                      ? `+${a.mandatoryBreakMinutes} dk (${a.requiredBreakCount ?? 1}×)`
                      : '0 dk'}
                  </td>
                  <td data-label="Koşullar" className="text-xs">
                    {TRAFFIC_LABELS[a.trafficCondition]} / {WEATHER_LABELS[a.weatherCondition]}
                  </td>
                  <td data-label="Gecikme" className="font-mono-num text-xs font-medium text-amber-300">
                    {a.expectedDelayMinutes > 0
                      ? `+${formatDurationMinutes(a.expectedDelayMinutes)}`
                      : '0 dk'}
                  </td>
                  <td data-label="Neden" className="text-xs text-slate-200">
                    {DELAY_FACTOR_LABELS[a.primaryDelayFactor] ?? a.primaryDelayFactor}
                  </td>
                  <td data-label="Risk">
                    <RiskBadge level={a.riskCategory} score={a.riskScore} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
