"use client";

/**
 * mentor-lesson.tsx — the separate pre-mission lesson stage.
 *
 * When a bug brief first opens (the student "enters the debugging mission"),
 * this stage shows the animated ILMU Mentor teaching the mission's concept
 * through the auto-advancing voice-narrated lesson, before the student moves
 * into the code workbench. Controls: pause/resume, replay, mute, skip
 * (always available, at any dialogue), optional manual next, and the final
 * "Start debugging" transition.
 *
 * The stage is deliberately escape-hatched: "Skip intro" (and completing the
 * lesson) records the bug id in sessionStorage, so a page refresh returns
 * straight to the workbench — the lesson is never a mandatory re-run.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Loader2, Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from "lucide-react";
import { MentorAvatar, type MentorEmotion, type MentorGesture } from "@/components/mentor-avatar";
import { MentorVoice, type Emotion as VoiceEmotion } from "@/lib/mentor-voice";
import type { BugBrief } from "./session";

export interface MentorLessonProps {
  bug: BugBrief;
  ageGroup?: "9-11" | "12-15";
  onStartDebugging: () => void;
}

interface LessonDialogue {
  id: number;
  text: string;
  emotion?: string;
  animation?: string;
}

interface Lesson {
  topic: string;
  dialogues: LessonDialogue[];
  generatedBy?: string;
}

type Phase = "loading" | "lesson" | "done";

const NATURAL_PAUSE_MS = 700;

// Go's bug brief carries the human concept label ("Variables and assignment");
// the backend contract wants the canonical lowercase concept per mission key.
const CANONICAL_CONCEPTS = ["operators", "variables", "conditions", "loops", "functions"] as const;

function canonicalConcept(bug: BugBrief): string {
  const index = Number(bug.mission[1]) - 1;
  const canonical = CANONICAL_CONCEPTS[index] ?? "variables";
  return typeof bug.concept === "string" && CANONICAL_CONCEPTS.includes(bug.concept as never)
    ? bug.concept
    : canonical;
}

const EMOTION_MAP: Record<string, { face: MentorEmotion; voice: VoiceEmotion; gesture: MentorGesture }> = {
  happy: { face: "happy", voice: "happy", gesture: "greeting" },
  explaining: { face: "explaining", voice: "explaining", gesture: "presenting" },
  thinking: { face: "thinking", voice: "thinking", gesture: "think" },
  encouraging: { face: "encouraging", voice: "encouraging", gesture: "pointing" },
  curious: { face: "curious", voice: "curious", gesture: "idle" },
  proud: { face: "proud", voice: "proud", gesture: "cheer" },
  celebrate: { face: "celebrate", voice: "celebrate", gesture: "cheer" },
  reassure: { face: "reassure", voice: "reassure", gesture: "nod" },
};
const DEFAULT_EMOTION = EMOTION_MAP.explaining;

const GESTURE_FROM_ANIMATION: Record<string, MentorGesture> = {
  greeting: "greeting",
  talking: "presenting",
  pointing: "pointing",
  cheer: "cheer",
};

function emotionFor(raw: string | undefined, animation?: string) {
  const mapped = raw ? EMOTION_MAP[raw] : undefined;
  if (mapped) return mapped;
  const gesture = animation ? GESTURE_FROM_ANIMATION[animation] : undefined;
  return { ...DEFAULT_EMOTION, gesture: gesture ?? DEFAULT_EMOTION.gesture };
}

const FALLBACK_BEATS: { text: string; emotion: string; animation: string }[] = [
  { text: "Hey there! I'm ILMU Mentor. Before you start fixing this mission, let me walk you through the idea behind it — just listen, no clicking needed!", emotion: "happy", animation: "greeting" },
  { text: "Every game is a program: it stores values, checks conditions, repeats steps and calls functions. Today's bug hides in one of those moving parts.", emotion: "explaining", animation: "talking" },
  { text: "Watch how the game should behave, then compare it with what actually happens. The gap between the two is exactly where the bug lives.", emotion: "curious", animation: "talking" },
  { text: "Your challenge: read the code carefully, find the line that doesn't do what the game needs, and fix it. I won't spoil the answer — that's your detective work!", emotion: "encouraging", animation: "pointing" },
  { text: "And whenever you get stuck, ask me a question in the mission workbench. Ready? Let's find and fix that bug!", emotion: "celebrate", animation: "cheer" },
];

function fallbackLesson(bug: BugBrief): Lesson {
  const observed = bug.observed ? ` Right now: ${bug.observed}.` : "";
  const expected = bug.expected ? ` It should: ${bug.expected}.` : "";
  const beats = [
    FALLBACK_BEATS[0],
    { ...FALLBACK_BEATS[1], text: `${FALLBACK_BEATS[1].text} This mission is about ${bug.concept}.${observed}${expected}` },
    ...FALLBACK_BEATS.slice(2),
  ];
  return { topic: bug.concept, dialogues: beats.map((beat, i) => ({ id: i + 1, ...beat })) };
}

function completionLine(topic: string): string {
  return `You're ready! You've got a handle on ${topic} — now let's find and fix the bug.`;
}

export function MentorLesson({ bug, ageGroup = "9-11", onStartDebugging }: MentorLessonProps) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const voice = useMemo(() => new MentorVoice(), []);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopped = useRef(false);

  const clearAdvanceTimer = () => {
    if (advanceTimer.current) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
  };

  // load the lesson (proxy → mentor backend; bundled fallback on failure)
  useEffect(() => {
    stopped.current = false;
    voice.prime();
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/go-mentor/lessonIntro", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentId: "studio-student",
            gameId: "wau-adventure",
            missionId: `mission-0${bug.mission[1]}`,
            missionTitle: bug.title,
            programmingConcept: canonicalConcept(bug),
            objective: bug.objective,
            learningObjective: bug.objective,
            expected: bug.expected,
            observed: bug.observed,
            bugDescription: bug.observed,
            ageGroup,
            language: "en",
          }),
        });
        if (!response.ok) throw new Error("mentor unavailable");
        const data = (await response.json()) as Lesson;
        if (!Array.isArray(data.dialogues) || data.dialogues.length < 3) throw new Error("bad lesson");
        if (cancelled) return;
        setLesson({
          topic: (data.topic ?? "").trim().slice(0, 120) || bug.concept,
          generatedBy: data.generatedBy,
          dialogues: data.dialogues
            .filter((d) => typeof d.text === "string" && d.text.trim())
            .slice(0, 6)
            .map((d, i) => ({ id: i + 1, text: d.text.trim().slice(0, 600), emotion: d.emotion, animation: d.animation })),
        });
        setPhase("lesson");
      } catch {
        if (cancelled) return;
        setLesson(fallbackLesson(bug));
        setPhase("lesson");
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bug.id]);

  const dialogues = useMemo(() => lesson?.dialogues ?? [], [lesson]);
  const current = dialogues[index];
  const isLast = index >= dialogues.length - 1;
  const mood = emotionFor(current?.emotion, current?.animation);

  // narrate current line; auto-advance after a natural pause
  const narrate = useCallback((i: number) => {
    const line = dialogues[i];
    if (!line || stopped.current) return;
    const m = emotionFor(line.emotion, line.animation);
    voice.speak(line.text, m.voice, {
      onStart: () => setSpeaking(true),
      onEnd: (completed) => {
        setSpeaking(false);
        if (!completed || stopped.current || paused) return;
        if (i < dialogues.length - 1) {
          clearAdvanceTimer();
          advanceTimer.current = setTimeout(() => {
            if (stopped.current || paused) return;
            setIndex(i + 1);
          }, NATURAL_PAUSE_MS);
        }
      },
    });
  }, [dialogues, voice, paused]);

  useEffect(() => {
    if (phase !== "lesson" || paused || muted || !current) return;
    narrate(index);
    return clearAdvanceTimer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, phase, paused, muted]);

  // completion line
  useEffect(() => {
    if (phase !== "done") return;
    voice.speak(completionLine(lesson?.topic ?? bug.concept), "celebrate", {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
    return clearAdvanceTimer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // teardown
  useEffect(() => {
    return () => {
      stopped.current = true;
      clearAdvanceTimer();
      voice.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice]);

  // -- controls -------------------------------------------------------------

  const togglePause = () => {
    if (paused) {
      setPaused(false);
      setSpeaking(false);
    } else {
      clearAdvanceTimer();
      voice.stop();
      setSpeaking(false);
      setPaused(true);
    }
  };

  const replay = () => {
    clearAdvanceTimer();
    narrate(index);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    voice.setMuted(next);
    if (next) {
      clearAdvanceTimer();
      setSpeaking(false);
    }
  };

  const finish = useCallback(() => {
    stopped.current = true;
    clearAdvanceTimer();
    voice.stop();
    setSpeaking(false);
    onStartDebugging();
  }, [voice, onStartDebugging]);

  const skip = () => {
    stopped.current = true;
    clearAdvanceTimer();
    voice.stop();
    setSpeaking(false);
    setPhase("done");
    setIndex(Math.max(0, dialogues.length - 1));
  };

  const advance = () => {
    clearAdvanceTimer();
    if (isLast) {
      if (phase !== "done") skip();
      return;
    }
    setIndex(index + 1);
  };

  // -- render -----------------------------------------------------------------

  return (
    <section
      className="card mentor-companion mx-auto flex w-full max-w-3xl flex-col overflow-hidden"
      aria-label="ILMU Mentor lesson"
      data-testid="mentor-lesson"
    >
      {/* header */}
      <div className="flex items-center gap-2 border-b border-navy/5 px-4 py-3">
        <MentorAvatar size={36} emotion="neutral" gesture="idle" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-bold text-navy">ILMU Mentor</p>
          <p className="text-[11px] leading-tight text-navy/55">
            {phase === "loading"
              ? "Preparing your lesson…"
              : lesson?.generatedBy === "retrieval_fallback"
                ? "Knowledge base lesson"
                : "Your coding tutor"}
          </p>
        </div>
        <p className="rounded-full bg-lavender-light px-3 py-1 text-xs font-bold text-primary" data-testid="mentor-lesson-mission">
          Mission {bug.mission.slice(1)} · {bug.title}
        </p>
      </div>

      {/* character stage */}
      <div className="relative flex justify-center bg-gradient-to-b from-lavender-light/70 to-white px-3 pt-3">
        <MentorAvatar
          emotion={phase === "done" ? "celebrate" : mood.face}
          gesture={phase === "done" ? "cheer" : mood.gesture}
          speaking={speaking}
          size={200}
        />
        <div
          className={`mentor-wave absolute bottom-2 right-3 flex items-end gap-[3.5px] ${speaking ? "active" : ""}`}
          role="status"
          aria-label={speaking ? "Mentor is speaking" : "Mentor is quiet"}
        >
          <span /><span /><span /><span /><span /><span /><span />
        </div>
      </div>

      {/* dialogue */}
      <div className="flex min-h-[8.5rem] flex-1 flex-col justify-between gap-3 px-5 py-4">
        {phase === "loading" && (
          <div className="flex items-center gap-2 text-sm text-navy/60" role="status">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Preparing today&apos;s lesson…
          </div>
        )}

        {phase === "lesson" && current && (
          <>
            <p
              key={`line-${index}-${current.id}`}
              className="mentor-subtitle text-base leading-relaxed text-navy"
              aria-live="polite"
              data-testid="mentor-lesson-line"
            >
              {current.text}
            </p>
            <div className="flex items-center justify-between text-[11px] text-navy/50">
              <span data-testid="mentor-lesson-topic">{lesson?.topic}</span>
              <span className="tabular-nums" data-testid="mentor-lesson-progress">
                {index + 1} / {dialogues.length}
              </span>
            </div>
          </>
        )}

        {phase === "done" && (
          <>
            <p className="mentor-subtitle text-base font-semibold leading-relaxed text-navy" aria-live="polite">
              {completionLine(lesson?.topic ?? bug.concept)}
            </p>
            <p className="rounded-2xl bg-success-light px-3 py-2 text-xs font-semibold text-success" data-testid="mentor-lesson-complete">
              The mission is ready — find and fix the bug in your code.
            </p>
          </>
        )}
      </div>

      {/* controls */}
      <div className="flex flex-wrap items-center gap-2 border-t border-navy/5 px-4 py-3">
        {phase === "lesson" && (
          <>
            <button type="button" className="btn-ghost px-3 py-2" onClick={togglePause} aria-label={paused ? "Resume narration" : "Pause narration"} title={paused ? "Resume" : "Pause"}>
              {paused ? <Play className="h-4 w-4" aria-hidden /> : <Pause className="h-4 w-4" aria-hidden />}
            </button>
            <button type="button" className="btn-ghost px-3 py-2" onClick={replay} aria-label="Replay current dialogue" title="Replay">
              <RotateCcw className="h-4 w-4" aria-hidden />
            </button>
            <button type="button" className="btn-ghost px-3 py-2" onClick={toggleMute} aria-label={muted ? "Unmute voice" : "Mute voice"} title={muted ? "Unmute" : "Mute"}>
              {muted ? <VolumeX className="h-4 w-4" aria-hidden /> : <Volume2 className="h-4 w-4" aria-hidden />}
            </button>
            <button type="button" className="btn-ghost px-3 py-2" onClick={advance} aria-label="Next dialogue" title="Next (manual)">
              <SkipForward className="h-4 w-4" aria-hidden />
            </button>
            <button type="button" className="btn-ghost ml-auto px-3 py-2 text-xs" onClick={skip} data-testid="mentor-lesson-skip">
              Skip intro
            </button>
          </>
        )}
        {phase === "done" && (
          <button
            type="button"
            className="btn-primary mx-auto px-5 py-2.5"
            onClick={finish}
            data-testid="mentor-lesson-start"
          >
            <ChevronDown className="h-4 w-4" aria-hidden />
            Start debugging
          </button>
        )}
      </div>
    </section>
  );
}
