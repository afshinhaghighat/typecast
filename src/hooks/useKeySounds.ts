import { useEffect } from "react";
import { bumpCount } from "../lib/counter";
import { playKey, preloadSounds } from "../lib/sound";
import { useSettings } from "./useSettings";

/** Every physical key makes a sound on press and on release, like a real board. */
export function useKeySounds() {
  const { sound, muted, volume: rawVolume } = useSettings();
  const volume = muted ? 0 : rawVolume;

  useEffect(() => preloadSounds(sound), [sound]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return;
      // The touch input counts its own keys: Android keyboards don't send real keydowns.
      if ((e.target as HTMLElement | null)?.dataset?.touchInput !== undefined) return;
      bumpCount();
      if ((e.target as HTMLElement | null)?.closest("input, textarea, select")) return;
      playKey(sound, volume, e.code, "down");
    };
    const up = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("input, textarea, select")) return;
      playKey(sound, volume, e.code, "up");
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [sound, volume]);
}
