import { useEffect, useState } from "react";

const QUERY = "(pointer: coarse) and (orientation: portrait) and (max-width: 640px)";
const DISMISSED = "typecast:rotate-dismissed";

type LockableOrientation = ScreenOrientation & { lock?: (o: "landscape") => Promise<void> };

/** Asks phone users in portrait to turn sideways; goes away on its own once they do. */
export function RotatePrompt() {
  const [portrait, setPortrait] = useState(() => typeof matchMedia !== "undefined" && matchMedia(QUERY).matches);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISSED) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const mq = matchMedia(QUERY);
    const on = () => setPortrait(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  if (!portrait || dismissed) return null;

  const orientation = (typeof screen !== "undefined" ? screen.orientation : undefined) as LockableOrientation | undefined;
  // Android Chrome can rotate for the user, but only from fullscreen. iOS can't, so it only gets the hint.
  const canLock = typeof orientation?.lock === "function" && !!document.documentElement.requestFullscreen;

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISSED, "1");
    } catch {}
    setDismissed(true);
  };

  const rotate = async () => {
    try {
      await document.documentElement.requestFullscreen();
      await orientation?.lock?.("landscape");
    } catch {
      dismiss();
    }
  };

  return (
    <div
      aria-labelledby="rotate-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-bg/95 px-8 text-center backdrop-blur-sm"
      role="dialog"
    >
      <PhoneIcon />
      <div>
        <h2 className="font-extrabold text-2xl tracking-tight" id="rotate-title">
          Turn your phone sideways
        </h2>
        <p className="mx-auto mt-2 max-w-xs text-muted">
          Typecast needs the width. In landscape the text and your keyboard both fit on screen.
        </p>
      </div>
      <div className="flex flex-col items-center gap-2">
        {canLock && (
          <button className="rounded-full bg-accent px-6 py-3 font-bold text-accent-ink" onClick={rotate} type="button">
            Rotate to landscape
          </button>
        )}
        <button className="rounded-full px-5 py-2.5 font-bold text-muted text-sm" onClick={dismiss} type="button">
          Continue in portrait
        </button>
      </div>
    </div>
  );
}

function PhoneIcon() {
  return (
    <svg aria-hidden className="rotate-hint text-accent" fill="none" height="88" stroke="currentColor" strokeLinecap="round" strokeWidth="2" viewBox="0 0 48 48" width="88">
      <rect height="36" rx="4" width="22" x="13" y="6" />
      <path d="M21 37h6" />
    </svg>
  );
}
