import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { ExternalLink, Info, Layers, MapPin, Search } from 'lucide-react';
import { api } from '../../lib/api';
import {
  formatDateTimeTR,
  formatDurationMinutes,
  getRiskColorHex,
  RISK_LABELS,
  STATUS_LABELS,
} from '../../lib/formatters';
import type { Shipment } from '../../types';
import { DataSourceTag, RiskBadge, StatusBadge } from '../../components/ui/RiskBadge';
import { ErrorBanner, PageSkeleton } from '../../components/ui/StateViews';

interface LiveMapPageProps {
  refreshSignal: number;
  onOpenShipmentDetail: (id: string) => void;
}

export function LiveMapPage({ refreshSignal, onOpenShipmentDetail }: LiveMapPageProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markerByIdRef = useRef<Map<string, L.CircleMarker>>(new Map());

  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mapTheme, setMapTheme] = useState<'dark' | 'osm'>('dark');

  const loadShipments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.getShipments({
        riskLevel: riskFilter,
        search,
      });
      setShipments(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Harita sevkiyat verileri alınamadı.');
    } finally {
      setLoading(false);
    }
  }, [riskFilter, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadShipments(), 140);
    return () => window.clearTimeout(timer);
  }, [loadShipments, refreshSignal]);

  // Leaflet haritasını başlat
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [39.15, 34.4],
      zoom: 6,
      minZoom: 5,
      maxZoom: 13,
      zoomControl: true,
    });

    tileLayerRef.current = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '&copy; OpenStreetMap contributors',
      }
    ).addTo(map);

    routeLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      routeLayerRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Seçili sevkiyatın simüle edilmiş koridor çizgisini çiz
  const drawRouteForShipment = useCallback((s: Shipment | null) => {
    const routeLayer = routeLayerRef.current;
    if (!routeLayer) return;
    routeLayer.clearLayers();
    if (!s) return;

    const color = getRiskColorHex(s.riskLevel);
    L.polyline(
      [
        [s.originLat, s.originLng],
        [s.currentLat, s.currentLng],
      ],
      { color: '#22d3ee', weight: 2.5, opacity: 0.75 }
    ).addTo(routeLayer);

    L.polyline(
      [
        [s.currentLat, s.currentLng],
        [s.destinationLat, s.destinationLng],
      ],
      { color, weight: 2.5, opacity: 0.85, dashArray: '6 6' }
    ).addTo(routeLayer);

    L.circleMarker([s.originLat, s.originLng], {
      radius: 4.5,
      color: '#22d3ee',
      fillColor: '#06b6d4',
      fillOpacity: 1,
      weight: 1.5,
    })
      .bindTooltip(`Çıkış: ${s.originCity}`, { direction: 'top' })
      .addTo(routeLayer);

    L.circleMarker([s.destinationLat, s.destinationLng], {
      radius: 4.5,
      color,
      fillColor: color,
      fillOpacity: 1,
      weight: 1.5,
    })
      .bindTooltip(`Varış: ${s.destinationCity}`, { direction: 'top' })
      .addTo(routeLayer);
  }, []);

  // Sevkiyat işaretçilerini güncelle
  useEffect(() => {
    const markersLayer = markersLayerRef.current;
    if (!markersLayer) return;

    markersLayer.clearLayers();
    markerByIdRef.current.clear();

    for (const s of shipments) {
      const color = getRiskColorHex(s.riskLevel);
      const isSelected = s.id === selectedId;

      const marker = L.circleMarker([s.currentLat, s.currentLng], {
        radius: isSelected ? 10 : 8,
        color: '#f8fafc',
        weight: isSelected ? 2.5 : 1.5,
        fillColor: color,
        fillOpacity: 0.92,
      });

      const popupHtml = `
        <div style="min-width: 225px; font-size: 12px; line-height: 1.45;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
            <strong style="font-family: 'JetBrains Mono', monospace; color:#22d3ee;">${s.shipmentCode}</strong>
            <span style="padding:1px 6px; border-radius:4px; background:${color}25; color:${color}; border:1px solid ${color}66; font-weight:600; font-size:11px;">
              ${RISK_LABELS[s.riskLevel]} (${s.riskScore})
            </span>
          </div>
          <div style="color:#f1f5f9; font-weight:600; margin-bottom:4px;">
            ${s.originCity} → ${s.destinationCity}
          </div>
          <div style="color:#94a3b8; font-size:11px; margin-bottom:6px;">
            ${s.currentLocation}
          </div>
          <div style="border-top:1px solid rgba(148,163,184,0.2); padding-top:6px; display:grid; gap:3px; font-size:11px;">
            <div><span style="color:#7084a1;">Durum:</span> <strong style="color:#e2e8f0;">${STATUS_LABELS[s.status]}</strong></div>
            <div><span style="color:#7084a1;">Tahmini Varış:</span> <strong style="color:#22d3ee;">${formatDateTimeTR(s.estimatedArrival)}</strong></div>
            <div><span style="color:#7084a1;">Tahmini Gecikme:</span> <strong style="color:${s.expectedDelayMinutes > 0 ? '#f59e0b' : '#10b981'};">${s.expectedDelayMinutes > 0 ? '+' + formatDurationMinutes(s.expectedDelayMinutes) : 'Zamanında'}</strong></div>
          </div>
          <div style="margin-top:6px; font-size:10px; color:#64748b;">
            * Simüle edilmiş konum koordinatı (${s.currentLat.toFixed(3)}, ${s.currentLng.toFixed(3)})
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        setSelectedId(s.id);
        drawRouteForShipment(s);
      });

      marker.addTo(markersLayer);
      markerByIdRef.current.set(s.id, marker);
    }

    const currentSelected = shipments.find((item) => item.id === selectedId) ?? null;
    drawRouteForShipment(currentSelected);
    if (currentSelected) {
      const activeMarker = markerByIdRef.current.get(currentSelected.id);
      if (activeMarker) {
        activeMarker.openPopup();
      }
    }
  }, [shipments, selectedId, drawRouteForShipment]);

  const handleFocusShipment = (s: Shipment) => {
    setSelectedId(s.id);
    drawRouteForShipment(s);
    const map = mapRef.current;
    if (map) {
      map.flyTo([s.currentLat, s.currentLng], 8, { duration: 0.55 });
    }
  };

  const selectedShipment = shipments.find((s) => s.id === selectedId) ?? null;

  return (
    <div className="space-y-4">
      {/* Simüle Edilmiş Konum Uyarı Çubuğu */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-amber-950/25 px-4 py-2.5 text-xs text-amber-100">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-amber-50">Simülasyon Konum Verisi:</strong> Bu
            haritada gösterilen araç konumları örnek Türkiye şehir koordinatlarına dayalı simülasyon
            verileridir; canlı uydu / GPS telemetrisi değildir.
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Düşük Risk
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Orta Risk
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Yüksek Risk
          </span>
        </div>
      </div>

      {/* Filtreler ve Harita Katmanı */}
      <div className="rg-panel flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-64 max-w-full">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              aria-label="Haritada sevkiyat ara"
              placeholder="Kod, şehir veya konum ara..."
              className="rg-input py-1.5 pl-9 text-xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Harita risk filtresi"
            className="rg-select w-auto py-1.5 text-xs"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
          >
            <option value="ALL">Tüm Risk Seviyeleri ({shipments.length})</option>
            <option value="HIGH">Yüksek Risk (Kırmızı)</option>
            <option value="MEDIUM">Orta Risk (Turuncu)</option>
            <option value="LOW">Düşük Risk (Yeşil)</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setMapTheme((t) => (t === 'dark' ? 'osm' : 'dark'))}
          className="rg-btn rg-btn-secondary py-1.5 text-xs"
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          Katman: {mapTheme === 'dark' ? 'Koyu Kontrol Haritası' : 'Standart OSM'}
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadShipments} />}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* İnteraktif Leaflet Harita Alanı */}
        <div className={`rg-panel relative overflow-hidden lg:col-span-8 ${mapTheme === 'dark' ? 'rg-map-dark' : ''}`}>
          <div
            ref={mapContainerRef}
            className="h-[540px] w-full"
            aria-label="Türkiye lojistik sevkiyat risk haritası"
          />
          {selectedShipment && (
            <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/85 px-4 py-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-num font-semibold text-cyan-300">
                    {selectedShipment.shipmentCode}
                  </span>
                  <span className="font-medium text-slate-100">
                    {selectedShipment.originCity} → {selectedShipment.destinationCity}
                  </span>
                  <RiskBadge
                    level={selectedShipment.riskLevel}
                    score={selectedShipment.riskScore}
                  />
                  <StatusBadge status={selectedShipment.status} />
                </div>
                <button
                  type="button"
                  onClick={() => onOpenShipmentDetail(selectedShipment.id)}
                  className="rg-btn rg-btn-primary py-1 text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Detay ve Analiz
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Yan Sevkiyat Listesi */}
        <div className="rg-panel flex max-h-[600px] flex-col overflow-hidden lg:col-span-4">
          <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/70 px-4 py-3">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-200">
              <MapPin className="h-3.5 w-3.5 text-cyan-400" />
              Haritadaki Sevkiyatlar ({shipments.length})
            </h2>
          </div>

          {loading && shipments.length === 0 ? (
            <div className="p-4">
              <PageSkeleton cards={2} />
            </div>
          ) : (
            <ul className="flex-1 divide-y divide-[var(--border-subtle)] overflow-y-auto">
              {shipments.map((s) => {
                const active = s.id === selectedId;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => handleFocusShipment(s)}
                      className={`w-full px-4 py-3 text-left transition-colors ${
                        active
                          ? 'bg-cyan-500/12'
                          : 'hover:bg-[var(--bg-surface-2)]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-xs font-semibold text-cyan-300">
                          {s.shipmentCode}
                        </span>
                        <RiskBadge level={s.riskLevel} score={s.riskScore} />
                      </div>
                      <div className="mt-1 text-xs font-medium text-slate-100">
                        {s.originCity} → {s.destinationCity}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                        {s.currentLocation}
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <DataSourceTag isSimulated={s.isSimulated} />
                        <span className="font-mono-num text-[11px] text-[var(--text-secondary)]">
                          {s.expectedDelayMinutes > 0
                            ? `+${formatDurationMinutes(s.expectedDelayMinutes)}`
                            : 'Zamanında'}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
