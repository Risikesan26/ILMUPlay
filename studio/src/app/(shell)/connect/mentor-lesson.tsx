"use client";

/**
 * mentor-lesson.tsx — playful RPG-style pre-mission quest briefing for ages 9–15.
 *
 * Features a side-by-side animated character stage (floating sparkles, spring
 * avatar reactions, glowing platform) paired with a game-style speech bubble
 * and typewriter text reveal. Voice narration is opt-in (muted by default) so
 * the Mentor feels lively without jarring auto-played browser TTS.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Loader2,
  Rocket,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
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
const TYPEWRITER_MS = 22;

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
  { text: "Hey! I'm ILMU Mentor — let's check what's broken and fix this mission.", emotion: "happy", animation: "greeting" },
  { text: "Spot the line that doesn't match the game's goal, update it, and hit Run Code. Ask me anytime if you need a clue!", emotion: "encouraging", animation: "pointing" },
];

function fallbackLesson(bug: BugBrief): Lesson {
  const expected = bug.expected ? ` Goal: ${bug.expected}` : "";
  const beats = [
    { ...FALLBACK_BEATS[0], text: `Mission Briefing: "${bug.title}" (${bug.concept}).${expected}` },
    FALLBACK_BEATS[1],
  ];
  return { topic: bug.concept, dialogues: beats.map((beat, i) => ({ id: i + 1, ...beat })) };
}

function completionLine(topic: string): string {
  return `You've got ${topic} locked in — time to squash that bug!`;
}

export function MentorLesson({ bug, ageGroup = "9-11", onStartDebugging }: MentorLessonProps) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [index, setIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [typedChars, setTypedChars] = useState(0);

  const voice = useMemo(() => new MentorVoice(), []);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopped = useRef(false);

  const clearAdvanceTimer = () => {
    if (advanceTimer.current) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
  };

  // Load lesson (proxy → mentor backend; crisp bundled fallback on failure)
  useEffect(() => {
    stopped.current = false;
    voice.prime();
    voice.setMuted(false);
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
        if (!Array.isArray(data.dialogues) || data.dialogues.length < 1) throw new Error("bad lesson");
        if (cancelled) return;
        setLesson({
          topic: (data.topic ?? "").trim().slice(0, 120) || bug.concept,
          generatedBy: data.generatedBy,
          dialogues: data.dialogues
            .filter((d) => typeof d.text === "string" && d.text.trim())
            .slice(0, 2)
            .map((d, i) => ({ id: i + 1, text: d.text.trim().slice(0, 260), emotion: d.emotion, animation: d.animation })),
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

  const activeFullText =
    phase === "lesson" && current
      ? current.text
      : phase === "done"
        ? completionLine(lesson?.topic ?? bug.concept)
        : "";

  const isTyping = activeFullText.length > 0 && typedChars < activeFullText.length;

  // Typewriter animation for game-dialogue feel
  useEffect(() => {
    setTypedChars(0);
    if (!activeFullText) return;
    const id = setInterval(() => {
      setTypedChars((prev) => {
        if (prev >= activeFullText.length) {
          clearInterval(id);
          return prev;
        }
        return prev + 2;
      });
    }, TYPEWRITER_MS);
    return () => clearInterval(id);
  }, [activeFullText, index, phase]);

  const narrate = useCallback((i: number) => {
    const line = dialogues[i];
    if (!line || stopped.current) return;
    const m = emotionFor(line.emotion, line.animation);
    voice.speak(line.text, m.voice, {
      onStart: () => setSpeaking(true),
      onEnd: (completed) => {
        setSpeaking(false);
        if (!completed || stopped.current) return;
        if (i < dialogues.length - 1) {
          clearAdvanceTimer();
          advanceTimer.current = setTimeout(() => {
            if (stopped.current) return;
            setIndex(i + 1);
          }, NATURAL_PAUSE_MS);
        }
      },
    });
  }, [dialogues, voice]);

  useEffect(() => {
    if (phase !== "lesson" || muted || !current) return;
    narrate(index);
    return clearAdvanceTimer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, phase, muted]);

  useEffect(() => {
    if (phase !== "done" || muted) return;
    voice.speak(completionLine(lesson?.topic ?? bug.concept), "celebrate", {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
    return clearAdvanceTimer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, muted]);

  useEffect(() => {
    return () => {
      stopped.current = true;
      clearAdvanceTimer();
      voice.destroy();
    };
  }, [voice]);

  // -- controls -------------------------------------------------------------

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    voice.setMuted(next);
    if (next) {
      clearAdvanceTimer();
      voice.stop();
      setSpeaking(false);
    }
  };

  const replay = () => {
    clearAdvanceTimer();
    setTypedChars(0);
    if (!muted && phase === "lesson") narrate(index);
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
    // First click while typing reveals the full line instantly
    if (isTyping) {
      setTypedChars(activeFullText.length);
      return;
    }
    clearAdvanceTimer();
    voice.stop();
    setSpeaking(false);
    if (isLast) {
      if (phase !== "done") setPhase("done");
      return;
    }
    setIndex(index + 1);
  };

  // Avatar animates its mouth while typing OR speaking aloud
  const avatarAnimating = speaking || isTyping;

  return (
    <motion.section
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="grid w-full overflow-hidden rounded-[2rem] border-2 border-navy/10 bg-white shadow-[0_20px_50px_rgba(27,36,64,0.12)] sm:grid-cols-[260px_1fr]"
      aria-label="ILMU Mentor lesson"
      data-testid="mentor-lesson"
    >
      {/* Left: Playful Arcade Character Stage */}
      <div className="relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#1B1F47] via-[#282E6B] to-[#171A3D] px-5 py-6 text-white">
        {/* Floating ambient sparkles */}
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -8, 0], opacity: [0.55, 1, 0.55] }}
          transition={{ repeat: Infinity, duration: 2.6, ease: "easeInOut" }}
          className="pointer-events-none absolute left-5 top-5 text-[#FFC93C]"
        >
          <Sparkles size={18} />
        </motion.div>
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, 7, 0], opacity: [0.4, 0.9, 0.4] }}
          transition={{ repeat: Infinity, duration: 3.1, delay: 0.6, ease: "easeInOut" }}
          className="pointer-events-none absolute right-6 top-10 text-[#6EE7B7]"
        >
          <Sparkles size={14} />
        </motion.div>

        {/* Glowing stage floor */}
        <motion.div
          aria-hidden="true"
          animate={avatarAnimating ? { scale: [1, 1.12, 1], opacity: [0.45, 0.75, 0.45] } : { scale: 1, opacity: 0.35 }}
          transition={{ repeat: avatarAnimating ? Infinity : 0, duration: 1.2 }}
          className="pointer-events-none absolute bottom-10 h-10 w-36 rounded-full bg-[#7C5CFF] blur-xl"
        />

        {/* Animated character pop */}
        <motion.div
          key={`${phase}-${index}`}
          initial={{ scale: 0.92, y: 6 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 280, damping: 18 }}
          className="relative z-10"
        >
          <MentorAvatar
            emotion={phase === "done" ? "celebrate" : mood.face}
            gesture={phase === "done" ? "cheer" : mood.gesture}
            speaking={avatarAnimating}
            size={185}
          />
        </motion.div>

        <div className="relative z-10 mt-1 flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 backdrop-blur">
          <span className={`h-2 w-2 rounded-full ${avatarAnimating ? "animate-pulse bg-[#6EE7B7]" : "bg-[#FFC93C]"}`} />
          <span className="font-display text-xs font-extrabold tracking-wide text-white">
            {speaking ? "Speaking…" : "ILMU Mentor"}
          </span>
          {speaking && (
            <span className="flex items-end gap-0.5" aria-hidden="true">
              <span className="h-2.5 w-0.5 animate-pulse rounded-full bg-[#6EE7B7]" />
              <span className="h-3.5 w-0.5 animate-pulse rounded-full bg-[#FFC93C] [animation-delay:120ms]" />
              <span className="h-2 w-0.5 animate-pulse rounded-full bg-[#6EE7B7] [animation-delay:240ms]" />
            </span>
          )}
        </div>
      </div>

      {/* Right: Game-Style Speech Bubble & Controls */}
      <div className="flex flex-col justify-between gap-4 p-5 sm:p-6">
        {/* Top mission badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-lavender-light px-3.5 py-1 text-xs font-extrabold text-primary"
            data-testid="mentor-lesson-mission"
          >
            <Sparkles size={13} aria-hidden="true" />
            Mission {bug.mission.slice(1)} · {bug.title}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMute}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                muted
                  ? "bg-navy/5 text-navy/60 hover:bg-navy/10"
                  : "bg-primary/15 text-primary"
              }`}
              aria-label={muted ? "Turn Mentor voice on" : "Mute Mentor voice"}
              title={muted ? "Turn voice on" : "Mute voice"}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" aria-hidden /> : <Volume2 className="h-3.5 w-3.5" aria-hidden />}
              {muted ? "Voice Off" : "Voice On"}
            </button>
            {phase === "lesson" && (
              <button
                type="button"
                onClick={replay}
                className="rounded-full bg-navy/5 p-1.5 text-navy/60 transition-colors hover:bg-navy/10 hover:text-navy"
                aria-label="Replay dialogue"
                title="Replay"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              </button>
            )}
          </div>
        </div>

        {/* Speech bubble box */}
        <div
          onClick={() => {
            if (isTyping) setTypedChars(activeFullText.length);
          }}
          className="relative flex min-h-[9rem] cursor-pointer flex-col justify-between rounded-3xl border-2 border-primary/15 bg-gradient-to-br from-[#F7F5FF] to-white p-5 shadow-sm"
        >
          {/* Left-pointing comic tail on sm+ */}
          <span
            aria-hidden="true"
            className="absolute -left-2.5 top-8 hidden h-4 w-4 rotate-45 border-b-2 border-l-2 border-primary/15 bg-[#F7F5FF] sm:block"
          />

          {phase === "loading" && (
            <div className="flex items-center gap-2.5 text-sm font-semibold text-navy/60" role="status">
              <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden />
              Powering up your quest briefing…
            </div>
          )}

          <AnimatePresence mode="wait">
            {phase === "lesson" && current && (
              <motion.div
                key={`line-${index}-${current.id}`}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.2 }}
                className="space-y-3"
              >
                <p
                  className="font-display text-base font-bold leading-relaxed text-navy sm:text-lg"
                  aria-live="polite"
                  data-testid="mentor-lesson-line"
                >
                  {activeFullText.slice(0, typedChars)}
                  {isTyping && (
                    <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-primary align-middle" />
                  )}
                </p>
              </motion.div>
            )}

            {phase === "done" && (
              <motion.div
                key="done-bubble"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-2.5"
              >
                <p className="font-display text-base font-bold leading-relaxed text-navy sm:text-lg" aria-live="polite">
                  {activeFullText.slice(0, typedChars)}
                </p>
                <p
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-success-light px-3.5 py-1.5 text-xs font-extrabold text-success"
                  data-testid="mentor-lesson-complete"
                >
                  Mission unlocked — find and fix the bug in your code!
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Progress dots + topic */}
          {phase !== "loading" && (
            <div className="mt-4 flex items-center justify-between pt-2 text-xs font-bold text-navy/50">
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-primary/80 shadow-xs" data-testid="mentor-lesson-topic">
                {lesson?.topic}
              </span>
              <div className="flex items-center gap-1.5" data-testid="mentor-lesson-progress">
                {dialogues.map((d, i) => (
                  <span
                    key={d.id}
                    className={`h-2 rounded-full transition-all ${
                      phase === "done" || i === index
                        ? "w-5 bg-primary"
                        : i < index
                          ? "w-2 bg-primary/40"
                          : "w-2 bg-navy/15"
                    }`}
                  />
                ))}
                <span className="ml-1 tabular-nums text-[11px]">
                  {Math.min(index + 1, dialogues.length)}/{dialogues.length}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom action bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {phase === "lesson" && (
            <>
              <button
                type="button"
                className="btn-ghost px-3.5 py-2 text-xs font-bold text-navy/60"
                onClick={skip}
                data-testid="mentor-lesson-skip"
              >
                Skip intro
              </button>
              <button
                type="button"
                className="btn-primary px-5 py-2.5 text-sm font-extrabold"
                onClick={advance}
              >
                {isTyping ? "Show full text" : isLast ? "Ready to debug" : "Next"}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </>
          )}

          {phase === "done" && (
            <button
              type="button"
              className="btn-adventure ml-auto px-6 py-3 text-sm font-extrabold"
              onClick={finish}
              data-testid="mentor-lesson-start"
            >
              <Rocket className="h-4 w-4" aria-hidden />
              Start Debugging!
            </button>
          )}
        </div>
      </div>
    </motion.section>
  );
}
