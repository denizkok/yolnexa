import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Compass } from 'lucide-react';
import { api } from './lib/api';
import { getPagePath, normalizePathname, resolvePageFromPathname } from './lib/router';
import type { PageKey, SystemHealth } from './types';
import { ToastProvider, useToast } from './components/ui/ToastProvider';
import { AppShell } from './components/layout/AppShell';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { EmptyState, PageSkeleton } from './components/ui/StateViews';

const OverviewPage = lazy(() =>
  import('./features/overview/OverviewPage').then((m) => ({ default: m.OverviewPage }))
);
const ShipmentsPage = lazy(() =>
  import('./features/shipments/ShipmentsPage').then((m) => ({ default: m.ShipmentsPage }))
);
const ShipmentDetailModal = lazy(() =>
  import('./features/shipments/ShipmentDetailModal').then((m) => ({
    default: m.ShipmentDetailModal,
  }))
);
const RiskAnalysisPage = lazy(() =>
  import('./features/risk-analysis/RiskAnalysisPage').then((m) => ({
    default: m.RiskAnalysisPage,
  }))
);
const RecommendationsPage = lazy(() =>
  import('./features/recommendations/RecommendationsPage').then((m) => ({
    default: m.RecommendationsPage,
  }))
);
const LiveMapPage = lazy(() =>
  import('./features/live-map/LiveMapPage').then((m) => ({ default: m.LiveMapPage }))
);
const ReportsPage = lazy(() =>
  import('./features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const AlertsPage = lazy(() =>
  import('./features/alerts/AlertsPage').then((m) => ({ default: m.AlertsPage }))
);

function YolnexaWorkspace() {
  const { notify } = useToast();

  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePathname(window.location.pathname)
  );
  const activePage = resolvePageFromPathname(currentPath);

  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const [detailShipmentId, setDetailShipmentId] = useState<string | null>(null);
  const [createTrigger, setCreateTrigger] = useState(0);

  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [includeUserRecords, setIncludeUserRecords] = useState(false);
  const [resettingDemo, setResettingDemo] = useState(false);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(normalizePathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = useCallback((page: PageKey) => {
    const nextPath = getPagePath(page);
    if (normalizePathname(window.location.pathname) !== nextPath) {
      window.history.pushState({ page }, '', nextPath);
    }
    setCurrentPath(nextPath);
  }, []);

  const fetchHealth = useCallback(async () => {
    try {
      const h = await api.getHealth();
      setHealth(h);
    } catch {
      // Hata aktif sayfanın hata bandında gösterilir
    }
  }, []);

  useEffect(() => {
    void fetchHealth();
  }, [fetchHealth, refreshSignal]);

  const handleRefreshAll = async () => {
    setRefreshing(true);
    await fetchHealth();
    setRefreshSignal((s) => s + 1);
    window.setTimeout(() => setRefreshing(false), 300);
  };

  const handleDataChanged = useCallback(() => {
    void fetchHealth();
    setRefreshSignal((s) => s + 1);
  }, [fetchHealth]);

  const handleQuickCreateShipment = () => {
    navigateTo('shipments');
    setCreateTrigger((c) => c + 1);
  };

  const handleConfirmDemoReset = async () => {
    setResettingDemo(true);
    try {
      const res = await api.resetDemoData(includeUserRecords);
      notify(
        'success',
        'Demo simülasyon verileri yenilendi',
        res.deletedUserRecords
          ? `${res.shipmentsCreated} simülasyon sevkiyatı yeniden yüklendi (tüm kayıtlar sıfırlandı).`
          : `${res.shipmentsCreated} simülasyon sevkiyatı yenilendi. ${res.userShipmentsPreserved} kullanıcı kaydı korundu.`
      );
      setResetDialogOpen(false);
      setIncludeUserRecords(false);
      handleDataChanged();
    } catch (err) {
      notify('error', 'Demo sıfırlama başarısız', err instanceof Error ? err.message : 'Hata.');
    } finally {
      setResettingDemo(false);
    }
  };

  return (
    <AppShell
      activePage={activePage}
      onNavigate={navigateTo}
      health={health}
      onRefreshAll={handleRefreshAll}
      onQuickCreateShipment={handleQuickCreateShipment}
      onRequestDemoReset={() => {
        setIncludeUserRecords(false);
        setResetDialogOpen(true);
      }}
      refreshing={refreshing}
    >
      <Suspense fallback={<PageSkeleton cards={4} />}>
        {activePage === 'overview' && (
          <OverviewPage
            refreshSignal={refreshSignal}
            onNavigate={navigateTo}
            onOpenShipmentDetail={setDetailShipmentId}
          />
        )}

        {activePage === 'shipments' && (
          <ShipmentsPage
            refreshSignal={refreshSignal}
            externalCreateTrigger={createTrigger}
            onDataChanged={handleDataChanged}
            onOpenShipmentDetail={setDetailShipmentId}
          />
        )}

        {activePage === 'risk-analysis' && (
          <RiskAnalysisPage
            refreshSignal={refreshSignal}
            onDataChanged={handleDataChanged}
            onOpenShipmentDetail={setDetailShipmentId}
          />
        )}

        {activePage === 'recommendations' && (
          <RecommendationsPage
            refreshSignal={refreshSignal}
            n8nStatus={health?.n8n}
            onDataChanged={handleDataChanged}
            onOpenShipmentDetail={setDetailShipmentId}
          />
        )}

        {activePage === 'live-map' && (
          <LiveMapPage
            refreshSignal={refreshSignal}
            onOpenShipmentDetail={setDetailShipmentId}
          />
        )}

        {activePage === 'reports' && (
          <ReportsPage
            refreshSignal={refreshSignal}
            onOpenShipmentDetail={setDetailShipmentId}
          />
        )}

        {activePage === 'alerts' && (
          <AlertsPage
            refreshSignal={refreshSignal}
            onDataChanged={handleDataChanged}
            onOpenShipmentDetail={setDetailShipmentId}
          />
        )}

        {activePage === null && (
          <EmptyState
            icon={<Compass className="h-5 w-5 text-amber-400" />}
            title={`Bilinmeyen Sayfa Adresi: ${currentPath}`}
            description="Erişmeye çalıştığınız URL yolu YOLNEXA Intelligence modülleriyle eşleşmiyor. Soldaki menüden bir modül seçebilir veya Operasyon Merkezine dönebilirsiniz."
            action={
              <button
                type="button"
                onClick={() => navigateTo('overview')}
                className="rg-btn rg-btn-primary"
              >
                Operasyon Merkezine Dön
              </button>
            }
          />
        )}

        {detailShipmentId && (
          <ShipmentDetailModal
            shipmentId={detailShipmentId}
            onClose={() => setDetailShipmentId(null)}
            onUpdated={handleDataChanged}
          />
        )}
      </Suspense>

      <ConfirmDialog
        open={resetDialogOpen}
        onCancel={() => {
          setResetDialogOpen(false);
          setIncludeUserRecords(false);
        }}
        onConfirm={handleConfirmDemoReset}
        pending={resettingDemo}
        variant={includeUserRecords ? 'danger' : 'primary'}
        title="Demo simülasyon verilerini sıfırla"
        description="16 adet başlangıç simülasyon sevkiyatı, araç/sürücü senaryoları ve demo uyarıları güncel zaman damgalarıyla yeniden oluşturulacaktır. Varsayılan olarak sizin eklediğiniz kullanıcı kayıtları korunur."
        confirmLabel={
          includeUserRecords
            ? 'Kullanıcı Kayıtları Dahil Tümünü Sıfırla'
            : 'Yalnızca Simülasyon Verilerini Yenile'
        }
        cancelLabel="Vazgeç"
        extraContent={
          <label className="flex cursor-pointer items-start gap-2 rounded-md border border-red-500/30 bg-red-950/25 p-2.5 text-xs text-red-200">
            <input
              type="checkbox"
              checked={includeUserRecords}
              onChange={(e) => setIncludeUserRecords(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-red-500"
            />
            <span>
              Kullanıcı tarafından oluşturulan tüm sevkiyat, analiz ve öneri kayıtlarını da kalıcı
              olarak sil (onay gerektirir).
            </span>
          </label>
        }
      />
    </AppShell>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <YolnexaWorkspace />
    </ToastProvider>
  );
}
