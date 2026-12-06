"use client";

/**
 * mentor-lesson.tsx — Zero-scroll "Play & Learn" Stage for ages 9–15.
 *
 * Left: Animated talking ILMU Mentor (voice automatically ON).
 * Right: Short speech bubble + interactive 5-second ConceptToy minigame so
 * students FEEL how the concept works before clicking "Fix the Real Code!".
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Rocket, RotateCcw, Sparkles, Volume2, VolumeX } from "lucide-react";
import { MentorAvatar } from "@/components/mentor-avatar";
import { MentorVoice } from "@/lib/mentor-voice";
import { ConceptToy } from "./concept-toy";
import type { BugBrief } from "./session";

export interface MentorLessonProps {
  bug: BugBrief;
  ageGroup?: "9-11" | "12-15";
  onStartDebugging: () => void;
}

const TYPEWRITER_MS = 22;

const SHORT_INTROS: Record<string, string> = {
  m1: "Eh, hold on! Pressing UP is making your kite fly DOWN instead! Try the mini sky below to see why minus flies up, then let's fix it in Code Lab.",
  m2: "Alamak, you caught the gold coins, but your score didn't budge! Tap Grab Coin below to see how a variable updates, then fix it with Blocks or JavaScript.",
  m3: "Whoa, your kite just flew straight through the storm cloud! Test the crash gate below to spot the backwards condition, then let's repair it in Code Lab.",
  m4: "Hmm, the sky feels a bit empty — only one obstacle showed up! Try switching the loop from one to five times below, then beam the fix to your console.",
  m5: "Your shield is glowing nicely, but crashes are still costing lives! Test what the shield function returns below, then let's fix it in Code Lab.",
};

export function MentorLesson({ bug, onStartDebugging }: MentorLessonProps) {
  const hasPresetIntro = Boolean(SHORT_INTROS[bug.mission]);
  const line = SHORT_INTROS[bug.mission] ?? `Let's fix "${bug.title}" together! Try the interactive mini-toy below, then jump into Code Lab.`;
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
      initial={{ opacity: 0, y: 14, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35 }}
      className="grid w-full overflow-hidden rounded-[2rem] border-2 border-navy/10 bg-white shadow-[0_18px_44px_rgba(27,36,64,0.12)] sm:grid-cols-[230px_1fr]"
      aria-label="ILMU Mentor lesson"
      data-testid="mentor-lesson"
    >
      {/* Left: Animated Talking Mentor Stage */}
      <div className="relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#1B1F47] via-[#282E6B] to-[#171A3D] px-4 py-5 text-white">
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -7, 0], opacity: [0.55, 1, 0.55] }}
          transition={{ repeat: Infinity, duration: 2.5 }}
          className="pointer-events-none absolute left-4 top-4 text-[#FFC93C]"
        >
          <Sparkles size={16} />
        </motion.div>

        <MentorAvatar
          emotion={avatarAnimating ? "happy" : "encouraging"}
          gesture={avatarAnimating ? "greeting" : "pointing"}
          speaking={avatarAnimating}
          size={165}
        />

        <div className="relative z-10 mt-1 flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 backdrop-blur">
          <span className={`h-2 w-2 rounded-full ${avatarAnimating ? "animate-pulse bg-[#6EE7B7]" : "bg-[#FFC93C]"}`} />
          <span className="font-display text-xs font-extrabold text-white">
            {speaking ? "Speaking…" : "ILMU Mentor"}
          </span>
        </div>
      </div>

      {/* Right: Short Speech Bubble + Interactive 5-Second Mini-Toy */}
      <div className="flex flex-col justify-between gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-lavender-light px-3 py-1 text-xs font-extrabold text-primary"
            data-testid="mentor-lesson-mission"
          >
            <Sparkles size={13} aria-hidden="true" />
            Try It First · {bug.concept}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMute}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                muted ? "bg-navy/5 text-navy/60" : "bg-primary/15 text-primary"
              }`}
              aria-label={muted ? "Turn Mentor voice on" : "Mute Mentor voice"}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              {muted ? "Voice Off" : "Voice On"}
            </button>
            <button
              type="button"
              onClick={() => { setTypedChars(0); if (!muted) speakLine(); }}
              className="cursor-pointer rounded-full bg-navy/5 p-1.5 text-navy/60 hover:bg-navy/10"
              aria-label="Replay Mentor voice"
              title="Replay"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Concise speech line */}
        <p
          onClick={() => setTypedChars(line.length)}
          className="cursor-pointer rounded-2xl border border-primary/15 bg-[#F7F5FF] px-4 py-3 font-display text-sm font-bold leading-relaxed text-navy sm:text-base"
          data-testid="mentor-lesson-line"
        >
          {line.slice(0, typedChars)}
        </p>

        {/* Interactive Visual Mini-Toy */}
        <ConceptToy mission={bug.mission} />

        {/* Single big clear next action */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            className="btn-ghost px-3 py-2 text-xs font-bold text-navy/55"
            onClick={finish}
            data-testid="mentor-lesson-skip"
          >
            Skip to Code Lab
          </button>
          <button
            type="button"
            className="btn-adventure px-6 py-3 text-sm font-extrabold"
            onClick={finish}
            data-testid="mentor-lesson-start"
          >
            <Rocket className="h-4 w-4" aria-hidden />
            Fix It in Code Lab!
          </button>
        </div>
      </div>
    </motion.section>
  );
}
