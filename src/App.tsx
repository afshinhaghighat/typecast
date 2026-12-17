import { useState } from "react";
import { Header, KeystrokeCounter } from "./components/Header";
import { LearnView } from "./components/LearnView";
import { RotatePrompt } from "./components/RotatePrompt";
import { TestView } from "./components/TestView";
import { useKeySounds } from "./hooks/useKeySounds";
import { useTouchDevice } from "./hooks/useTouchDevice";
import { useSettings } from "./hooks/useSettings";

export default function App() {
  const { learn } = useSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  useKeySounds();
  // Phones: content starts at the top, right under the header, with the keyboard docked below.
  const touch = useTouchDevice();

  return (
    <div className="flex min-h-dvh flex-col">
      <Header setSettingsOpen={setSettingsOpen} settingsOpen={settingsOpen} />
      <main className={`flex flex-1 flex-col items-center px-4 ${touch ? "justify-start py-2" : "justify-center py-6 sm:px-6 sm:py-8 short:justify-start short:py-1"}`}>
        {learn ? <LearnView paused={settingsOpen} /> : <TestView paused={settingsOpen} />}
      </main>
      <footer className="flex flex-wrap justify-center gap-x-3 gap-y-1 px-4 py-6 font-semibold text-faint text-xs sm:px-6 short:py-3">
        <KeystrokeCounter />
        <span aria-hidden>·</span>
        <span>
          Made by{" "}
          <a className="text-muted hover:text-accent" href="https://afshin.dev" rel="noopener noreferrer" target="_blank">
            Afshin Haghighatnia
          </a>
        </span>
        <span aria-hidden>·</span>
        <a className="text-muted hover:text-accent" href="https://github.com/afshinhaghighat/typecast" rel="noopener noreferrer" target="_blank">
          Source
        </a>
      </footer>
      <RotatePrompt />
    </div>
  );
}
