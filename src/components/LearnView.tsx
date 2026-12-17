import { useCallback, useState } from "react";
import { usePersistent } from "../hooks/usePersistent";
import type { StrokeInfo } from "../hooks/useTyping";
import { LESSONS, STAGES, starsFor } from "../lib/lessons";
import type { RunResult } from "../lib/stats";
import { FitWidth } from "./FitWidth";
import { Keyboard } from "./Keyboard";
import { type Drill, LessonRunner } from "./LessonRunner";

interface LessonProgress {
  stars: number;
  wpm: number;
  accuracy: number;
}

type KeyStats = Record<string, { hits: number; misses: number }>;

function weakestKeys(stats: KeyStats, count = 5): string[] {
  return Object.entries(stats)
    .filter(([k, s]) => /^[a-z;,./]$/.test(k) && s.hits + s.misses >= 8)
    .map(([k, s]) => ({ k, rate: s.misses / (s.hits + s.misses) }))
    .filter((x) => x.rate > 0.04)
    .sort((a, b) => b.rate - a.rate)
    .slice(0, count)
    .map((x) => x.k);
}

export function LearnView({ paused }: { paused: boolean }) {
  const [progress, setProgress] = usePersistent<Record<string, LessonProgress>>("course", {});
  const [keyStats, setKeyStats] = usePersistent<KeyStats>("key-stats", {});
  const [introSeen, setIntroSeen] = usePersistent("learn-intro-seen", false);
  const [drill, setDrill] = useState<Drill | null>(null);

  const unlocked = (i: number) => i === 0 || (progress[LESSONS[i - 1].id]?.stars ?? 0) > 0;
  const passedCount = LESSONS.filter((l) => (progress[l.id]?.stars ?? 0) > 0).length;
  const nextIndex = LESSONS.findIndex((l, i) => unlocked(i) && !(progress[l.id]?.stars ?? 0));
  const weak = weakestKeys(keyStats);

  const onStroke = useCallback(
    (s: StrokeInfo) => {
      const key = s.expected.toLowerCase();
      if (!key.trim()) return;
      setKeyStats((st) => {
        const cur = st[key] ?? { hits: 0, misses: 0 };
        return { ...st, [key]: s.correct ? { ...cur, hits: cur.hits + 1 } : { ...cur, misses: cur.misses + 1 } };
      });
    },
    [setKeyStats]
  );

  const onComplete = useCallback(
    (r: RunResult) => {
      if (drill?.type !== "lesson") return;
      const { lesson } = drill;
      const stars = starsFor(lesson, r.wpm, r.accuracy);
      setProgress((p) => {
        const prev = p[lesson.id];
        return {
          ...p,
          [lesson.id]: {
            stars: Math.max(prev?.stars ?? 0, stars),
            wpm: Math.max(prev?.wpm ?? 0, Math.round(r.wpm)),
            accuracy: Math.max(prev?.accuracy ?? 0, Math.round(r.accuracy)),
          },
        };
      });
    },
    [drill, setProgress]
  );

  const open = (i: number) => setDrill({ type: "lesson", lesson: LESSONS[i], number: i + 1 });

  if (drill) {
    const index = drill.type === "lesson" ? LESSONS.indexOf(drill.lesson) : -1;
    return (
      <LessonRunner
        key={drill.type === "lesson" ? drill.lesson.id : `weak-${drill.keys.join("")}`}
        drill={drill}
        hasNext={index >= 0 && index < LESSONS.length - 1}
        onComplete={onComplete}
        onExit={() => setDrill(null)}
        onNext={() => open(index + 1)}
        onStroke={onStroke}
        paused={paused}
      />
    );
  }

  if (!introSeen) return <Intro onStart={() => setIntroSeen(true)} />;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-extrabold text-3xl tracking-tight">10-finger course</h2>
          <p className="mt-1 text-muted">
            {passedCount} of {LESSONS.length} lessons passed. Pass a lesson with {"≥"} 94% accuracy and its target speed to unlock the next.
          </p>
        </div>
        {nextIndex >= 0 && (
          <button className="rounded-full bg-accent px-5 py-2.5 font-bold text-accent-ink text-sm" onClick={() => open(nextIndex)} type="button">
            {passedCount ? "Continue" : "Start"}: lesson {nextIndex + 1} →
          </button>
        )}
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-sunken">
        <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${(passedCount / LESSONS.length) * 100}%` }} />
      </div>

      {weak.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-surface px-5 py-4 ring-1 ring-line">
          <div className="flex items-center gap-3">
            <span className="font-bold text-sm">Your weak keys</span>
            <div className="flex gap-1.5">
              {weak.map((k) => (
                <kbd className="rounded-lg bg-bad/10 px-2 py-1 font-bold font-mono text-bad text-sm" key={k}>
                  {k.toUpperCase()}
                </kbd>
              ))}
            </div>
          </div>
          <button className="rounded-full bg-sunken px-4 py-2 font-bold text-sm hover:bg-line" onClick={() => setDrill({ type: "weak", keys: weak })} type="button">
            Practice them
          </button>
        </div>
      )}

      {STAGES.map((stage) => (
        <section key={stage}>
          <h3 className="mb-3 font-bold text-muted text-xs uppercase tracking-wider">{stage}</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {LESSONS.map((lesson, i) =>
              lesson.stage !== stage ? null : (
                <LessonCard
                  key={lesson.id}
                  locked={!unlocked(i)}
                  number={i + 1}
                  onOpen={() => open(i)}
                  progress={progress[lesson.id]}
                  title={lesson.title}
                  isNext={i === nextIndex}
                />
              )
            )}
          </div>
        </section>
      ))}

      <button className="self-start font-semibold text-faint text-xs hover:text-muted" onClick={() => setIntroSeen(false)} type="button">
        Show the posture guide again
      </button>
    </div>
  );
}

function LessonCard({
  number,
  title,
  locked,
  isNext,
  progress,
  onOpen,
}: {
  number: number;
  title: string;
  locked: boolean;
  isNext: boolean;
  progress?: LessonProgress;
  onOpen: () => void;
}) {
  const stars = progress?.stars ?? 0;
  return (
    <button
      className={`flex flex-col gap-2 rounded-2xl p-4 text-left ring-1 transition ${
        locked
          ? "cursor-not-allowed bg-sunken text-faint ring-line"
          : isNext
            ? "bg-surface ring-2 ring-accent hover:-translate-y-0.5"
            : "bg-surface ring-line hover:-translate-y-0.5 hover:ring-accent/50"
      }`}
      disabled={locked}
      onClick={onOpen}
      type="button"
    >
      <div className="flex items-center justify-between">
        <span className="font-bold text-faint text-xs">{String(number).padStart(2, "0")}</span>
        {locked ? (
          <svg aria-label="locked" className="text-faint" fill="none" height="14" role="img" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" width="14">
            <rect height="10" rx="2.5" width="16" x="4" y="11" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" strokeLinecap="round" />
          </svg>
        ) : (
          <span className="text-sm tracking-tight" aria-label={`${stars} stars`}>
            {[1, 2, 3].map((n) => (
              <span className={n <= stars ? "text-accent" : "text-line"} key={n}>★</span>
            ))}
          </span>
        )}
      </div>
      <span className="font-bold leading-tight">{title}</span>
      {progress && <span className="text-muted text-xs">best {progress.wpm} wpm · {progress.accuracy}%</span>}
    </button>
  );
}

function Intro({ onStart }: { onStart: () => void }) {
  const tips = [
    ["Sit tall", "Feet flat, shoulders relaxed, screen at eye level."],
    ["Home row", "Left fingers on A S D F, right fingers on J K L ;. Thumbs rest on the space bar."],
    ["Feel the bumps", "F and J have small ridges. Find them without looking. That's how you get back home."],
    ["Eyes on screen", "Don't look at your hands. The keyboard and hands below show you which finger to use."],
    ["Accuracy first", "Mistakes must be fixed before you move on. Speed comes on its own."],
  ];
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-8 text-center">
      <div>
        <h2 className="font-extrabold text-4xl tracking-tight">Learn to type with all 10 fingers</h2>
        <p className="mt-2 text-muted">22 short lessons, from the home row to full sentences. Each finger has its own color.</p>
      </div>
      <FitWidth>
        <Keyboard fingerColors focusChars={new Set("asdfjkl;")} />
      </FitWidth>
      <div className="grid w-full gap-3 text-left sm:grid-cols-2 lg:grid-cols-5">
        {tips.map(([title, body]) => (
          <div className="rounded-2xl bg-surface p-4 ring-1 ring-line" key={title}>
            <div className="font-bold">{title}</div>
            <div className="mt-1 text-muted text-sm">{body}</div>
          </div>
        ))}
      </div>
      <button className="rounded-full bg-accent px-6 py-3 font-bold text-accent-ink" onClick={onStart} type="button">
        I'm ready, show the lessons
      </button>
    </div>
  );
}
