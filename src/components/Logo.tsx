export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="12.5" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="16" cy="16" r="4.5" fill="currentColor" />
      <circle cx="26.6" cy="9.2" r="3.4" fill="#ffc21a" stroke="var(--logo-gap, #fff)" strokeWidth="2" />
    </svg>
  );
}

export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-brand ${className}`}>
      <LogoMark />
      <span className="font-display text-xl font-bold tracking-tight text-ink">Universe</span>
    </span>
  );
}
