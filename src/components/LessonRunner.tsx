import { useCallback, useEffect, useMemo, useState } from "react";
import { useSettings } from "../hooks/useSettings";
import { type StrokeInfo, useTyping } from "../hooks/useTyping";
import { FINGER_NAMES, strokeFor } from "../lib/layout";
import { type Lesson, lessonChars, lessonText, PASS_ACCURACY, starsFor, weakKeyText } from "../lib/lessons";
import { playError } from "../lib/sound";
import type { RunResult } from "../lib/stats";
import { Hands } from "./Hands";
import { FitWidth } from "./FitWidth";
import { KeyboardDock } from "./KeyboardDock";
import { Keyboard } from "./Keyboard";
import { TextDisplay } from "./TextDisplay";
import { useTouchDevice } from "../hooks/useTouchDevice";

export type Drill = { type: "lesson"; lesson: Lesson; number: number } | { type: "weak"; keys: string[] };

interface Props {
  drill: Drill;
  hasNext: boolean;
  paused: boolean;
  onStroke: (s: StrokeInfo) => void;
  onComplete: (result: RunResult) => void;
  onNext: () => void;
  onExit: () => void;
}

const textFor = (d: Drill) => (d.type === "lesson" ? lessonText(d.lesson) : weakKeyText(d.keys));

export function LessonRunner({ drill, hasNext, paused, onStroke, onComplete, onNext, onExit }: Props) {
  const settings = useSettings();
  const touch = useTouchDevice();
  const [text, setText] = useState(() => textFor(drill));
  const [result, setResult] = useState<RunResult | null>(null);

  const handleStroke = useCallback(
    (s: StrokeInfo) => {
      if (!s.correct) playError(settings.muted ? 0 : settings.volume);
      onStroke(s);
    },
    [settings.muted, settings.volume, onStroke]
  );

  const handleFinish = useCallback(
    (r: RunResult) => {
      setResult(r);
      onComplete(r);
    },
    [onComplete]
  );

  const t = useTyping({ text, strict: true, paused: paused || !!result, onStroke: handleStroke, onFinish: handleFinish });
  const { press } = t;
  const onTap = useCallback(
    (key: string) => {
      if (paused) return;
      if (key === "Escape") onExit();
      else press(key);
    },
    [paused, onExit, press]
  );

  const retry = useCallback(() => {
    setResult(null);
    setText(textFor(drill));
  }, [drill]);

  const lesson = drill.type === "lesson" ? drill.lesson : null;
  const stars = lesson && result ? starsFor(lesson, result.wpm, result.accuracy) : 0;
  const passed = lesson ? stars > 0 : true;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (paused) return;
      if (e.key === "Escape") onExit();
      if (!result) return;
      if (e.key === "Enter") {
        e.preventDefault();
        if (passed && hasNext) onNext();
        else retry();
      } else if (e.key === "Tab") {
        e.preventDefault();
        retry();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paused, result, passed, hasNext, onNext, onExit, retry]);

  const focus = useMemo(() => (lesson ? lessonChars(lesson) : new Set([...(drill.type === "weak" ? drill.keys : [])])), [lesson, drill]);
  const next = t.target[t.typed.length];
  const stroke = next ? strokeFor(next) : null;
  const progress = t.target.length ? t.typed.length / t.target.length : 0;

  const title = lesson ? `Lesson ${drill.type === "lesson" ? drill.number : ""}: ${lesson.title}` : "Weak-key practice";
  const newKeys = lesson?.kind === "keys" ? [...lesson.keys] : drill.type === "weak" ? drill.keys : [];

  return (
    <div className={`mx-auto flex w-full max-w-5xl flex-col ${touch ? "gap-2" : "gap-6"}`}>
      <div className={`flex flex-wrap items-start justify-between ${touch ? "gap-2" : "gap-4"}`}>
        {touch ? (
          // Phones: back arrow and title on one line, to keep the text above the docked keyboard.
          <div className="min-w-0">
            <button aria-label="Back to the course" className="flex items-baseline gap-2 text-left" onClick={onExit} type="button">
              <span className="font-semibold text-muted">←</span>
              <h2 className="font-extrabold text-base tracking-tight">{title}</h2>
            </button>
            {lesson && <p className="mt-0.5 max-w-xl text-muted text-xs short:hidden">{lesson.tip}</p>}
          </div>
        ) : (
          <div>
            <button className="mb-1 font-semibold text-muted text-sm hover:text-ink" onClick={onExit} type="button">
              ← Course {lesson && <span className="text-faint">· {lesson.stage}</span>}
            </button>
            <h2 className="font-extrabold text-2xl tracking-tight">{title}</h2>
            {lesson && <p className="mt-1 max-w-xl text-muted text-sm">{lesson.tip}</p>}
          </div>
        )}
        {newKeys.length > 0 && (
          <div className={`flex gap-2 ${touch ? "short:hidden" : ""}`}>
            {newKeys.map((c) => {
              const s = strokeFor(c);
              return (
                <div className={`rounded-2xl bg-surface text-center ring-1 ring-line ${touch ? "px-2.5 py-1" : "px-3 py-2"}`} key={c}>
                  <div className={`font-bold font-mono ${touch ? "text-base" : "text-xl"}`}>{c.toUpperCase()}</div>
                  <div className="text-[11px] text-muted">{s ? FINGER_NAMES[s.key.finger] : ""}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {result ? (
        <LessonResult lesson={lesson} result={result} stars={stars} hasNext={hasNext} onNext={onNext} onRetry={retry} onExit={onExit} />
      ) : (
        <>
          <div className={touch ? "" : "rounded-3xl bg-surface px-5 py-5 shadow-sm ring-1 ring-line sm:px-7 sm:py-6"}>
            <div className={`overflow-hidden rounded-full bg-sunken ${touch ? "mb-1.5 h-1" : "mb-4 h-1.5"}`}>
              <div className="h-full rounded-full bg-accent transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
            </div>
            <div className="relative">
              <TextDisplay errorAt={t.errorAt} lines={2} size={touch ? "sm" : "lg"} target={t.target} typed={t.typed} typing={t.started} />
            </div>
            <div className={`flex justify-between font-semibold text-faint text-xs ${touch ? "mt-1" : "mt-3"}`}>
              <span>
                {t.started
                  ? `${Math.round(t.liveWpm)} wpm`
                  : touch
                    ? "Tap the keys below. Mistakes must be fixed before you move on."
                    : "Fingers on the home row, then start typing. Mistakes must be fixed before you move on."}
              </span>
              {!touch && <span>Esc to leave</span>}
            </div>
          </div>
          {touch ? (
            <>
              {/* Phones: hands only where there's height for them; the keyboard docks at the bottom. */}
              <div className="short:hidden">
                <FitWidth>
                  <Hands active={stroke?.key.finger ?? null} shiftFinger={stroke?.shiftKey?.finger ?? null} />
                </FitWidth>
              </div>
              <KeyboardDock>
                <Keyboard compact fingerColors focusChars={focus} nextChar={next} onKey={onTap} />
              </KeyboardDock>
            </>
          ) : (
            <div className="flex flex-col items-center gap-6">
              <FitWidth>
                <Keyboard fingerColors focusChars={focus} nextChar={next} />
              </FitWidth>
              <FitWidth>
                <Hands active={stroke?.key.finger ?? null} shiftFinger={stroke?.shiftKey?.finger ?? null} />
              </FitWidth>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function LessonResult({
  lesson,
  result,
  stars,
  hasNext,
  onNext,
  onRetry,
  onExit,
}: {
  lesson: Lesson | null;
  result: RunResult;
  stars: number;
  hasNext: boolean;
  onNext: () => void;
  onRetry: () => void;
  onExit: () => void;
}) {
  const passed = !lesson || stars > 0;
  const accOk = result.accuracy >= PASS_ACCURACY;
  const speedOk = !lesson || result.wpm >= lesson.targetWpm;
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-6 rounded-3xl bg-surface px-8 py-10 text-center shadow-sm ring-1 ring-line">
      {lesson && (
        <div className="flex gap-2 text-4xl" aria-label={`${stars} of 3 stars`}>
          {[1, 2, 3].map((n) => (
            <span className={n <= stars ? "text-accent" : "text-line"} key={n}>★</span>
          ))}
        </div>
      )}
      <div>
        <h3 className="font-extrabold text-3xl tracking-tight">{passed ? (lesson ? "Lesson passed" : "Nice work") : "Almost there"}</h3>
        <p className="mt-1 text-muted">
          {passed
            ? hasNext && lesson
              ? "The next lesson is unlocked."
              : "Keep practicing to build speed."
            : !accOk
              ? "Slow down a little and aim for accuracy first. Speed follows."
              : "Accurate! Now try a bit faster to reach the target."}
        </p>
      </div>
      <div className="grid w-full grid-cols-2 gap-3">
        <Goal label="Accuracy" ok={accOk} value={`${Math.round(result.accuracy)}%`} target={`${PASS_ACCURACY}% needed`} />
        <Goal label="Speed" ok={speedOk} value={`${Math.round(result.wpm)} wpm`} target={lesson ? `${lesson.targetWpm} wpm needed` : ""} />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {passed && hasNext && lesson ? (
          <button className="rounded-full bg-accent px-5 py-2.5 font-bold text-accent-ink text-sm" onClick={onNext} type="button">
            Next lesson ↵
          </button>
        ) : (
          <button className="rounded-full bg-accent px-5 py-2.5 font-bold text-accent-ink text-sm" onClick={onRetry} type="button">
            Try again ↵
          </button>
        )}
        {passed && hasNext && lesson && (
          <button className="rounded-full bg-sunken px-5 py-2.5 font-bold text-sm" onClick={onRetry} type="button">
            Practice again
          </button>
        )}
        <button className="rounded-full px-5 py-2.5 font-bold text-muted text-sm hover:text-ink" onClick={onExit} type="button">
          Back to course
        </button>
      </div>
    </div>
  );
}

function Goal({ label, value, target, ok }: { label: string; value: string; target: string; ok: boolean }) {
  return (
    <div className={`rounded-2xl px-4 py-3 ring-1 ${ok ? "bg-good/10 ring-good/30" : "bg-bad/10 ring-bad/30"}`}>
      <div className="font-semibold text-[11px] text-muted uppercase tracking-wider">{label}</div>
      <div className={`font-extrabold text-2xl tabular-nums ${ok ? "text-good" : "text-bad"}`}>{value}</div>
      {target && <div className="text-faint text-xs">{target}</div>}
    </div>
  );
}
