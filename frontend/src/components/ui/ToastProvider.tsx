import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastTone = 'success' | 'error' | 'warning' | 'info';

interface ToastRecord {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
}

interface ToastContextValue {
  notify: (tone: ToastTone, title: string, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  notify: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastRecord;
  onDismiss: (id: string) => void;
}) {
  const itemRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);

  useEffect(() => {
    const el = itemRef.current;
    if (!el) return;
    el.setAttribute('popover', 'manual');
    try {
      el.showPopover?.();
    } catch {
      el.classList.add(':popover-open');
    }

    const duration = toast.tone === 'error' ? 7500 : 5000;
    const timer = window.setInterval(() => {
      if (!pausedRef.current) {
        window.clearInterval(timer);
        onDismiss(toast.id);
      }
    }, duration);

    return () => {
      window.clearInterval(timer);
      try {
        el.hidePopover?.();
      } catch {
        el.classList.remove(':popover-open');
      }
    };
  }, [onDismiss, toast.id, toast.tone]);

  const toneStyles: Record<ToastTone, { icon: ReactNode; border: string }> = {
    success: {
      icon: <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />,
      border: 'border-emerald-500/35',
    },
    error: {
      icon: <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />,
      border: 'border-red-500/40',
    },
    warning: {
      icon: <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />,
      border: 'border-amber-500/40',
    },
    info: {
      icon: <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />,
      border: 'border-cyan-500/35',
    },
  };

  return (
    <div
      ref={itemRef}
      className={`rg-toast-item ${toneStyles[toast.tone].border}`}
      onFocus={() => {
        pausedRef.current = true;
      }}
      onBlur={() => {
        pausedRef.current = false;
      }}
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
    >
      {toneStyles[toast.tone].icon}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-slate-100">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            {toast.description}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-700/50 hover:text-slate-100"
        aria-label="Bildirimi kapat"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const [announcement, setAnnouncement] = useState('');

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback((tone: ToastTone, title: string, description?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const spoken = description ? `${title}. ${description}` : title;

    const docWithNotify = document as Document & { ariaNotify?: (msg: string) => void };
    if (typeof docWithNotify.ariaNotify === 'function') {
      docWithNotify.ariaNotify(spoken);
    } else {
      setAnnouncement('');
      window.setTimeout(() => setAnnouncement(spoken), 50);
    }

    const pushToast = () => {
      setToasts((prev) => [...prev.slice(-3), { id, tone, title, description }]);
    };

    // Modal açıkken toast'ı arka planda kaybetmemek için kısa erteleme kontrolü
    if (document.querySelector('dialog[open]')) {
      window.setTimeout(pushToast, 320);
    } else {
      pushToast();
    }
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <p className="visually-hidden">Ekran okuyucu bildirimleri</p>
      <div aria-live="polite" className="visually-hidden">
        {announcement}
      </div>
      <div role="region" aria-label="Sistem bildirimleri" className="rg-toast-stack">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
