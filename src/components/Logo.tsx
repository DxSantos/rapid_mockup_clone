export function Logo({ size = 40 }: { size?: number }) {
  return (
    <div className="flex items-center gap-3">
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect width="48" height="48" rx="14" fill="#6d28d9" />
        <path d="M14 34 V14h8a6 6 0 0 1 6 6v6h10a6 6 0 0 1 6 6h8v8H14z" fill="#fff" />
        <circle cx="36" cy="36" r="4" fill="#c4b5fd" />
      </svg>
      <div className="leading-none">
        <p className="text-lg font-bold tracking-tight text-slate-900">DL Mockups</p>
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-violet-600">Mockups 2D &amp; 3D</p>
      </div>
    </div>
  );
}
