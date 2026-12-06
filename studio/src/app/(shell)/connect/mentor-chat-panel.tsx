"use client";

/**
 * mentor-chat-panel.tsx — the conversational ILMU Mentor inside the mission
 * workbench's right column.
 *
 * Compact chat panel: animated avatar on top (expression/gesture driven by
 * the backend's per-reply emotion and animation), bubbles below, quick
 * question chips ("Where should I change & why?", etc.), a hint action, and
 * mute/replay. Replies carry live `highlightBlockIds` that visually spotlight
 * the exact target block(s) in the Block Coding workspace.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Lightbulb,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { MentorAvatar, type MentorEmotion, type MentorGesture } from "@/components/mentor-avatar";
import { MentorVoice, type Emotion as VoiceEmotion, type SpeakingStyle } from "@/lib/mentor-voice";
import { useLearning } from "@/lib/learning-analytics";
import type { BugBrief } from "./session";

export interface MentorChatPanelProps {
  bug: BugBrief;
  code: string;
  attempts: number;
  editorMode?: "blocks" | "text";
  ageGroup?: "9-11" | "12-15";
  /** Pairing session token — keys the mentor's session-scoped hint context. */
  sessionKey?: string;
  /** Outcome of the latest Run Code submission, for adaptive hints. */
  attemptEvent?: "failed" | "solved" | null;
  /** Incrementing trigger fired when the student clicks "Mentor: Show Where & Why" in Code Lab. */
  guideTrigger?: number;
  /** Callback to visually spotlight target block(s) in the Block Coding workspace. */
  onSpotlightBlocks?: (blockIds: string[]) => void;
}

interface ChatReply {
  message: string;
  emotion: string;
  animation: string;
  speakingStyle: string;
  responseType: string;
  generatedBy?: string;
  highlightBlockIds?: string[];
}

interface Bubble {
  id: string;
  role: "student" | "mentor";
  text: string;
  reaction?: { emotion: MentorEmotion; gesture: MentorGesture; style: SpeakingStyle };
  hintLevel?: number;
  highlightBlockIds?: string[];
}

const ANIMATION_TO_GESTURE: Record<string, MentorGesture> = {
  greeting: "greeting",
  explain: "presenting",
  point: "pointing",
  pointing: "pointing",
  cheer: "cheer",
  nod: "nod",
  wave: "greeting",
  think: "think",
  idle: "idle",
};

const EMOTION_TO_FACE: Record<string, MentorEmotion> = {
  happy: "happy",
  excited: "excited",
  curious: "curious",
  thinking: "thinking",
  confused: "confused",
  encouraging: "encouraging",
  concerned: "concerned",
  proud: "proud",
  neutral: "neutral",
  celebrating: "celebrate",
};

const EMOTION_TO_VOICE: Record<string, VoiceEmotion> = {
  happy: "happy",
  excited: "excited",
  curious: "curious",
  thinking: "thinking",
  confused: "confused",
  encouraging: "encouraging",
  concerned: "concerned",
  proud: "proud",
  neutral: "neutral",
  celebrating: "celebrate",
};

const STYLES: SpeakingStyle[] = ["enthusiastic", "warm", "calm", "playful", "neutral"];

const CANONICAL_CONCEPTS = ["operators", "variables", "conditions", "loops", "functions"] as const;

function canonicalConcept(bug: BugBrief): string {
  const index = Number(bug.mission[1]) - 1;
  const canonical = CANONICAL_CONCEPTS[index] ?? "variables";
  return typeof bug.concept === "string" && CANONICAL_CONCEPTS.includes(bug.concept as never)
    ? bug.concept
    : canonical;
}

function reactionOf(reply: { emotion?: string; animation?: string; speakingStyle?: string }): {
  emotion: MentorEmotion;
  gesture: MentorGesture;
  style: SpeakingStyle;
} {
  return {
    emotion: EMOTION_TO_FACE[reply.emotion ?? "neutral"] ?? "neutral",
    gesture: ANIMATION_TO_GESTURE[reply.animation ?? "idle"] ?? "idle",
    style: STYLES.includes(reply.speakingStyle as SpeakingStyle)
      ? (reply.speakingStyle as SpeakingStyle)
      : "neutral",
  };
}

function labelForEngine(generatedBy?: string, healthMode?: string): string {
  if (generatedBy?.startsWith("llm") || generatedBy === "llm" || healthMode === "rag_llm" || healthMode === "direct_llm") {
    return "Live AI";
  }
  if (generatedBy === "retrieval_fallback" || healthMode === "rag_retrieval") {
    return "RAG Guide";
  }
  return "Smart Guide";
}

const QUICK_QUESTIONS = [
  { text: "Where should I change & why?", featured: true },
  { text: "Why is this not working?", featured: false },
  { text: "Can you explain more?", featured: false },
];

export function MentorChatPanel({
  bug,
  code,
  attempts,
  editorMode = "blocks",
  ageGroup = "9-11",
  sessionKey,
  attemptEvent,
  guideTrigger = 0,
  onSpotlightBlocks,
}: MentorChatPanelProps) {
  const learning = useLearning();
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [question, setQuestion] = useState("");
  const [thinking, setThinking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [hintCount, setHintCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [engineLabel, setEngineLabel] = useState<string>("Smart Guide");
  const [reaction, setReaction] = useState<{
    emotion: MentorEmotion;
    gesture: MentorGesture;
    style: SpeakingStyle;
  }>({
    emotion: "happy",
    gesture: "greeting",
    style: "warm",
  });

  const voice = useMemo(() => new MentorVoice(), []);
  const historyRef = useRef<{ role: "student" | "mentor"; content: string }[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    voice.prime();
    voice.setMuted(false);
    return () => voice.destroy();
  }, [voice]);

  // Check Mentor engine status once on mount so the header badge reflects live state
  useEffect(() => {
    let active = true;
    void fetch("/api/go-mentor/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { mode?: string } | null) => {
        if (active && data?.mode) {
          setEngineLabel(labelForEngine(undefined, data.mode));
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Reset conversation when moving to a new bug
  useEffect(() => {
    setBubbles([]);
    setHintCount(0);
    setError(null);
    historyRef.current = [];
  }, [bug.id]);

  // Keep latest messages scrolled into view
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [bubbles, thinking]);

  const speakReply = useCallback(
    (text: string, react: { emotion: MentorEmotion; style: SpeakingStyle }) => {
      voice.speak(
        text,
        EMOTION_TO_VOICE[react.emotion] ?? "neutral",
        {
          onStart: () => setSpeaking(true),
          onEnd: () => setSpeaking(false),
        },
        react.style,
      );
    },
    [voice],
  );

  const pushHistory = (role: "student" | "mentor", text: string) => {
    historyRef.current.push({ role, content: text });
    if (historyRef.current.length > 10) {
      historyRef.current.splice(0, historyRef.current.length - 10);
    }
  };

  const send = useCallback(
    async (questionText: string, via: "chat" | "quick" | "guide" = "chat") => {
      const text = questionText.trim();
      if (!text || thinking) return;
      setCollapsed(false);
      setThinking(true);
      setError(null);
      if (via === "chat") setQuestion("");
      setBubbles((prev) => [...prev, { id: `s-${Date.now()}`, role: "student", text }]);
      pushHistory("student", text);
      voice.stop();
      setSpeaking(false);
      try {
        const response = await fetch("/api/go-mentor/mentorChat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentId: "studio-student",
            gameId: "wau-adventure",
            missionId: `mission-0${bug.mission[1]}`,
            programmingConcept: canonicalConcept(bug),
            currentCode: code,
            editorMode,
            attemptCount: Math.min(999, attempts),
            hintsRequested: Math.min(9, hintCount),
            studentQuestion: text,
            missionTitle: bug.title,
            objective: bug.objective,
            expected: bug.expected,
            observed: bug.observed,
            ageGroup,
            language: "en",
            ...(sessionKey ? { sessionKey } : {}),
            conversationHistory: historyRef.current.slice(0, -1),
          }),
        });
        if (!response.ok) throw new Error("mentor unavailable");
        const reply = (await response.json()) as ChatReply;
        const react = reactionOf(reply);
        setReaction(react);
        if (reply.generatedBy) {
          setEngineLabel(labelForEngine(reply.generatedBy));
        }
        const highlights = Array.isArray(reply.highlightBlockIds) ? reply.highlightBlockIds : [];
        if (highlights.length > 0) {
          onSpotlightBlocks?.(highlights);
        }
        setBubbles((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}`,
            role: "mentor",
            text: reply.message,
            reaction: react,
            highlightBlockIds: highlights.length > 0 ? highlights : undefined,
          },
        ]);
        pushHistory("mentor", reply.message);
        speakReply(reply.message, react);
      } catch {
        setError("Mentor is unavailable right now — you can still keep coding.");
        if (via === "quick") setQuestion(questionText);
      } finally {
        setThinking(false);
      }
    },
    [ageGroup, attempts, bug, code, editorMode, hintCount, onSpotlightBlocks, sessionKey, speakReply, thinking, voice],
  );

  // Triggered when the student clicks "Mentor: Show Where & Why" in the Block/JS Code Lab
  const lastGuideTrigger = useRef(guideTrigger);
  useEffect(() => {
    if (guideTrigger <= lastGuideTrigger.current) return;
    lastGuideTrigger.current = guideTrigger;
    void send("Where should I change and why?", "guide");
  }, [guideTrigger, send]);

  // Relay Run Code outcomes so ILMU Mentor reacts live: on a failed attempt,
  // proactively show where & why to adjust and spotlight the remaining buggy block(s).
  const lastRelayed = useRef<string | null>(null);
  useEffect(() => {
    if (!attemptEvent) return;
    const stamp = `${bug.id}-${attemptEvent}-${attempts}`;
    if (lastRelayed.current === stamp) return;
    lastRelayed.current = stamp;

    if (attemptEvent === "solved") {
      onSpotlightBlocks?.([]);
    }

    void fetch("/api/go-mentor/mentorChat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: "studio-student",
        gameId: "wau-adventure",
        missionId: `mission-0${bug.mission[1]}`,
        programmingConcept: canonicalConcept(bug),
        currentCode: code,
        editorMode,
        attemptCount: Math.min(999, attempts),
        studentQuestion:
          attemptEvent === "solved"
            ? "I ran my code and the mission passed!"
            : "I ran my code and it still fails. Where should I adjust?",
        missionTitle: bug.title,
        objective: bug.objective,
        expected: bug.expected,
        observed: bug.observed,
        ageGroup,
        language: "en",
        ...(sessionKey ? { sessionKey } : {}),
        attemptEvent,
        conversationHistory: [],
      }),
    })
      .then((res) => (res.ok ? (res.json() as Promise<ChatReply>) : null))
      .then((reply) => {
        if (!reply?.message) return;
        const react = reactionOf(reply);
        setReaction(react);
        if (reply.generatedBy) {
          setEngineLabel(labelForEngine(reply.generatedBy));
        }
        const highlights = Array.isArray(reply.highlightBlockIds) ? reply.highlightBlockIds : [];
        if (attemptEvent === "failed" && highlights.length > 0) {
          onSpotlightBlocks?.(highlights);
        }
        setBubbles((prev) => [
          ...prev,
          {
            id: `evt-${Date.now()}`,
            role: "mentor",
            text: reply.message,
            reaction: react,
            highlightBlockIds: attemptEvent === "failed" && highlights.length > 0 ? highlights : undefined,
          },
        ]);
        pushHistory("mentor", reply.message);
        speakReply(reply.message, react);
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptEvent, attempts, bug.id]);

  async function requestHint() {
    if (thinking) return;
    setThinking(true);
    setError(null);
    voice.stop();
    setSpeaking(false);
    try {
      const response = await fetch("/api/go-mentor/requestHint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: "studio-student",
          gameId: "wau-adventure",
          missionId: `mission-0${bug.mission[1]}`,
          programmingConcept: canonicalConcept(bug),
          currentCode: code,
          editorMode,
          attemptCount: Math.min(999, attempts),
          hintsRequested: Math.min(2, hintCount),
          ageGroup,
          language: "en",
          missionTitle: bug.title,
          objective: bug.objective,
          expected: bug.expected,
          observed: bug.observed,
          ...(sessionKey ? { sessionKey } : {}),
        }),
      });
      if (!response.ok) throw new Error("mentor unavailable");
      const reply = (await response.json()) as {
        message: string;
        hintLevel: number;
        generatedBy?: string;
        highlightBlockIds?: string[];
      };
      const react = {
        emotion: "thinking" as MentorEmotion,
        gesture: "pointing" as MentorGesture,
        style: "calm" as SpeakingStyle,
      };
      setReaction(react);
      if (reply.generatedBy) {
        setEngineLabel(labelForEngine(reply.generatedBy));
      }
      const highlights = Array.isArray(reply.highlightBlockIds) ? reply.highlightBlockIds : [];
      if (highlights.length > 0) {
        onSpotlightBlocks?.(highlights);
      }
      setBubbles((prev) => [
        ...prev,
        {
          id: `h-${Date.now()}`,
          role: "mentor",
          text: reply.message,
          reaction: react,
          hintLevel: reply.hintLevel,
          highlightBlockIds: highlights.length > 0 ? highlights : undefined,
        },
      ]);
      pushHistory("mentor", reply.message);
      setHintCount((n) => n + 1);
      learning.recordHintUsed(bug.mission);
      speakReply(reply.message, react);
    } catch {
      setError("Mentor is unavailable right now — you can still keep coding.");
    } finally {
      setThinking(false);
    }
  }

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    voice.setMuted(next);
    if (next) setSpeaking(false);
  };

  const replayLast = () => {
    const lastMentor = [...bubbles].reverse().find((b) => b.role === "mentor");
    if (lastMentor?.reaction) {
      speakReply(lastMentor.text, {
        emotion: lastMentor.reaction.emotion,
        style: lastMentor.reaction.style,
      });
    } else {
      speakReply(
        "Hey there! I'm ILMU Mentor, your coding buddy. Not sure which block to adjust? Tap Where should I change and why, and I'll light it up for you!",
        { emotion: "happy", style: "warm" },
      );
    }
  };

  // -- collapsed state -----------------------------------------------------------

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        className="card mentor-companion flex w-full items-center gap-3 px-4 py-3 text-left"
        aria-label="Reopen ILMU Mentor chat"
        data-testid="mentor-chat-collapsed"
      >
        <MentorAvatar size={38} emotion={reaction.emotion} gesture="idle" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-bold text-navy">ILMU Mentor</p>
          <p className="truncate text-xs text-navy/60">
            {bubbles.length > 0
              ? bubbles[bubbles.length - 1].text
              : "Tap to ask where to adjust the blocks & why"}
          </p>
        </div>
        <ChevronUp className="h-4 w-4 shrink-0 text-navy/40" aria-hidden />
      </button>
    );
  }

  // -- expanded panel ---------------------------------------------------------------

  return (
    <motion.aside
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.1 }}
      className="flex max-h-[640px] flex-col overflow-hidden rounded-[1.75rem] border-2 border-navy/10 bg-white shadow-[0_14px_34px_rgba(27,36,64,0.08)]"
      aria-label="ILMU Mentor chat"
      data-testid="mentor-chat-panel"
    >
      {/* Arcade Character Header */}
      <div className="relative flex items-center gap-3 overflow-hidden bg-gradient-to-r from-[#1B1F47] via-[#282E6B] to-[#1B1F47] px-4 py-3 text-white">
        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
          <MentorAvatar
            size={42}
            emotion={reaction.emotion}
            gesture={reaction.gesture}
            speaking={speaking}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1.5 font-display text-sm font-black text-white">
            ILMU Mentor
            <Sparkles size={12} className="text-[#FFC93C]" aria-hidden="true" />
            <span
              data-testid="mentor-engine-badge"
              className="rounded-full border border-emerald-400/35 bg-emerald-400/15 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-emerald-300"
            >
              {engineLabel}
            </span>
          </p>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-white/75">
            <span
              className={`h-2 w-2 rounded-full ${
                speaking
                  ? "animate-pulse bg-[#6EE7B7]"
                  : thinking
                    ? "animate-pulse bg-[#FFC93C]"
                    : "bg-turquoise"
              }`}
            />
            {thinking ? "Finding the buggy block…" : speaking ? "Speaking aloud…" : "Online · Ready to guide"}
          </p>
        </div>
        <button
          type="button"
          className="cursor-pointer rounded-xl bg-white/10 p-2 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
          onClick={replayLast}
          aria-label="Replay last reply"
          title="Replay"
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
        </button>
        <button
          type="button"
          className={`cursor-pointer rounded-xl p-2 transition-colors ${
            muted
              ? "bg-white/10 text-white/60 hover:bg-white/20"
              : "bg-[#2BBFA3]/25 text-[#6EE7B7] hover:bg-[#2BBFA3]/35"
          }`}
          onClick={toggleMute}
          aria-label={muted ? "Unmute voice" : "Mute voice"}
          title={muted ? "Voice Off" : "Voice On"}
        >
          {muted ? <VolumeX className="h-4 w-4" aria-hidden /> : <Volume2 className="h-4 w-4" aria-hidden />}
        </button>
        <button
          type="button"
          className="cursor-pointer rounded-xl bg-white/10 p-2 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
          onClick={() => {
            voice.stop();
            setSpeaking(false);
            setCollapsed(true);
          }}
          aria-label="Minimise ILMU Mentor"
          title="Minimise"
        >
          <ChevronDown className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {/* messages */}
      <div
        ref={listRef}
        className="flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-[#FAF8FF] to-white p-4"
        data-testid="mentor-chat-messages"
      >
        {bubbles.length === 0 && (
          <div
            className="rounded-2xl border border-primary/15 bg-white p-3.5 text-sm font-medium leading-relaxed text-navy shadow-xs"
            data-testid="mentor-chat-greeting"
          >
            Hey there! I&apos;m <strong className="text-primary">ILMU Mentor</strong>. Hard to spot which{" "}
            {editorMode === "blocks" ? "block" : "line"} to adjust? Tap{" "}
            <strong className="text-tangerine-deep">Where should I change &amp; why?</strong> below and
            I&apos;ll light it up and explain!
          </div>
        )}
        {bubbles.map((bubble) => (
          <motion.div
            key={bubble.id}
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.22 }}
            className={`mentor-chat-line max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs ${
              bubble.role === "student"
                ? "ml-auto bg-primary font-semibold text-white"
                : "border border-primary/10 bg-white font-medium text-navy"
            }`}
          >
            {bubble.hintLevel !== undefined && (
              <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-tangerine-deep">
                Hint Level {bubble.hintLevel}
              </p>
            )}
            <p>{bubble.text}</p>
            {bubble.role === "mentor" && bubble.highlightBlockIds && bubble.highlightBlockIds.length > 0 && onSpotlightBlocks && (
              <button
                type="button"
                onClick={() => onSpotlightBlocks(bubble.highlightBlockIds!)}
                className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-900 transition-colors hover:bg-amber-100"
              >
                <Compass size={12} aria-hidden="true" />
                {editorMode === "blocks" ? "Spotlight block in Code Lab" : "Show target line"}
              </button>
            )}
          </motion.div>
        ))}
        {thinking && (
          <div className="flex items-center gap-2 text-xs font-bold text-primary/70" role="status">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            Mentor is inspecting your {editorMode === "blocks" ? "blocks" : "code"}…
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-2xl bg-error-light p-2.5 text-xs font-semibold text-error">
            {error}{" "}
            <button type="button" className="underline" onClick={() => setError(null)}>
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* quick questions + hint */}
      <div className="flex flex-wrap gap-1.5 border-t border-navy/5 bg-white px-3.5 py-2.5">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q.text}
            type="button"
            className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-extrabold transition-colors disabled:opacity-50 ${
              q.featured
                ? "inline-flex items-center gap-1 bg-gradient-to-r from-[#F4711C] to-[#FF9436] text-white shadow-xs hover:brightness-105"
                : "border border-primary/15 bg-lavender-light text-primary hover:bg-primary/15"
            }`}
            disabled={thinking}
            onClick={() => void send(q.text, "quick")}
            data-testid={q.featured ? "mentor-quick-where-why" : undefined}
          >
            {q.featured && <Compass className="h-3.5 w-3.5" aria-hidden />}
            {q.text}
          </button>
        ))}
        <button
          type="button"
          className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-full bg-tangerine/15 px-3 py-1.5 text-[11px] font-extrabold text-tangerine-deep transition-colors hover:bg-tangerine/25 disabled:opacity-50"
          disabled={thinking}
          onClick={() => void requestHint()}
          data-testid="mentor-chat-hint"
        >
          <Lightbulb className="h-3.5 w-3.5" aria-hidden /> Get a hint
        </button>
      </div>

      {/* input */}
      <form
        className="flex items-center gap-2 border-t border-navy/5 bg-white p-3"
        onSubmit={(event) => {
          event.preventDefault();
          void send(question);
        }}
      >
        <input
          className="input !rounded-xl !py-2 !text-sm"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask ILMU Mentor…"
          aria-label="Ask ILMU Mentor a question"
          maxLength={800}
          disabled={thinking}
          data-testid="mentor-chat-input"
        />
        <button
          type="submit"
          className="btn-primary !rounded-xl !px-3.5 !py-2.5"
          disabled={thinking || !question.trim()}
          aria-label="Send question"
        >
          {thinking ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
        </button>
      </form>
    </motion.aside>
  );
}
