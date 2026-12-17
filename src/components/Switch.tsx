export function Switch({
  checked,
  onChange,
  label,
  compact = false,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  /** Smaller, for the phone header. */
  compact?: boolean;
}) {
  return (
    <button
      aria-checked={checked}
      className={`group flex items-center rounded-full py-1 pr-1 font-bold ${compact ? "gap-1.5 pl-2.5 text-xs" : "gap-2.5 pl-3 text-sm"}`}
      onClick={() => onChange(!checked)}
      role="switch"
      type="button"
    >
      <span className={checked ? "text-ink" : "text-muted group-hover:text-ink"}>{label}</span>
      <span className={`relative rounded-full transition-colors ${compact ? "h-5 w-9" : "h-6 w-11"} ${checked ? "bg-accent" : "bg-line"}`}>
        <span
          className={`absolute top-0.5 left-0.5 rounded-full bg-surface shadow transition-transform ${compact ? "size-4" : "size-5"} ${
            checked ? (compact ? "translate-x-4" : "translate-x-5") : ""
          }`}
        />
      </span>
    </button>
  );
}
