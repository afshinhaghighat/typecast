import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { bumpCount } from "../lib/counter";
import { useSettings } from "../hooks/useSettings";
import { themeVars } from "../lib/keyboard-themes";
import { FINGER_VAR, type KeyboardStyle, type KeyDef, rowsFor, strokeFor } from "../lib/layout";
import { playKey } from "../lib/sound";

interface KeyboardProps {
  /** Next character the user should type; its key (and shift) get highlighted. */
  nextChar?: string | null;
  /** Tint every key with the color of the finger that presses it. */
  fingerColors?: boolean;
  /** Keys in focus for the current lesson; others are dimmed. */
  focusChars?: Set<string> | null;
  className?: string;
  /**
   * Makes the keys tappable: each tap is reported as the character it types
   * (shift and caps lock applied), or as "Backspace", "Tab", "Escape", "Enter".
   */
  onKey?: (key: string) => void;
  /** Leave out the esc/function row, to save height on phones. */
  compact?: boolean;
}

interface Skin {
  unit: number;
  gap: number;
}

const SKINS: Record<KeyboardStyle, Skin> = {
  mechanical: { unit: 46, gap: 3 },
  mac: { unit: 44, gap: 6 },
};

const ACCENT_KEYS = new Set(["Escape", "Enter"]);

interface CapProps {
  keyDef: KeyDef;
  pressed: boolean;
  target: boolean;
  fingerColors: boolean;
  dim: boolean;
  width: number;
  height: number;
}

/** The on-screen keyboard, as a 75% mechanical board or a flat Mac-style slab. */
export function Keyboard({ nextChar, fingerColors, focusChars, className = "", onKey, compact }: KeyboardProps) {
  const { keyboardStyle: style, keyboardTheme } = useSettings();
  const vars = themeVars(keyboardTheme) as React.CSSProperties | undefined;
  const skin = SKINS[style];
  const held = usePressedKeys();
  const touch = useTouchKeys(onKey);
  const pressed = touch ? new Set([...held, ...touch.down]) : held;
  const stroke = nextChar ? strokeFor(nextChar) : null;
  const targets = new Set<string>();
  if (stroke) {
    targets.add(stroke.key.code);
    if (stroke.shiftKey) targets.add(stroke.shiftKey.code);
  }
  const Cap = style === "mac" ? FlatKey : Keycap;

  const cap = (key: KeyDef, height: number) => (
    <Cap
      dim={!!focusChars && !inFocus(key, focusChars)}
      fingerColors={!!fingerColors}
      height={height}
      key={key.code}
      keyDef={key}
      pressed={pressed.has(key.code)}
      target={targets.has(key.code)}
      width={key.width * skin.unit + (key.width - 1) * skin.gap}
    />
  );

  const rows = rowsFor(style).slice(compact ? 1 : 0).map((row, i) => {
    const allHalf = row.every((k) => k.half);
    // Compact (phone) keys are a little flatter: wider than tall fits a landscape screen.
    const unitH = compact ? Math.round(skin.unit * 0.8) : skin.unit;
    const rowHeight = allHalf ? Math.round(skin.unit * 0.55) : unitH;
    const items: ReactNode[] = [];
    for (let j = 0; j < row.length; j++) {
      const key = row[j];
      if (!allHalf && key.half) {
        // Stack consecutive half-height keys (Mac up/down arrows) in one column.
        const stack: KeyDef[] = [];
        while (j < row.length && row[j].half) stack.push(row[j++]);
        j--;
        const h = (unitH - skin.gap) / 2;
        items.push(
          <div className="flex flex-col" key={stack.map((k) => k.code).join("+")} style={{ gap: skin.gap }}>
            {stack.map((k) => cap(k, h))}
          </div>
        );
      } else {
        items.push(cap(key, rowHeight));
      }
    }
    return (
      <div className="flex" key={i} style={{ gap: skin.gap, marginBottom: style === "mechanical" && i === 0 && !compact ? 5 : 0 }}>
        {items}
      </div>
    );
  });

  if (style === "mac") {
    return (
      <div
        aria-hidden
        className={`inline-flex select-none flex-col rounded-[16px] p-[10px] ${touch ? "touch-manipulation" : ""} ${className}`}
        onPointerDown={touch?.onPointerDown}
        style={{
          ...vars,
          gap: skin.gap,
          background: "linear-gradient(180deg, var(--slab-top), var(--slab-bottom))",
          boxShadow:
            "inset 0 1px 0 rgb(255 255 255 / 0.35), inset 0 -1px 0 rgb(0 0 0 / 0.15), 0 24px 50px -26px rgb(10 14 30 / 0.45), 0 1px 2px rgb(10 14 30 / 0.15)",
        }}
      >
        {rows}
      </div>
    );
  }

  return (
    <div
      aria-hidden
      className={`inline-block select-none rounded-[20px] p-[14px] ${touch ? "touch-manipulation" : ""} ${className}`}
      onPointerDown={touch?.onPointerDown}
      style={{
        ...vars,
        background: "linear-gradient(180deg, var(--case-top), var(--case-bottom))",
        boxShadow:
          "inset 0 1px 0 rgb(255 255 255 / 0.25), inset 0 -2px 0 rgb(0 0 0 / 0.25), 0 30px 60px -28px rgb(10 14 30 / 0.55), 0 2px 4px rgb(10 14 30 / 0.12)",
      }}
    >
      <div
        className="flex flex-col rounded-[10px] p-[5px]"
        style={{ gap: skin.gap, background: "var(--plate)", boxShadow: "inset 0 2px 6px rgb(0 0 0 / 0.6)" }}
      >
        {rows}
      </div>
    </div>
  );
}

function inFocus(key: KeyDef, focus: Set<string>) {
  if (key.code === "Space") return true;
  if (key.code.startsWith("Shift")) return [...focus].some((c) => c !== c.toLowerCase());
  return focus.has(key.base) || focus.has(key.shift);
}

const isModifier = (key: KeyDef) => !key.base && key.code !== "Space";
const shiftLegend = (key: KeyDef) =>
  key.shift && key.base && key.shift !== key.base && !/^[a-z]$/.test(key.base) ? key.shift : null;

/* ── Mechanical: sculpted keycap with skirt and dished top ─────────────── */

function mechColors(key: KeyDef, fingerColors: boolean, target: boolean) {
  if (target || ACCENT_KEYS.has(key.code)) return { cap: "var(--cap-accent)", legend: "var(--legend-accent)" };
  if (fingerColors && !isModifier(key)) {
    return { cap: `color-mix(in srgb, ${FINGER_VAR[key.finger]} 72%, var(--cap-alpha))`, legend: "#1f2430" };
  }
  return isModifier(key)
    ? { cap: "var(--cap-mod)", legend: "var(--legend-mod)" }
    : { cap: "var(--cap-alpha)", legend: "var(--legend-alpha)" };
}

function Keycap({ keyDef, pressed, target, fingerColors, dim, width, height }: CapProps) {
  const { cap, legend } = mechColors(keyDef, fingerColors, target);
  const isWide = keyDef.width > 1.3 && isModifier(keyDef);
  const isFn = /^F\d+$/.test(keyDef.code);
  const top = shiftLegend(keyDef);

  return (
    <div
      className={`relative rounded-[7px] transition-[transform,opacity] duration-[60ms] ${target ? "key-target z-10" : ""}`}
      data-code={keyDef.code}
      style={{
        width,
        height,
        opacity: dim ? 0.42 : 1,
        background: `linear-gradient(180deg, color-mix(in srgb, ${cap} 78%, black) 0%, color-mix(in srgb, ${cap} 62%, black) 100%)`,
        boxShadow: pressed ? "none" : "0 2px 1px rgb(0 0 0 / 0.45)",
        transform: pressed ? "translateY(2px)" : undefined,
      }}
    >
      <div
        className={`absolute flex rounded-[6px] font-semibold transition-[top,bottom] duration-[60ms] ${
          isWide ? "items-start justify-start px-2 pt-1.5 text-[10px]" : "flex-col items-center justify-center text-[11px]"
        }`}
        style={{
          top: pressed ? 3 : 2,
          left: 4,
          right: 4,
          bottom: pressed ? 4 : 7,
          color: legend,
          background: `linear-gradient(180deg, color-mix(in srgb, ${cap} 88%, white) 0%, ${cap} 55%, color-mix(in srgb, ${cap} 94%, black) 100%)`,
          boxShadow: "inset 0 1px 0 rgb(255 255 255 / 0.22), inset 0 -1px 1px rgb(0 0 0 / 0.12)",
        }}
      >
        {top && <span className="text-[9px] leading-none opacity-70">{top}</span>}
        <span className={`${isWide ? "lowercase" : ""} ${isFn ? "text-[9px]" : ""} ${top ? "mt-0.5 leading-none" : ""}`}>
          {keyDef.label}
        </span>
        {keyDef.bump && <span className="absolute bottom-[5px] left-1/2 h-[2px] w-3 -translate-x-1/2 rounded-full bg-current opacity-45" />}
      </div>
    </div>
  );
}

/* ── Mac-style: flat, low-profile key ──────────────────────────────────── */

function FlatKey({ keyDef, pressed, target, fingerColors, dim, width, height }: CapProps) {
  const fill = target
    ? "var(--accent)"
    : fingerColors && !isModifier(keyDef)
      ? `color-mix(in srgb, ${FINGER_VAR[keyDef.finger]} 60%, var(--flat-key))`
      : "var(--flat-key)";
  const color = target ? "var(--accent-ink)" : fingerColors && !isModifier(keyDef) ? "#1f2430" : "var(--flat-legend)";
  const top = shiftLegend(keyDef);
  const isMod = isModifier(keyDef) && keyDef.width > 1;
  const isRight = ["Backspace", "Enter", "ShiftRight", "MetaRight", "AltRight"].includes(keyDef.code);
  const small = keyDef.half || isModifier(keyDef);

  return (
    <div
      data-code={keyDef.code}
      className={`relative flex rounded-[6px] transition-[transform,filter,opacity] duration-[50ms] ${target ? "key-target z-10" : ""} ${
        isMod ? `items-end px-1.5 pb-1 ${isRight ? "justify-end" : "justify-start"}` : "flex-col items-center justify-center"
      }`}
      style={{
        width,
        height,
        opacity: dim ? 0.42 : 1,
        background: fill,
        color,
        boxShadow: pressed
          ? "inset 0 1px 2px rgb(0 0 0 / 0.25)"
          : "0 1px 0 rgb(0 0 0 / 0.22), 0 0 0 0.5px rgb(0 0 0 / 0.06), inset 0 0.5px 0 rgb(255 255 255 / 0.4)",
        filter: pressed ? "brightness(0.92)" : undefined,
        transform: pressed ? "scale(0.97)" : undefined,
      }}
    >
      {top && <span className="text-[9px] leading-none opacity-75">{top}</span>}
      <span className={`${small ? "text-[9px]" : "text-[12px]"} ${top ? "mt-0.5 leading-none" : ""} font-medium`}>
        {keyDef.code === "Lock" ? "" : keyDef.label}
      </span>
      {keyDef.code === "Lock" && <span className="size-3 rounded-full ring-1 ring-current opacity-40" />}
      {keyDef.bump && <span className="absolute bottom-[5px] left-1/2 h-[2px] w-3 -translate-x-1/2 rounded-full bg-current opacity-40" />}
    </div>
  );
}

const KEY_BY_CODE = new Map(rowsFor("mechanical").concat(rowsFor("mac")).flat().map((k) => [k.code, k]));
const PASS_THROUGH = new Set(["Backspace", "Tab", "Escape", "Enter"]);

/** Tap-to-type state: one-shot shift, caps lock, and keys lit briefly after a tap. */
function useTouchKeys(onKey?: (key: string) => void) {
  const { sound, muted, volume } = useSettings();
  const [shift, setShift] = useState(false);
  const [caps, setCaps] = useState(false);
  const [flash, setFlash] = useState<Set<string>>(() => new Set());
  const timers = useRef(new Map<string, number>());

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((id) => clearTimeout(id));
  }, []);

  if (!onKey) return null;

  const light = (code: string) => {
    setFlash((s) => new Set(s).add(code));
    clearTimeout(timers.current.get(code));
    timers.current.set(
      code,
      window.setTimeout(() => {
        setFlash((s) => {
          const next = new Set(s);
          next.delete(code);
          return next;
        });
        playKey(sound, muted ? 0 : volume, code, "up");
      }, 110)
    );
  };

  const onPointerDown = (e: PointerEvent) => {
    const code = (e.target as HTMLElement).closest<HTMLElement>("[data-code]")?.dataset.code;
    const key = code && KEY_BY_CODE.get(code);
    if (!key) return;
    // Keep focus (and any open on-screen keyboard) where it is, and stop double-tap zoom.
    e.preventDefault();
    if (code === "ShiftLeft" || code === "ShiftRight") setShift((v) => !v);
    else if (code === "CapsLock") setCaps((v) => !v);
    else if (PASS_THROUGH.has(code)) onKey(code);
    else if (key.base) {
      const letter = /^[a-z]$/.test(key.base);
      const upper = letter ? shift !== caps : shift;
      onKey(upper ? key.shift : key.base);
      setShift(false);
    } else return;
    bumpCount();
    playKey(sound, muted ? 0 : volume, code, "down");
    light(code);
  };

  const down = new Set(flash);
  if (shift) {
    down.add("ShiftLeft");
    down.add("ShiftRight");
  }
  if (caps) down.add("CapsLock");
  return { onPointerDown, down };
}

/** Physical keys currently held down, by KeyboardEvent.code. */
function usePressedKeys() {
  const [pressed, setPressed] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    const down = (e: KeyboardEvent) => setPressed((s) => (s.has(e.code) ? s : new Set(s).add(e.code)));
    const up = (e: KeyboardEvent) =>
      setPressed((s) => {
        if (!s.has(e.code)) return s;
        const next = new Set(s);
        next.delete(e.code);
        return next;
      });
    const clear = () => setPressed(new Set());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);
  return pressed;
}
