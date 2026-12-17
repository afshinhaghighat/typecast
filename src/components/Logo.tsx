/** Typecast mark: a single keycap with a "t" legend. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg aria-hidden fill="none" height={size} viewBox="0 0 32 32" width={size}>
      <rect fill="var(--brand-skirt)" height="26" rx="6" width="28" x="2" y="4" />
      <rect fill="var(--brand)" height="19" rx="4.5" width="22" x="5" y="3" />
      <path d="M15.2 6.4v9.6a2.2 2.2 0 0 0 2.2 2.2h1.8M12.2 10.4h7" stroke="var(--brand-ink)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.6" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`flex items-center ${compact ? "gap-2" : "gap-2.5"}`}>
      <LogoMark size={compact ? 22 : 28} />
      <span className={`font-extrabold tracking-[-0.03em] ${compact ? "text-[17px]" : "text-[21px]"}`}>typecast</span>
    </span>
  );
}
