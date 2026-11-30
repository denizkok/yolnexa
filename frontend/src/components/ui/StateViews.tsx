import type { ReactNode } from 'react';
import { AlertCircle, RefreshCw, Unplug, CheckCircle2 } from 'lucide-react';
import type { N8nHealthStatus } from '../../types';

export function PageSkeleton({ cards = 5 }: { cards?: number }) {
  return (
    <div aria-busy="true" aria-label="Veriler yükleniyor" className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: cards }).map((_, i) => (
          <div
            key={i}
            className="rg-panel h-24 animate-pulse bg-[var(--bg-surface-2)]/60 p-4"
          >
            <div className="h-3 w-24 rounded bg-slate-700/60" />
            <div className="mt-3 h-7 w-16 rounded bg-slate-700/80" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rg-panel h-72 animate-pulse bg-[var(--bg-surface-2)]/50 lg:col-span-7" />
        <div className="rg-panel h-72 animate-pulse bg-[var(--bg-surface-2)]/50 lg:col-span-5" />
      </div>
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/35 bg-red-950/35 px-4 py-3 text-sm text-red-200"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
        <div>
          <p className="font-medium text-red-100">Veri yüklenirken bir hata oluştu</p>
          <p className="mt-0.5 text-xs text-red-200/90">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="rg-btn rg-btn-secondary shrink-0">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Tekrar Dene
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rg-panel flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-md border border-[var(--border-default)] bg-[var(--bg-surface-2)] text-[var(--text-secondary)]">
        {icon}
      </div>
      <h3 className="mt-3 text-sm font-semibold text-slate-100">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function N8nStatusBanner({ status }: { status?: N8nHealthStatus | null }) {
  if (!status) return null;

  if (status.configured && status.reachable) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-950/25 px-4 py-2.5 text-xs text-emerald-200">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-emerald-100">n8n + Gemini Bağlantısı Aktif:</strong>{' '}
            {status.message}
          </span>
        </div>
        {status.webhookUrlPreview && (
          <span className="font-mono-num text-[11px] text-emerald-300/80">
            {status.webhookUrlPreview}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/35 bg-amber-950/25 px-4 py-2.5 text-xs text-amber-200">
      <div className="flex items-start gap-2.5">
        <Unplug className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
        <div>
          <span className="font-semibold text-amber-100">
            n8n Otomasyon Bağlantısı Hazır Değil:
          </span>{' '}
          {status.message}
        </div>
      </div>
      <span className="rounded border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-200">
        Deterministik Motor Aktif
      </span>
    </div>
  );
}
