import type { TestConfig } from "../lib/test-config";

function Chip({ on, onClick, children, compact }: { on: boolean; onClick: () => void; children: React.ReactNode; compact?: boolean }) {
  return (
    <button
      className={`shrink-0 rounded-full font-semibold transition-colors ${compact ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-[13px]"} ${
        on ? "bg-accent text-accent-ink" : "text-muted hover:bg-sunken hover:text-ink"
      }`}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

/** compact: one short row that scrolls sideways, for phones. */
export function ModeBar({ config, onChange, compact }: { config: TestConfig; onChange: (c: TestConfig) => void; compact?: boolean }) {
  const set = (patch: Partial<TestConfig>) => onChange({ ...config, ...patch });
  const group = `flex shrink-0 items-center gap-1 rounded-full bg-surface p-1 shadow-sm ring-1 ring-line`;
  return (
    <div
      className={
        compact
          ? "flex w-full items-center gap-1.5 overflow-x-auto py-0.5 [scrollbar-width:none]"
          : "flex flex-wrap items-center justify-center gap-2"
      }
    >
      <div className={group}>
        {(["time", "words", "quote"] as const).map((m) => (
          <Chip compact={compact} key={m} on={config.mode === m} onClick={() => set({ mode: m })}>
            {m}
          </Chip>
        ))}
      </div>
      {config.mode !== "quote" && (
        <div className={group}>
          {config.mode === "time"
            ? ([15, 30, 60, 120] as const).map((t) => (
                <Chip compact={compact} key={t} on={config.time === t} onClick={() => set({ time: t })}>
                  {t}s
                </Chip>
              ))
            : ([10, 25, 50, 100] as const).map((w) => (
                <Chip compact={compact} key={w} on={config.words === w} onClick={() => set({ words: w })}>
                  {w}
                </Chip>
              ))}
        </div>
      )}
      {config.mode !== "quote" && (
        <div className={group}>
          <Chip compact={compact} on={config.punctuation} onClick={() => set({ punctuation: !config.punctuation })}>
            punctuation
          </Chip>
          <Chip compact={compact} on={config.numbers} onClick={() => set({ numbers: !config.numbers })}>
            numbers
          </Chip>
        </div>
      )}
    </div>
  );
}
