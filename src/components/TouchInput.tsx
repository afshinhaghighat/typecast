import { useEffect, useRef, useState } from "react";
import { bumpCount } from "../lib/counter";

/** Kept in the field so a backspace always has something to delete, even at the start. */
const SENTINEL = " ";

/**
 * A transparent text field laid over the typing text. Tapping the text focuses it,
 * which opens the on-screen keyboard; whatever the keyboard writes is diffed against
 * the last value and replayed as key presses. Diffing (rather than reading keydown)
 * is what works on Android, whose keyboards report every key as "Unidentified".
 */
export function TouchInput({ onKey, disabled }: { onKey: (key: string) => void; disabled?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const prev = useRef(SENTINEL);
  const composing = useRef(false);
  const [focused, setFocused] = useState(false);

  const resetField = () => {
    const el = ref.current;
    if (!el) return;
    el.value = SENTINEL;
    prev.current = SENTINEL;
  };

  useEffect(resetField, []);

  const onInput = () => {
    const el = ref.current;
    if (!el) return;
    const cur = el.value;
    const was = prev.current;
    let k = 0;
    while (k < was.length && k < cur.length && was[k] === cur[k]) k++;
    for (let i = k; i < was.length; i++) {
      bumpCount();
      onKey("Backspace");
    }
    for (const ch of cur.slice(k)) {
      if (ch === "\n") continue;
      bumpCount();
      onKey(ch === "\u00a0" ? " " : ch);
    }
    prev.current = cur;
    if (!composing.current) resetField();
  };

  return (
    <>
      <input
        aria-label="Type here"
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
        data-touch-input=""
        disabled={disabled}
        enterKeyHint="done"
        onBlur={() => setFocused(false)}
        onCompositionEnd={() => {
          // Don't reset here: in some browsers the final input event comes after this one,
          // and it must still be diffed against the composed text. The next input resets.
          composing.current = false;
        }}
        onCompositionStart={() => {
          composing.current = true;
        }}
        onFocus={(e) => {
          setFocused(true);
          resetField();
          // Keep the text above the on-screen keyboard.
          const box = e.currentTarget.parentElement;
          setTimeout(() => box?.scrollIntoView({ block: "center", behavior: "smooth" }), 300);
        }}
        onInput={onInput}
        ref={ref}
        spellCheck={false}
        // 16px stops iOS from zooming the page when the field gets focus.
        style={{ fontSize: 16 }}
        type="text"
      />
      {!focused && !disabled && (
        <span className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center">
          <span className="rounded-full bg-ink px-4 py-2 font-bold font-sans text-bg text-sm shadow-lg">Tap to start typing</span>
        </span>
      )}
    </>
  );
}
