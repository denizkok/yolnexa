import { useState, type ReactNode } from 'react';
import { Menu, Plus, RefreshCw } from 'lucide-react';
import type { PageKey, SystemHealth } from '../../types';
import { Sidebar } from './Sidebar';

interface AppShellProps {
  activePage: PageKey | null;
  onNavigate: (page: PageKey) => void;
  health: SystemHealth | null;
  onRefreshAll: () => void;
  onQuickCreateShipment: () => void;
  onRequestDemoReset: () => void;
  refreshing?: boolean;
  children: ReactNode;
}

const PAGE_META: Record<PageKey, { title: string; subtitle: string }> = {
  overview: {
    title: 'Operasyon Merkezi',
    subtitle: 'Aktif sevkiyat performansı, risk dağılımı ve operasyonel karar özeti',
  },
  shipments: {
    title: 'Sevkiyat Yönetimi',
    subtitle: 'Tüm sevkiyat kayıtları, araç/sürücü atamaları ve anlık risk analizi',
  },
  'risk-analysis': {
    title: 'Yapay Zekâ Risk Analizi',
    subtitle: 'Şeffaf deterministik risk hesaplama motoru, eşik kalibrasyonu ve simülatör',
  },
  recommendations: {
    title: 'Yapay Zekâ Operasyon Önerileri',
    subtitle: 'n8n & Gemini destekli insan onayı gerektiren operasyonel karar önerileri',
  },
  'live-map': {
    title: 'Canlı Lojistik Haritası',
    subtitle: 'Türkiye geneli simülasyon sevkiyat konumları ve risk bazlı rota izleme',
  },
  reports: {
    title: 'Analitik ve Raporlama',
    subtitle: 'Tarih ve risk filtresine göre performans raporları ve CSV dışa aktarım',
  },
  alerts: {
    title: 'Uyarı Merkezi',
    subtitle: 'Gecikme, araç arızası, hava durumu ve kritik sevkiyat alarm geçmişi',
  },
};

export function AppShell({
  activePage,
  onNavigate,
  health,
  onRefreshAll,
  onQuickCreateShipment,
  onRequestDemoReset,
  refreshing = false,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const meta = activePage
    ? PAGE_META[activePage]
    : {
        title: 'Sayfa Bulunamadı',
        subtitle: 'İstenen modül adresi YOLNEXA Intelligence yönlendirme tablosunda yer almıyor',
      };

  return (
    <div className="flex min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar
        activePage={activePage}
        onNavigate={onNavigate}
        health={health}
        onRequestDemoReset={onRequestDemoReset}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Üst Kontrol Başlığı */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[#060f1f]/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rg-btn rg-btn-secondary p-2 lg:hidden"
              aria-label="Navigasyon menüsünü aç"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-semibold tracking-tight text-slate-100">
                {meta.title}
              </h1>
              <p className="truncate text-xs text-[var(--text-secondary)]">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {health && health.counts.simulatedShipments > 0 && (
              <span
                className="hidden rounded border border-slate-600/50 bg-slate-800/75 px-2.5 py-1 text-[11px] font-medium text-slate-300 md:inline-flex"
                title="Veritabanında simülasyon demo kayıtları ve kullanıcı kayıtları ayrı etiketlenir."
              >
                Simülasyon: {health.counts.simulatedShipments} | Kullanıcı:{' '}
                {health.counts.userShipments}
              </span>
            )}

            <button
              type="button"
              onClick={onRefreshAll}
              disabled={refreshing}
              className="rg-btn rg-btn-secondary"
              title="Veritabanı ve n8n durumunu yenile"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Yenile</span>
            </button>

            <button
              type="button"
              onClick={onQuickCreateShipment}
              className="rg-btn rg-btn-primary"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Yeni Sevkiyat</span>
            </button>
          </div>
        </header>

        {/* Ana Modül İçeriği */}
        <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 py-5 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
