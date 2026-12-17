import { type ReactNode, useLayoutEffect, useRef, useState } from "react";

/**
 * Shrinks its child to the available width (never enlarges it), and to maxHeight
 * when given. For fixed-pixel pieces like the on-screen keyboard that would
 * otherwise overflow a phone.
 */
export function FitWidth({ children, className = "", maxHeight }: { children: ReactNode; className?: string; maxHeight?: number }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });

  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const measure = () => {
      // offsetWidth/Height ignore transforms, so this is the child's natural size.
      let scale = Math.min(1, o.clientWidth / i.offsetWidth);
      if (maxHeight) scale = Math.min(scale, maxHeight / i.offsetHeight);
      setFit({ scale, height: i.offsetHeight * scale });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, [maxHeight]);

  return (
    <div className={`flex w-full items-start justify-center ${className}`} ref={outer} style={{ height: fit.height || undefined }}>
      <div className="shrink-0 origin-top" ref={inner} style={{ transform: `scale(${fit.scale})` }}>
        {children}
      </div>
    </div>
  );
}
