"use client";

/**
 * mentor-lesson.tsx — Minimal, distraction-free "Try It First" stage.
 *
 * Left: Compact animated ILMU Mentor avatar.
 * Right: One crisp spoken line, one unified interactive ConceptToy, and a
 * single clear CTA to jump straight into Code Lab.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, RotateCcw, Sparkles, Volume2, VolumeX } from "lucide-react";
import { MentorAvatar } from "@/components/mentor-avatar";
import { MentorVoice } from "@/lib/mentor-voice";
import { ConceptToy } from "./concept-toy";
import type { BugBrief } from "./session";

export interface MentorLessonProps {
  bug: BugBrief;
  ageGroup?: "9-11" | "12-15";
  onStartDebugging: () => void;
}

const TYPEWRITER_MS = 20;

const SHORT_INTROS: Record<string, string> = {
  m1: "Pressing UP makes your kite dive DOWN! Test the signs below, then fix it in Code Lab.",
  m2: "You caught the coins, but your score stayed at 0! Test the block below to see why.",
  m3: "Your kite flew straight through the obstacle! Flip the condition below to see why.",
  m4: "Only one obstacle appeared in the sky! Try changing the repeat count below.",
  m5: "Your shield is glowing, yet hits still cost lives! Test what the return block sends back.",
};

export function MentorLesson({ bug, onStartDebugging }: MentorLessonProps) {
  const hasPresetIntro = Boolean(SHORT_INTROS[bug.mission]);
  const line =
    SHORT_INTROS[bug.mission] ??
    `Try the quick demo below for "${bug.title}", then fix it in Code Lab.`;
  const staticAudioUrl = hasPresetIntro ? `/audio/mentor-intro-${bug.mission}.mp3` : undefined;

  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [typedChars, setTypedChars] = useState(0);

  const voice = useMemo(() => new MentorVoice(), []);
  const stopped = useRef(false);

  const isTyping = typedChars < line.length;

  useEffect(() => {
    setTypedChars(0);
    const id = setInterval(() => {
      setTypedChars((prev) => {
        if (prev >= line.length) {
          clearInterval(id);
          return prev;
        }
        return prev + 2;
      });
    }, TYPEWRITER_MS);
    return () => clearInterval(id);
  }, [line]);

  const speakLine = useCallback(() => {
    if (stopped.current) return;
    voice.speak(
      line,
      "happy",
      {
        onStart: () => setSpeaking(true),
        onEnd: () => setSpeaking(false),
      },
      "warm",
      { staticAudioUrl },
    );
  }, [line, staticAudioUrl, voice]);

  useEffect(() => {
    stopped.current = false;
    voice.prime();
    voice.setMuted(false);
    speakLine();
    return () => {
      stopped.current = true;
      voice.destroy();
    };
  }, [voice, speakLine]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    voice.setMuted(next);
    if (next) {
      voice.stop();
      setSpeaking(false);
    } else {
      speakLine();
    }
  };

  const finish = useCallback(() => {
    stopped.current = true;
    voice.stop();
    setSpeaking(false);
    onStartDebugging();
  }, [voice, onStartDebugging]);

  const avatarAnimating = speaking || isTyping;

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="grid w-full overflow-hidden rounded-3xl border border-navy/10 bg-white shadow-[0_12px_32px_rgba(27,36,64,0.08)] sm:grid-cols-[164px_1fr]"
      aria-label="ILMU Mentor lesson"
      data-testid="mentor-lesson"
    >
      {/* Left: Compact Mentor Rail */}
      <div className="flex flex-row items-center justify-center gap-3 bg-gradient-to-br from-[#1B1F47] to-[#23295E] px-4 py-4 text-white sm:flex-col sm:gap-2">
        <MentorAvatar
          emotion={avatarAnimating ? "happy" : "encouraging"}
          gesture={avatarAnimating ? "greeting" : "pointing"}
          speaking={avatarAnimating}
          size={112}
        />

        <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              avatarAnimating ? "animate-pulse bg-[#6EE7B7]" : "bg-[#FFC93C]"
            }`}
          />
          <span className="font-display text-[11px] font-extrabold text-white/95">
            {speaking ? "Speaking…" : "ILMU Mentor"}
          </span>
        </div>
      </div>

      {/* Right: Clean Single-Column Interactive Stage */}
      <div className="flex flex-col justify-between gap-3.5 p-4 sm:p-5">
        {/* Top bar: Concept chip + minimal audio icons */}
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-lavender-light px-2.5 py-1 text-[11px] font-extrabold text-primary"
            data-testid="mentor-lesson-mission"
          >
            <Sparkles size={12} aria-hidden="true" />
            Try It · {bug.concept}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleMute}
              className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors ${
                muted
                  ? "bg-navy/5 text-navy/50 hover:bg-navy/10"
                  : "bg-primary/12 text-primary hover:bg-primary/20"
              }`}
              aria-label={muted ? "Turn Mentor voice on" : "Mute Mentor voice"}
              title={muted ? "Voice Off" : "Voice On"}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTypedChars(0);
                if (!muted) speakLine();
              }}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-navy/5 text-navy/55 transition-colors hover:bg-navy/10 hover:text-navy"
              aria-label="Replay Mentor voice"
              title="Replay"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Clean 1-line Mentor prompt (no heavy nested box) */}
        <p
          onClick={() => setTypedChars(line.length)}
          className="cursor-pointer font-display text-sm font-extrabold leading-snug text-navy sm:text-[15px]"
          data-testid="mentor-lesson-line"
        >
          {line.slice(0, typedChars)}
        </p>

        {/* Single Unified Interactive Mini-Toy */}
        <ConceptToy mission={bug.mission} />

        {/* Clean Footer Action Row */}
        <div className="flex items-center justify-between gap-3 pt-0.5">
          <button
            type="button"
            className="cursor-pointer text-xs font-bold text-navy/45 transition-colors hover:text-navy/75"
            onClick={finish}
            data-testid="mentor-lesson-skip"
          >
            Skip
          </button>
          <button
            type="button"
            className="btn-adventure px-5 py-2.5 text-xs font-extrabold sm:text-sm"
            onClick={finish}
            data-testid="mentor-lesson-start"
          >
            Fix It in Code Lab
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </motion.section>
  );
}
