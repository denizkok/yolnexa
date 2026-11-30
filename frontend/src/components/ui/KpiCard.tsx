import type { ReactNode } from 'react';

interface KpiCardProps {
  label: string;
  value: string | number;
  detail?: string;
  icon: ReactNode;
  accent?: 'cyan' | 'green' | 'amber' | 'red' | 'slate';
}

export function KpiCard({ label, value, detail, icon, accent = 'cyan' }: KpiCardProps) {
  const accentStyles = {
    cyan: 'text-cyan-400 border-cyan-500/25 bg-cyan-500/10',
    green: 'text-emerald-400 border-emerald-500/25 bg-emerald-500/10',
    amber: 'text-amber-400 border-amber-500/25 bg-amber-500/10',
    red: 'text-red-400 border-red-500/25 bg-red-500/10',
    slate: 'text-slate-300 border-slate-500/25 bg-slate-500/10',
  };

  const topLine = {
    cyan: 'bg-cyan-400/70',
    green: 'bg-emerald-400/70',
    amber: 'bg-amber-400/70',
    red: 'bg-red-400/80',
    slate: 'bg-slate-400/50',
  };

  return (
    <div className="rg-panel relative overflow-hidden p-4">
      <div className={`absolute inset-x-0 top-0 h-[2px] ${topLine[accent]}`} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--text-secondary)]">{label}</p>
          <p className="font-mono-num mt-1.5 text-2xl font-semibold tracking-tight text-slate-100">
            {value}
          </p>
          {detail && (
            <p className="mt-1 truncate text-xs text-[var(--text-muted)]" title={detail}>
              {detail}
            </p>
          )}
        </div>
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border ${accentStyles[accent]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
