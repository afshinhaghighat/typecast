import { useEffect, useSyncExternalStore } from "react";
import { useSettings } from "../hooks/useSettings";
import { useTouchDevice } from "../hooks/useTouchDevice";
import { getCount, subscribeCount } from "../lib/counter";
import { preloadSounds } from "../lib/sound";
import { Logo } from "./Logo";
import { SettingsMenu } from "./SettingsMenu";
import { Switch } from "./Switch";

const REPO = "https://github.com/afshinhaghighat/typecast";
const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

const pillBase = "flex items-center gap-2 rounded-full font-semibold text-sm transition-colors";
const pillSize = (touch: boolean) => (touch ? "size-8 justify-center" : "h-10 px-4");

export function Header({ settingsOpen, setSettingsOpen }: { settingsOpen: boolean; setSettingsOpen: (v: boolean) => void }) {
  const s = useSettings();
  // Phones get small icon-only buttons in one row, to leave the screen to the text and keyboard.
  const touch = useTouchDevice();
  const pill = `${pillBase} ${pillSize(touch)} bg-surface text-muted ring-1 ring-line hover:text-ink`;
  const label = touch ? "hidden" : "hidden sm:inline";

  // ⌘K / Ctrl+K toggles settings from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSettingsOpen(!settingsOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settingsOpen, setSettingsOpen]);

  return (
    <header
      className={`mx-auto flex w-full max-w-6xl items-center justify-between gap-3 ${
        touch ? "flex-nowrap px-4 py-1.5" : "flex-wrap px-4 py-4 sm:px-6 sm:py-5 short:py-2"
      }`}
    >
      <a aria-label="Typecast home" href="/">
        <Logo compact={touch} />
      </a>
      <div className={`flex items-center justify-end ${touch ? "gap-1.5" : "flex-wrap gap-2"}`}>
        <div className="rounded-full bg-surface ring-1 ring-line">
          <Switch checked={s.learn} compact={touch} label={touch ? "Learn" : "Learn touch typing"} onChange={(learn) => s.update({ learn })} />
        </div>
        <button
          aria-label={s.muted ? "Unmute key sounds" : "Mute key sounds"}
          aria-pressed={!s.muted}
          className={pill}
          onClick={() => {
            if (s.muted) preloadSounds(s.sound);
            s.update({ muted: !s.muted });
          }}
          title={s.muted ? "Sound off" : `Sound: ${s.sound}`}
          type="button"
        >
          <SpeakerIcon muted={s.muted} />
          <span className={label}>Audio</span>
        </button>
        <div className="relative">
          <button aria-expanded={settingsOpen} className={pill} onClick={() => setSettingsOpen(!settingsOpen)} type="button">
            <GearIcon />
            <span className={label}>Settings</span>
            <kbd className={`${label} rounded-md px-1.5 py-0.5 font-sans text-[11px] text-faint ring-1 ring-line`}>
              {isMac ? "⌘K" : "Ctrl K"}
            </kbd>
          </button>
          <SettingsMenu onClose={() => setSettingsOpen(false)} open={settingsOpen} />
        </div>
        <a
          aria-label="Typecast on GitHub"
          className={`${pillBase} ${pillSize(touch)} bg-ink text-bg transition-opacity hover:opacity-85`}
          href={REPO}
          rel="noopener noreferrer"
          target="_blank"
        >
          <GitHubIcon />
          <span className={touch ? "hidden" : "hidden lg:inline"}>GitHub</span>
        </a>
      </div>
    </header>
  );
}

/** "12,345 keystrokes and counting": every key ever pressed on this device. */
export function KeystrokeCounter() {
  const count = useSyncExternalStore(subscribeCount, getCount);
  return (
    <span className="font-semibold text-faint text-xs tabular-nums">
      <span className="text-muted">{count.toLocaleString()}</span> keystrokes and counting
    </span>
  );
}

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg aria-hidden fill="none" height="18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="18">
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      {muted ? <path d="m16 9.5 5 5m0-5-5 5" /> : <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />}
    </svg>
  );
}

function GearIcon() {
  return (
    <svg aria-hidden fill="none" height="18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="18">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg aria-hidden fill="currentColor" height="17" viewBox="0 0 24 24" width="17">
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.7 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" />
    </svg>
  );
}
