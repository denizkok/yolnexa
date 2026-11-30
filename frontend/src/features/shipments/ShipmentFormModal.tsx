import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { api } from '../../lib/api';
import { findCityCoordinates, interpolateMidpoint, TURKISH_CITIES } from '../../lib/cities';
import { toDateTimeLocalValue } from '../../lib/formatters';
import type {
  Driver,
  Shipment,
  ShipmentStatus,
  TrafficCondition,
  Vehicle,
  VehicleCondition,
  WeatherCondition,
} from '../../types';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { useToast } from '../../components/ui/ToastProvider';

interface ShipmentFormModalProps {
  open: boolean;
  onClose: () => void;
  editingShipment: Shipment | null;
  onSaved: () => void;
}

export function ShipmentFormModal({
  open,
  onClose,
  editingShipment,
  onSaved,
}: ShipmentFormModalProps) {
  const { notify } = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Hızlı araç / sürücü ekleme
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newPlate, setNewPlate] = useState('');
  const [newVehicleModel, setNewVehicleModel] = useState('Mercedes-Benz Actros 1848');
  const [showAddDriver, setShowAddDriver] = useState(false);
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverPhone, setNewDriverPhone] = useState('+90 532 000 0000');

  // Ana sevkiyat alanları
  const [shipmentCode, setShipmentCode] = useState('');
  const [originCity, setOriginCity] = useState('İstanbul');
  const [destinationCity, setDestinationCity] = useState('Ankara');
  const [currentLocation, setCurrentLocation] = useState('Bolu Geçişi (Simülasyon)');
  const [currentLat, setCurrentLat] = useState('40.7350');
  const [currentLng, setCurrentLng] = useState('31.6061');
  const [plannedDeparture, setPlannedDeparture] = useState('');
  const [plannedDelivery, setPlannedDelivery] = useState('');
  const [remainingDistanceKm, setRemainingDistanceKm] = useState('210');
  const [averageSpeedKmh, setAverageSpeedKmh] = useState('80');
  const [trafficCondition, setTrafficCondition] = useState<TrafficCondition>('MODERATE');
  const [weatherCondition, setWeatherCondition] = useState<WeatherCondition>('CLEAR');
  const [historicalRouteDelayMin, setHistoricalRouteDelayMin] = useState('15');
  const [driverContinuousDrivingMin, setDriverContinuousDrivingMin] = useState('');
  const [status, setStatus] = useState<ShipmentStatus>('IN_TRANSIT');
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [vehicleCondition, setVehicleCondition] = useState<VehicleCondition>('NORMAL');
  const [vehicleHasBreakdown, setVehicleHasBreakdown] = useState(false);
  const [vehicleBreakdownDetails, setVehicleBreakdownDetails] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [cargoDescription, setCargoDescription] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    let active = true;

    void api.getResources().then((res) => {
      if (!active) return;
      setVehicles(res.vehicles);
      setDrivers(res.drivers);
      if (!editingShipment) {
        if (res.vehicles[0]) setVehicleId((prev) => prev || res.vehicles[0].id);
        if (res.drivers[0]) setDriverId((prev) => prev || res.drivers[0].id);
      }
    });

    if (editingShipment) {
      setShipmentCode(editingShipment.shipmentCode);
      setOriginCity(editingShipment.originCity);
      setDestinationCity(editingShipment.destinationCity);
      setCurrentLocation(editingShipment.currentLocation);
      setCurrentLat(String(editingShipment.currentLat));
      setCurrentLng(String(editingShipment.currentLng));
      setPlannedDeparture(toDateTimeLocalValue(editingShipment.plannedDeparture));
      setPlannedDelivery(toDateTimeLocalValue(editingShipment.plannedDelivery));
      setRemainingDistanceKm(String(editingShipment.remainingDistanceKm));
      setAverageSpeedKmh(String(editingShipment.averageSpeedKmh));
      setTrafficCondition(editingShipment.trafficCondition);
      setWeatherCondition(editingShipment.weatherCondition);
      setHistoricalRouteDelayMin(String(editingShipment.historicalRouteDelayMin));
      setDriverContinuousDrivingMin(
        editingShipment.driverContinuousDrivingMin !== undefined &&
          editingShipment.driverContinuousDrivingMin !== null
          ? String(editingShipment.driverContinuousDrivingMin)
          : ''
      );
      setStatus(editingShipment.status);
      setVehicleId(editingShipment.vehicleId);
      setDriverId(editingShipment.driverId);
      setVehicleCondition(editingShipment.vehicle.condition);
      setVehicleHasBreakdown(editingShipment.vehicle.hasBreakdown);
      setVehicleBreakdownDetails(editingShipment.vehicle.breakdownDetails ?? '');
      setCustomerName(editingShipment.customerName ?? '');
      setCargoDescription(editingShipment.cargoDescription ?? '');
      setNotes(editingShipment.notes ?? '');
    } else {
      const now = new Date();
      setShipmentCode('');
      setOriginCity('İstanbul');
      setDestinationCity('Ankara');
      setCurrentLocation('Bolu Otoyol Hattı (Simülasyon)');
      setCurrentLat('40.7350');
      setCurrentLng('31.6061');
      setPlannedDeparture(toDateTimeLocalValue(new Date(now.getTime() - 2 * 3_600_000)));
      setPlannedDelivery(toDateTimeLocalValue(new Date(now.getTime() + 3.5 * 3_600_000)));
      setRemainingDistanceKm('210');
      setAverageSpeedKmh('80');
      setTrafficCondition('MODERATE');
      setWeatherCondition('CLEAR');
      setHistoricalRouteDelayMin('15');
      setDriverContinuousDrivingMin('120');
      setStatus('IN_TRANSIT');
      setVehicleCondition('NORMAL');
      setVehicleHasBreakdown(false);
      setVehicleBreakdownDetails('');
      setCustomerName('');
      setCargoDescription('');
      setNotes('');
    }

    return () => {
      active = false;
    };
  }, [open, editingShipment]);

  // modern-web-guidance: validate-input-after-interaction — sync aria-invalid & aria-describedby dynamically
  useEffect(() => {
    const form = formRef.current;
    if (!form || !open) return;

    const syncFieldAria = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return;
      if (!target.matches('input, select, textarea')) return;
      const el = target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
      const isInvalid = el.matches(':user-invalid') || el.classList.contains('user-invalid-fallback');
      el.setAttribute('aria-invalid', isInvalid ? 'true' : 'false');
      const errorId = el.dataset.error;
      if (errorId) {
        const ids = (el.getAttribute('aria-describedby') || '')
          .split(/\s+/)
          .filter((id) => id && id !== errorId);
        if (isInvalid) ids.push(errorId);
        if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
        else el.removeAttribute('aria-describedby');
      }
    };

    form.querySelectorAll('input, select, textarea').forEach((el) => {
      el.setAttribute('aria-invalid', 'false');
    });

    const onBlur = (e: Event) => syncFieldAria(e.target);
    const onInput = (e: Event) => syncFieldAria(e.target);
    const onInvalid = (e: Event) => {
      const target = e.target as HTMLElement;
      target.classList.add('user-invalid-fallback');
      syncFieldAria(target);
    };

    form.addEventListener('blur', onBlur, true);
    form.addEventListener('input', onInput);
    form.addEventListener('invalid', onInvalid, true);

    return () => {
      form.removeEventListener('blur', onBlur, true);
      form.removeEventListener('input', onInput);
      form.removeEventListener('invalid', onInvalid, true);
    };
  }, [open]);

  const handleCityChange = (nextOrigin: string, nextDestination: string) => {
    setOriginCity(nextOrigin);
    setDestinationCity(nextDestination);
    if (!editingShipment) {
      const o = findCityCoordinates(nextOrigin);
      const d = findCityCoordinates(nextDestination);
      const mid = interpolateMidpoint(o, d, 0.5);
      setCurrentLat(String(mid.lat));
      setCurrentLng(String(mid.lng));
      setCurrentLocation(`${nextOrigin} – ${nextDestination} Koridoru (Simülasyon)`);
    }
  };

  const handleQuickAddVehicle = async () => {
    if (!newPlate.trim()) return;
    try {
      const created = await api.createVehicle({
        plateNumber: newPlate.trim().toUpperCase(),
        model: newVehicleModel.trim() || 'Standart Çekici',
        vehicleType: 'TIR',
        capacityTons: 24,
        condition: 'NORMAL',
        hasBreakdown: false,
      });
      setVehicles((prev) => [...prev, created]);
      setVehicleId(created.id);
      setNewPlate('');
      setShowAddVehicle(false);
      notify('success', 'Yeni araç eklendi', `${created.plateNumber} filoya kaydedildi.`);
    } catch (err) {
      notify('error', 'Araç eklenemedi', err instanceof Error ? err.message : 'Hata oluştu.');
    }
  };

  const handleQuickAddDriver = async () => {
    if (!newDriverName.trim()) return;
    try {
      const code = `SRC-${Math.floor(200 + Math.random() * 799)}`;
      const created = await api.createDriver({
        employeeCode: code,
        fullName: newDriverName.trim(),
        phone: newDriverPhone.trim() || '+90 532 000 0000',
        licenseClass: 'CE',
        experienceYears: 7,
      });
      setDrivers((prev) => [...prev, created]);
      setDriverId(created.id);
      setNewDriverName('');
      setShowAddDriver(false);
      notify('success', 'Yeni sürücü eklendi', `${created.fullName} (${created.employeeCode})`);
    } catch (err) {
      notify('error', 'Sürücü eklenemedi', err instanceof Error ? err.message : 'Hata oluştu.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (formRef.current && !formRef.current.checkValidity()) {
      formRef.current.reportValidity();
      return;
    }

    const originCoord = findCityCoordinates(originCity);
    const destCoord = findCityCoordinates(destinationCity);

    const payload = {
      ...(shipmentCode.trim() ? { shipmentCode: shipmentCode.trim().toUpperCase() } : {}),
      originCity,
      originLat: originCoord.lat,
      originLng: originCoord.lng,
      destinationCity,
      destinationLat: destCoord.lat,
      destinationLng: destCoord.lng,
      currentLocation: currentLocation.trim(),
      currentLat: Number(currentLat),
      currentLng: Number(currentLng),
      plannedDeparture: new Date(plannedDeparture).toISOString(),
      plannedDelivery: new Date(plannedDelivery).toISOString(),
      remainingDistanceKm: Number(remainingDistanceKm),
      averageSpeedKmh: Number(averageSpeedKmh),
      trafficCondition,
      weatherCondition,
      historicalRouteDelayMin: Number(historicalRouteDelayMin),
      driverContinuousDrivingMin:
        driverContinuousDrivingMin.trim() === '' ? null : Number(driverContinuousDrivingMin),
      status,
      vehicleId,
      driverId,
      vehicleHasBreakdown,
      vehicleCondition: vehicleHasBreakdown ? 'BREAKDOWN' : vehicleCondition,
      vehicleBreakdownDetails: vehicleBreakdownDetails.trim() || null,
      customerName: customerName.trim() || null,
      cargoDescription: cargoDescription.trim() || null,
      notes: notes.trim() || null,
    };

    setSubmitting(true);
    try {
      if (editingShipment) {
        const updated = await api.updateShipment(editingShipment.id, payload);
        notify(
          'success',
          'Sevkiyat güncellendi',
          `${updated.shipmentCode} için deterministik risk analizi yeniden hesaplandı (Skor: ${updated.riskScore}/100).`
        );
      } else {
        const created = await api.createShipment(payload);
        notify(
          'success',
          'Yeni sevkiyat oluşturuldu',
          `${created.shipmentCode} kaydedildi (Risk Skoru: ${created.riskScore}/100).`
        );
      }
      onSaved();
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Kayıt işlemi başarısız oldu.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      size="lg"
      disableLightDismiss
      title={editingShipment ? `Sevkiyatı Düzenle — ${editingShipment.shipmentCode}` : 'Yeni Sevkiyat Oluştur'}
      subtitle="Kaydetme sırasında deterministik risk motoru tahmini varış ve risk puanını otomatik hesaplar."
      footer={
        <>
          <button type="button" onClick={onClose} disabled={submitting} className="rg-btn rg-btn-secondary">
            İptal
          </button>
          <button
            type="submit"
            form="shipment-editor-form"
            disabled={submitting}
            className="rg-btn rg-btn-primary"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            {editingShipment ? 'Değişiklikleri Kaydet' : 'Sevkiyatı Kaydet ve Analiz Et'}
          </button>
        </>
      }
    >
      <form id="shipment-editor-form" ref={formRef} onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="rounded-md border border-red-500/40 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-200"
          >
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor="f-code" className="mb-1 block text-xs font-medium text-slate-300">
              Sevkiyat Kodu (Opsiyonel)
            </label>
            <input
              id="f-code"
              type="text"
              className="rg-input font-mono-num"
              placeholder="Otomatik: RG-2026-..."
              value={shipmentCode}
              onChange={(e) => setShipmentCode(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="f-origin" className="mb-1 block text-xs font-medium text-slate-300">
              Çıkış Şehri *
            </label>
            <select
              id="f-origin"
              className="rg-select"
              required
              value={originCity}
              onChange={(e) => handleCityChange(e.target.value, destinationCity)}
            >
              {TURKISH_CITIES.map((city) => (
                <option key={city.name} value={city.name}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="f-dest" className="mb-1 block text-xs font-medium text-slate-300">
              Varış Şehri *
            </label>
            <select
              id="f-dest"
              className="rg-select"
              required
              value={destinationCity}
              onChange={(e) => handleCityChange(originCity, e.target.value)}
            >
              {TURKISH_CITIES.map((city) => (
                <option key={city.name} value={city.name}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <label htmlFor="f-loc" className="mb-1 block text-xs font-medium text-slate-300">
              Güncel Konum Açıklaması *
            </label>
            <input
              id="f-loc"
              type="text"
              required
              minLength={2}
              data-error="err-loc"
              className="rg-input"
              value={currentLocation}
              onChange={(e) => setCurrentLocation(e.target.value)}
            />
            <div id="err-loc" className="rg-field-error">
              Lütfen en az 2 karakterlik güncel konum açıklaması girin.
            </div>
          </div>

          <div>
            <label htmlFor="f-lat" className="mb-1 block text-xs font-medium text-slate-300">
              Enlem (Simülasyon Lat) *
            </label>
            <input
              id="f-lat"
              type="number"
              step="0.0001"
              min={35}
              max={43}
              required
              data-error="err-lat"
              className="rg-input font-mono-num"
              value={currentLat}
              onChange={(e) => setCurrentLat(e.target.value)}
            />
            <div id="err-lat" className="rg-field-error">
              Türkiye sınırları içinde geçerli enlem girin (35–43).
            </div>
          </div>

          <div>
            <label htmlFor="f-lng" className="mb-1 block text-xs font-medium text-slate-300">
              Boylam (Simülasyon Lng) *
            </label>
            <input
              id="f-lng"
              type="number"
              step="0.0001"
              min={25}
              max={46}
              required
              data-error="err-lng"
              className="rg-input font-mono-num"
              value={currentLng}
              onChange={(e) => setCurrentLng(e.target.value)}
            />
            <div id="err-lng" className="rg-field-error">
              Türkiye sınırları içinde geçerli boylam girin (25–46).
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor="f-dep" className="mb-1 block text-xs font-medium text-slate-300">
              Planlanan Çıkış *
            </label>
            <input
              id="f-dep"
              type="datetime-local"
              required
              className="rg-input font-mono-num"
              value={plannedDeparture}
              onChange={(e) => setPlannedDeparture(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="f-del" className="mb-1 block text-xs font-medium text-slate-300">
              Planlanan Teslimat *
            </label>
            <input
              id="f-del"
              type="datetime-local"
              required
              className="rg-input font-mono-num"
              value={plannedDelivery}
              onChange={(e) => setPlannedDelivery(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="f-status" className="mb-1 block text-xs font-medium text-slate-300">
              Sevkiyat Durumu
            </label>
            <select
              id="f-status"
              className="rg-select"
              value={status}
              onChange={(e) => setStatus(e.target.value as ShipmentStatus)}
            >
              <option value="PLANNED">Planlandı</option>
              <option value="IN_TRANSIT">Yolda</option>
              <option value="AT_RISK">Risk Altında</option>
              <option value="DELAYED">Gecikiyor</option>
              <option value="DELIVERED">Teslim Edildi</option>
              <option value="CANCELLED">İptal Edildi</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
          <div>
            <label htmlFor="f-dist" className="mb-1 block text-xs font-medium text-slate-300">
              Kalan Mesafe (km) *
            </label>
            <input
              id="f-dist"
              type="number"
              min={0}
              max={5000}
              required
              data-error="err-dist"
              className="rg-input font-mono-num"
              value={remainingDistanceKm}
              onChange={(e) => setRemainingDistanceKm(e.target.value)}
            />
            <div id="err-dist" className="rg-field-error">
              0 ile 5000 km arasında bir değer girin.
            </div>
          </div>

          <div>
            <label htmlFor="f-speed" className="mb-1 block text-xs font-medium text-slate-300">
              Ortalama Hız (km/s) *
            </label>
            <input
              id="f-speed"
              type="number"
              min={10}
              max={140}
              required
              data-error="err-speed"
              className="rg-input font-mono-num"
              value={averageSpeedKmh}
              onChange={(e) => setAverageSpeedKmh(e.target.value)}
            />
            <div id="err-speed" className="rg-field-error">
              10 ile 140 km/s arasında olmalıdır.
            </div>
          </div>

          <div>
            <label htmlFor="f-traffic" className="mb-1 block text-xs font-medium text-slate-300">
              Trafik Durumu *
            </label>
            <select
              id="f-traffic"
              className="rg-select"
              value={trafficCondition}
              onChange={(e) => setTrafficCondition(e.target.value as TrafficCondition)}
            >
              <option value="LOW">Akıcı (Düşük)</option>
              <option value="MODERATE">Orta Yoğun</option>
              <option value="HEAVY">Yoğun</option>
              <option value="SEVERE">Kilitli / Kritik</option>
            </select>
          </div>

          <div>
            <label htmlFor="f-weather" className="mb-1 block text-xs font-medium text-slate-300">
              Hava Durumu *
            </label>
            <select
              id="f-weather"
              className="rg-select"
              value={weatherCondition}
              onChange={(e) => setWeatherCondition(e.target.value as WeatherCondition)}
            >
              <option value="CLEAR">Açık</option>
              <option value="RAIN">Yağmurlu</option>
              <option value="FOG">Yoğun Sis</option>
              <option value="STORM">Fırtına</option>
              <option value="SNOW">Kar Yağışı</option>
            </select>
          </div>
        </div>

        {/* Araç ve Sürücü Seçimi */}
        <div className="grid grid-cols-1 gap-3.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/50 p-3.5 sm:grid-cols-3">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="f-vehicle" className="text-xs font-medium text-slate-300">
                Araç (Plaka) *
              </label>
              <button
                type="button"
                onClick={() => setShowAddVehicle((v) => !v)}
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-cyan-300 hover:underline"
              >
                <Plus className="h-3 w-3" /> Yeni Araç
              </button>
            </div>
            <select
              id="f-vehicle"
              className="rg-select"
              required
              value={vehicleId}
              onChange={(e) => {
                setVehicleId(e.target.value);
                const found = vehicles.find((v) => v.id === e.target.value);
                if (found) {
                  setVehicleHasBreakdown(found.hasBreakdown);
                  setVehicleCondition(found.condition);
                  setVehicleBreakdownDetails(found.breakdownDetails ?? '');
                }
              }}
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plateNumber} — {v.model}
                </option>
              ))}
            </select>

            {showAddVehicle && (
              <div className="mt-2 space-y-2 rounded border border-cyan-500/25 bg-[var(--bg-surface-1)] p-2.5">
                <input
                  type="text"
                  placeholder="Plaka (örn. 34 ABC 999)"
                  className="rg-input text-xs"
                  value={newPlate}
                  onChange={(e) => setNewPlate(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Model (örn. Volvo FH 500)"
                  className="rg-input text-xs"
                  value={newVehicleModel}
                  onChange={(e) => setNewVehicleModel(e.target.value)}
                />
                <button
                  type="button"
                  onClick={handleQuickAddVehicle}
                  className="rg-btn rg-btn-primary w-full py-1 text-xs"
                >
                  Aracı Kaydet
                </button>
              </div>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="f-driver" className="text-xs font-medium text-slate-300">
                Sürücü *
              </label>
              <button
                type="button"
                onClick={() => setShowAddDriver((v) => !v)}
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-cyan-300 hover:underline"
              >
                <Plus className="h-3 w-3" /> Yeni Sürücü
              </button>
            </div>
            <select
              id="f-driver"
              className="rg-select"
              required
              value={driverId}
              onChange={(e) => setDriverId(e.target.value)}
            >
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.fullName} ({d.employeeCode})
                </option>
              ))}
            </select>

            {showAddDriver && (
              <div className="mt-2 space-y-2 rounded border border-cyan-500/25 bg-[var(--bg-surface-1)] p-2.5">
                <input
                  type="text"
                  placeholder="Ad Soyad"
                  className="rg-input text-xs"
                  value={newDriverName}
                  onChange={(e) => setNewDriverName(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Telefon"
                  className="rg-input text-xs"
                  value={newDriverPhone}
                  onChange={(e) => setNewDriverPhone(e.target.value)}
                />
                <button
                  type="button"
                  onClick={handleQuickAddDriver}
                  className="rg-btn rg-btn-primary w-full py-1 text-xs"
                >
                  Sürücüyü Kaydet
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="f-hist" className="mb-1 block text-xs font-medium text-slate-300">
                Tarihsel Gecikme (dk)
              </label>
              <input
                id="f-hist"
                type="number"
                min={0}
                max={600}
                className="rg-input font-mono-num"
                value={historicalRouteDelayMin}
                onChange={(e) => setHistoricalRouteDelayMin(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="f-driving" className="mb-1 block text-xs font-medium text-slate-300">
                Kesintisiz Sürüş (dk)
              </label>
              <input
                id="f-driving"
                type="number"
                min={0}
                max={900}
                placeholder="Boş = Bilinmiyor"
                className="rg-input font-mono-num"
                value={driverContinuousDrivingMin}
                onChange={(e) => setDriverContinuousDrivingMin(e.target.value)}
              />
              <span className="mt-0.5 block text-[10px] text-[var(--text-muted)]">
                270 dk (4,5 sa) → +45 dk mola
              </span>
            </div>
          </div>

          <div className="sm:col-span-3 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-200">
              <input
                type="checkbox"
                checked={vehicleHasBreakdown}
                onChange={(e) => {
                  setVehicleHasBreakdown(e.target.checked);
                  if (e.target.checked) setVehicleCondition('BREAKDOWN');
                  else if (vehicleCondition === 'BREAKDOWN') setVehicleCondition('NORMAL');
                }}
                className="h-4 w-4 accent-red-500"
              />
              Araçta Aktif Arıza Var
            </label>

            <div className="flex items-center gap-2">
              <label htmlFor="f-vcond" className="text-xs text-[var(--text-secondary)]">
                Teknik Durum:
              </label>
              <select
                id="f-vcond"
                className="rg-select w-auto py-1 text-xs"
                value={vehicleHasBreakdown ? 'BREAKDOWN' : vehicleCondition}
                onChange={(e) => {
                  const val = e.target.value as VehicleCondition;
                  setVehicleCondition(val);
                  setVehicleHasBreakdown(val === 'BREAKDOWN');
                }}
              >
                <option value="NORMAL">Normal</option>
                <option value="WARNING">Teknik Uyarı</option>
                <option value="BREAKDOWN">Arızalı</option>
              </select>
            </div>

            {(vehicleHasBreakdown || vehicleCondition === 'WARNING') && (
              <input
                type="text"
                placeholder="Arıza / teknik uyarı açıklaması..."
                className="rg-input flex-1 py-1 text-xs"
                value={vehicleBreakdownDetails}
                onChange={(e) => setVehicleBreakdownDetails(e.target.value)}
              />
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="f-customer" className="mb-1 block text-xs font-medium text-slate-300">
              Müşteri / Alıcı Firma
            </label>
            <input
              id="f-customer"
              type="text"
              className="rg-input"
              placeholder="Örn. Anadolu Lojistik A.Ş."
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="f-cargo" className="mb-1 block text-xs font-medium text-slate-300">
              Yük Açıklaması
            </label>
            <input
              id="f-cargo"
              type="text"
              className="rg-input"
              placeholder="Örn. Soğuk Zincir Gıda — 20 Palet"
              value={cargoDescription}
              onChange={(e) => setCargoDescription(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label htmlFor="f-notes" className="mb-1 block text-xs font-medium text-slate-300">
            Operasyon Notları
          </label>
          <textarea
            id="f-notes"
            rows={2}
            className="rg-textarea"
            placeholder="Güzergâh, teslimat penceresi veya özel operasyon talimatları..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </form>
    </ModalDialog>
  );
}
