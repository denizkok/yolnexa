interface YolnexaMarkProps {
  className?: string;
}

export function YolnexaMark({ className = 'h-9 w-9' }: YolnexaMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ynx-mark-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0B1426" />
          <stop offset="100%" stopColor="#111827" />
        </linearGradient>
        <linearGradient
          id="ynx-mark-stroke"
          x1="12"
          y1="12"
          x2="52"
          y2="54"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="14"
        fill="url(#ynx-mark-bg)"
        stroke="#22D3EE"
        strokeOpacity="0.5"
        strokeWidth="2"
      />
      <path
        d="M32 9L51 19.5V44.5L32 55L13 44.5V19.5L32 9Z"
        stroke="#1E3A5F"
        strokeWidth="1.8"
        fill="rgba(15,23,42,0.55)"
      />
      <path
        d="M21 21L32 33.5L43 21"
        stroke="url(#ynx-mark-stroke)"
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32 33.5V47"
        stroke="url(#ynx-mark-stroke)"
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <circle cx="21" cy="21" r="3.4" fill="#22D3EE" />
      <circle cx="43" cy="21" r="3.4" fill="#3B82F6" />
      <circle cx="32" cy="33.5" r="3.6" fill="#F8FAFC" stroke="#22D3EE" strokeWidth="1.8" />
      <circle cx="32" cy="47" r="3.2" fill="#22D3EE" />
    </svg>
  );
}

interface YolnexaLogoProps {
  version?: string;
  showSlogan?: boolean;
}

export function YolnexaLogo({ version = 'V.1.0.3', showSlogan = true }: YolnexaLogoProps) {
  return (
    <div className="flex items-center gap-2.5">
      <YolnexaMark className="h-9 w-9 shrink-0 drop-shadow-[0_0_10px_rgba(34,211,238,0.22)]" />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="font-bold tracking-tight text-slate-50">YOLNEXA</span>
          <span className="text-[11px] font-semibold tracking-wide text-cyan-300">
            Intelligence
          </span>
        </div>
        <div className="mt-0.5 flex items-center gap-1.5">
          {showSlogan && (
            <p className="truncate text-[10px] font-medium tracking-wide text-[var(--text-muted)]">
              Predict. Prevent. Perform.
            </p>
          )}
          <span className="font-mono-num shrink-0 rounded border border-blue-400/35 bg-blue-500/12 px-1 py-0.2 text-[9px] font-semibold text-cyan-300">
            {version}
          </span>
        </div>
      </div>
    </div>
  );
}
