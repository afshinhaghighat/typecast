import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FitWidth } from "./FitWidth";

/** Share of the screen height the docked keyboard may take. */
const MAX_SHARE = 0.46;

/**
 * Pins its child (the on-screen keyboard) to the bottom of the screen, the way a
 * phone keyboard sits, so it's in view from the first moment. The page gets
 * matching bottom padding so nothing ends up stuck behind it.
 */
export function KeyboardDock({ children }: { children: ReactNode }) {
  const dock = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState(() => Math.round(window.innerHeight * MAX_SHARE));

  useEffect(() => {
    const on = () => setMaxHeight(Math.round(window.innerHeight * MAX_SHARE));
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  useLayoutEffect(() => {
    const el = dock.current;
    if (!el) return;
    const body = document.body;
    const pad = () => {
      body.style.paddingBottom = `${el.offsetHeight}px`;
    };
    pad();
    const ro = new ResizeObserver(pad);
    ro.observe(el);
    return () => {
      ro.disconnect();
      body.style.paddingBottom = "";
    };
  }, []);

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-20 border-line border-t bg-bg/90 px-2 pt-2 backdrop-blur-md"
      ref={dock}
      style={{ paddingBottom: "max(8px, env(safe-area-inset-bottom))" }}
    >
      <FitWidth maxHeight={maxHeight}>{children}</FitWidth>
    </div>
  );
}
