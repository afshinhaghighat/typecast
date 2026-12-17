import { useLayoutEffect, useMemo, useRef, useState } from "react";

interface TextDisplayProps {
  target: string;
  typed: string;
  /** Hide the blink while the user is actively typing. */
  typing: boolean;
  /** Index that just got a wrong key in strict mode. */
  errorAt?: number | null;
  /** Number of visible lines. */
  lines?: number;
  /** sm: a compact guide line, for phones where the keyboard takes the room. */
  size?: "sm" | "md" | "lg";
}

export function TextDisplay({ target, typed, typing, errorAt, lines = 3, size = "md" }: TextDisplayProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const [caret, setCaret] = useState({ x: 0, y: 0, h: 0 });
  const [offset, setOffset] = useState(0);

  // Words with their trailing space, so lines wrap between words.
  const words = useMemo(() => {
    const out: { start: number; text: string }[] = [];
    const re = /\S+\s*|\s+/g;
    let m: RegExpExecArray | null = re.exec(target);
    while (m) {
      out.push({ start: m.index, text: m[0] });
      m = re.exec(target);
    }
    return out;
  }, [target]);

  const pos = typed.length;

  useLayoutEffect(() => {
    const el = caretRef.current;
    const box = boxRef.current;
    if (!el || !box) return;
    const lineH = el.offsetHeight;
    const y = el.offsetTop;
    setCaret({ x: el.offsetLeft, y, h: lineH });
    // Keep the caret on the second line once we're past the first.
    setOffset(Math.max(0, y - (lines > 1 ? lineH : 0)));
  }, [pos, target, lines]);

  const LEADING = { sm: 1.55, md: 1.65, lg: 1.6 };
  const text = { sm: "text-[17px] leading-[1.55]", md: "text-[26px] leading-[1.65]", lg: "text-[30px] leading-[1.6]" }[size];

  return (
    <div
      className={`relative overflow-hidden font-mono ${text}`}
      ref={boxRef}
      style={{ height: `${lines * LEADING[size]}em` }}
    >
      <div className="relative transition-transform duration-200 ease-out" style={{ transform: `translateY(${-offset}px)` }}>
        {words.map((w) => (
          <span className="inline-block whitespace-pre" key={w.start}>
            {[...w.text].map((ch, j) => {
              const i = w.start + j;
              let cls = "text-faint";
              if (i < pos) {
                const t = typed[i];
                if (t === ch) cls = "text-ink";
                else if (t === "\u0000") cls = "text-faint underline decoration-bad decoration-2 underline-offset-[6px]";
                else cls = ch === " " ? "bg-bad/25 rounded-sm" : "text-bad underline decoration-2 underline-offset-[6px]";
              }
              if (i === errorAt) cls = "nudge inline-block rounded-sm bg-bad/15 text-bad";
              return (
                <span className={cls} key={i} ref={i === pos ? caretRef : undefined}>
                  {ch}
                </span>
              );
            })}
          </span>
        ))}
        {pos >= target.length && <span ref={caretRef}>&#8203;</span>}
        <span
          aria-hidden
          className={`absolute w-[3px] rounded-full bg-accent transition-[left,top] duration-100 ease-out ${typing ? "" : "caret-idle"}`}
          style={{ left: caret.x - 1, top: caret.y + caret.h * 0.15, height: caret.h * 0.7 }}
        />
      </div>
    </div>
  );
}
