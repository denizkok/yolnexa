import type {
  AlertSeverity,
  ApprovalStatus,
  PriorityLevel,
  RiskLevel,
  ShipmentStatus,
} from '../../types';
import {
  ALERT_SEVERITY_LABELS,
  APPROVAL_STATUS_LABELS,
  PRIORITY_LABELS,
  RISK_LABELS,
  STATUS_LABELS,
} from '../../lib/formatters';

export function RiskBadge({ level, score }: { level: RiskLevel; score?: number }) {
  const styles: Record<RiskLevel, string> = {
    LOW: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300',
    MEDIUM: 'border-amber-500/35 bg-amber-500/14 text-amber-300',
    HIGH: 'border-red-500/40 bg-red-500/15 text-red-300',
  };

  const dot: Record<RiskLevel, string> = {
    LOW: 'bg-emerald-400',
    MEDIUM: 'bg-amber-400',
    HIGH: 'bg-red-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium ${styles[level]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot[level]}`} aria-hidden="true" />
      <span>{RISK_LABELS[level]}</span>
      {score !== undefined && (
        <span className="font-mono-num ml-0.5 border-l border-current/25 pl-1.5 font-semibold">
          {score}
        </span>
      )}
    </span>
  );
}

export function StatusBadge({ status }: { status: ShipmentStatus }) {
  const styles: Record<ShipmentStatus, string> = {
    PLANNED: 'border-slate-500/35 bg-slate-500/15 text-slate-300',
    IN_TRANSIT: 'border-cyan-500/35 bg-cyan-500/14 text-cyan-300',
    AT_RISK: 'border-amber-500/35 bg-amber-500/14 text-amber-300',
    DELAYED: 'border-red-500/40 bg-red-500/15 text-red-300',
    DELIVERED: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300',
    CANCELLED: 'border-slate-600/40 bg-slate-700/20 text-slate-400',
  };

  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${styles[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  const styles: Record<AlertSeverity, string> = {
    INFO: 'border-cyan-500/30 bg-cyan-500/12 text-cyan-300',
    WARNING: 'border-amber-500/35 bg-amber-500/14 text-amber-300',
    CRITICAL: 'border-red-500/45 bg-red-500/16 text-red-300',
  };

  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${styles[severity]}`}>
      {ALERT_SEVERITY_LABELS[severity]}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  const styles: Record<PriorityLevel, string> = {
    LOW: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-300',
    MEDIUM: 'border-cyan-500/30 bg-cyan-500/12 text-cyan-300',
    HIGH: 'border-amber-500/35 bg-amber-500/14 text-amber-300',
    CRITICAL: 'border-red-500/45 bg-red-500/16 text-red-300',
  };

  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${styles[priority]}`}>
      {PRIORITY_LABELS[priority]}
    </span>
  );
}

export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  const styles: Record<ApprovalStatus, string> = {
    PENDING: 'border-amber-500/35 bg-amber-500/12 text-amber-300',
    APPROVED: 'border-cyan-500/35 bg-cyan-500/14 text-cyan-300',
    IMPLEMENTED: 'border-emerald-500/35 bg-emerald-500/14 text-emerald-300',
    REJECTED: 'border-slate-500/35 bg-slate-500/15 text-slate-300',
  };

  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${styles[status]}`}>
      {APPROVAL_STATUS_LABELS[status]}
    </span>
  );
}

export function DataSourceTag({ isSimulated }: { isSimulated: boolean }) {
  return isSimulated ? (
    <span
      className="inline-flex items-center rounded border border-slate-500/30 bg-slate-800/70 px-1.5 py-0.5 text-[11px] font-medium text-slate-300"
      title="Başlangıç demo senaryosu kapsamında oluşturulmuş simülasyon kaydı"
    >
      Simülasyon Verisi
    </span>
  ) : (
    <span
      className="inline-flex items-center rounded border border-cyan-500/35 bg-cyan-500/12 px-1.5 py-0.5 text-[11px] font-medium text-cyan-300"
      title="Kullanıcı tarafından operasyon panelinden oluşturulan canlı kayıt"
    >
      Kullanıcı Kaydı
    </span>
  );
}

export function AiSourceTag({ source }: { source: 'N8N_GEMINI' | 'SIMULATED_DEMO' }) {
  return source === 'N8N_GEMINI' ? (
    <span className="inline-flex items-center rounded border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-200">
      Canlı n8n + Gemini
    </span>
  ) : (
    <span className="inline-flex items-center rounded border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-200">
      Simülasyon Örneği (Canlı Gemini Değildir)
    </span>
  );
}
