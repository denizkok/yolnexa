import {
  Activity,
  BarChart3,
  BellRing,
  BrainCircuit,
  LayoutDashboard,
  MapPin,
  RotateCcw,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import type { PageKey, SystemHealth } from '../../types';
import { getPagePath } from '../../lib/router';

interface SidebarProps {
  activePage: PageKey | null;
  onNavigate: (page: PageKey) => void;
  health: SystemHealth | null;
  onRequestDemoReset: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  key: PageKey;
  label: string;
  shortDesc: string;
  icon: typeof LayoutDashboard;
}> = [
  {
    key: 'overview',
    label: 'Operasyon Merkezi',
    shortDesc: 'Genel Bakış',
    icon: LayoutDashboard,
  },
  {
    key: 'shipments',
    label: 'Sevkiyat Yönetimi',
    shortDesc: 'Filo ve Kayıtlar',
    icon: Truck,
  },
  {
    key: 'risk-analysis',
    label: 'Yapay Zekâ Risk Analizi',
    shortDesc: 'Deterministik Motor',
    icon: BrainCircuit,
  },
  {
    key: 'recommendations',
    label: 'AI Operasyon Önerileri',
    shortDesc: 'Karar Destek',
    icon: Sparkles,
  },
  {
    key: 'live-map',
    label: 'Canlı Lojistik Haritası',
    shortDesc: 'Simülasyon Konum',
    icon: MapPin,
  },
  {
    key: 'reports',
    label: 'Analitik ve Raporlama',
    shortDesc: 'Performans ve CSV',
    icon: BarChart3,
  },
  {
    key: 'alerts',
    label: 'Uyarı Merkezi',
    shortDesc: 'Kritik Alarmlar',
    icon: BellRing,
  },
];

export function Sidebar({
  activePage,
  onNavigate,
  health,
  onRequestDemoReset,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const unreviewedAlerts = health?.counts.unreviewedAlerts ?? 0;
  const n8nReady = Boolean(health?.n8n.configured && health?.n8n.reachable);

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-[var(--border-subtle)] bg-[#071020]">
      {/* Marka Başlığı */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-cyan-400/35 bg-cyan-500/12">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5 text-cyan-300"
              aria-hidden="true"
            >
              <path
                d="M12 2L4 5.5V11.8C4 16.9 7.4 21.4 12 22.8C16.6 21.4 20 16.9 20 11.8V5.5L12 2Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M8.5 13.5L11 11L13 13L16 9.5"
                stroke="#22d3ee"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="16" cy="9.5" r="1.4" fill="#22d3ee" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold tracking-tight text-slate-100">ROTAGUARD AI</span>
              <span className="font-mono-num rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.2 text-[10px] font-semibold text-cyan-300">
                V.1.0.3
              </span>
            </div>
            <p className="truncate text-[11px] text-[var(--text-muted)]">
              Lojistik Risk Kontrol Merkezi
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rg-btn rg-btn-ghost p-1.5 lg:hidden"
          aria-label="Menüyü kapat"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Ana Navigasyon */}
      <nav aria-label="Ana uygulama menüsü" className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Operasyon Modülleri
        </p>
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.key;
            return (
              <li key={item.key}>
                <a
                  href={getPagePath(item.key)}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                      return;
                    }
                    e.preventDefault();
                    onNavigate(item.key);
                    onCloseMobile();
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group flex w-full items-center justify-between gap-2.5 rounded-md border px-3 py-2.5 text-left transition-colors ${
                    isActive
                      ? 'border-cyan-400/35 bg-cyan-500/12 text-cyan-100'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-slate-100'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-cyan-300' : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium leading-tight">
                        {item.label}
                      </div>
                      <div className="truncate text-[11px] text-[var(--text-muted)]">
                        {item.shortDesc}
                      </div>
                    </div>
                  </div>
                  {item.key === 'alerts' && unreviewedAlerts > 0 && (
                    <span className="font-mono-num shrink-0 rounded-full border border-red-500/40 bg-red-500/20 px-1.5 py-0.5 text-[11px] font-semibold text-red-200">
                      {unreviewedAlerts}
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Alt Sistem Sağlığı & Demo Sıfırlama */}
      <div className="space-y-2.5 border-t border-[var(--border-subtle)] p-3">
        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-1)] p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium text-slate-300">
              <Activity className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              Sistem Durumu
            </span>
            <span className="font-mono-num text-[10px] text-[var(--text-muted)]">SQLite</span>
          </div>

          <div className="mt-2.5 space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Veritabanı</span>
              <span className="inline-flex items-center gap-1 font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {health?.database.connected ? 'Çevrimiçi' : 'Kontrol...'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">n8n + Gemini</span>
              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  n8nReady ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    n8nReady ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {n8nReady ? 'Bağlı' : 'Yapılandırılmadı'}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onRequestDemoReset}
          className="rg-btn rg-btn-secondary w-full justify-center text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Demo Verilerini Sıfırla
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Masaüstü Sabit Yan Menü */}
      <aside className="hidden w-[264px] shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobil / Tablet Yan Çekmece */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw]">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
