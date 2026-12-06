"use client";

/**
 * mentor-chat-panel.tsx — Minimal, calm RAG-powered ILMU Mentor panel.
 *
 * One clear place for explanations ("Where to change & why" + "Hint" + free
 * chat), paired with automatic visual highlighting on the left Block Coding
 * workspace so there is zero duplicated text.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Compass,
  Lightbulb,
  Loader2,
  RotateCcw,
  Send,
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
  sessionKey?: string;
  attemptEvent?: "failed" | "solved" | null;
  guideTrigger?: number;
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

function labelForEngine(generatedBy?: string): string {
  if (generatedBy?.startsWith("rag+llm") || generatedBy?.startsWith("llm") || generatedBy === "llm") {
    return "RAG AI";
  }
  return "RAG Mentor";
}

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
  const [hintCount, setHintCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [engineLabel, setEngineLabel] = useState<string>("RAG Mentor");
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

  useEffect(() => {
    setBubbles([]);
    setHintCount(0);
    setError(null);
    historyRef.current = [];
  }, [bug.id]);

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
          { id: `m-${Date.now()}`, role: "mentor", text: reply.message, reaction: react },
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

  // Triggered when the student clicks "Show Where & Why" in Code Lab header
  const lastGuideTrigger = useRef(guideTrigger);
  useEffect(() => {
    if (guideTrigger <= lastGuideTrigger.current) return;
    lastGuideTrigger.current = guideTrigger;
    void send("Where should I change and why?", "guide");
  }, [guideTrigger, send]);

  // React cleanly when a submission fails or passes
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
          { id: `evt-${Date.now()}`, role: "mentor", text: reply.message, reaction: react },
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
      speakReply("Need help? Tap Where to change and why, or ask me any coding question!", {
        emotion: "happy",
        style: "warm",
      });
    }
  };

  return (
    <motion.aside
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex h-[548px] flex-col overflow-hidden rounded-3xl border border-navy/10 bg-white shadow-[0_10px_28px_rgba(27,36,64,0.07)] sm:h-[578px]"
      aria-label="ILMU Mentor chat"
      data-testid="mentor-chat-panel"
    >
      {/* Clean Minimal Header */}
      <div className="flex items-center gap-2.5 bg-[#1B1F47] px-4 py-2.5 text-white">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
          <MentorAvatar
            size={36}
            emotion={reaction.emotion}
            gesture={reaction.gesture}
            speaking={speaking}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-black leading-tight text-white">ILMU Mentor</p>
          <p
            data-testid="mentor-engine-badge"
            className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-white/70"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                speaking
                  ? "animate-pulse bg-[#6EE7B7]"
                  : thinking
                    ? "animate-pulse bg-[#FFC93C]"
                    : "bg-turquoise"
              }`}
            />
            {thinking ? "Thinking…" : speaking ? "Speaking…" : engineLabel}
          </p>
        </div>
        <button
          type="button"
          className="cursor-pointer rounded-lg bg-white/10 p-1.5 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
          onClick={replayLast}
          aria-label="Replay last reply"
          title="Replay"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden />
        </button>
        <button
          type="button"
          className={`cursor-pointer rounded-lg p-1.5 transition-colors ${
            muted
              ? "bg-white/10 text-white/55 hover:bg-white/20"
              : "bg-[#2BBFA3]/25 text-[#6EE7B7] hover:bg-[#2BBFA3]/35"
          }`}
          onClick={toggleMute}
          aria-label={muted ? "Unmute voice" : "Mute voice"}
          title={muted ? "Voice Off" : "Voice On"}
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" aria-hidden /> : <Volume2 className="h-3.5 w-3.5" aria-hidden />}
        </button>
      </div>

      {/* Messages */}
      <div
        ref={listRef}
        className="flex-1 space-y-2.5 overflow-y-auto bg-[#FAF9FF] p-3.5"
        data-testid="mentor-chat-messages"
      >
        {bubbles.length === 0 && (
          <p
            className="rounded-2xl bg-white px-3.5 py-3 text-sm font-medium leading-relaxed text-navy/80 ring-1 ring-navy/5"
            data-testid="mentor-chat-greeting"
          >
            Need help? Tap <strong className="text-tangerine-deep">Where to change &amp; why</strong>{" "}
            below or ask me anything.
          </p>
        )}
        {bubbles.map((bubble) => (
          <motion.div
            key={bubble.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className={`mentor-chat-line max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
              bubble.role === "student"
                ? "ml-auto bg-primary font-semibold text-white"
                : "bg-white font-medium text-navy ring-1 ring-navy/8"
            }`}
          >
            {bubble.hintLevel !== undefined && (
              <p className="mb-0.5 text-[10px] font-extrabold uppercase tracking-wider text-tangerine-deep">
                Hint {bubble.hintLevel}
              </p>
            )}
            <p>{bubble.text}</p>
          </motion.div>
        ))}
        {thinking && (
          <div className="flex items-center gap-2 text-xs font-bold text-primary/70" role="status">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            Thinking…
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-xl bg-error-light p-2.5 text-xs font-semibold text-error">
            {error}{" "}
            <button type="button" className="underline" onClick={() => setError(null)}>
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Just 2 Clean Quick Actions */}
      <div className="flex items-center gap-2 border-t border-navy/5 bg-white px-3.5 py-2.5">
        <button
          type="button"
          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-tangerine px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition-all hover:brightness-105 disabled:opacity-50"
          disabled={thinking}
          onClick={() => void send("Where should I change and why?", "quick")}
          data-testid="mentor-quick-where-why"
        >
          <Compass className="h-3.5 w-3.5" aria-hidden />
          Where to change &amp; why
        </button>
        <button
          type="button"
          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-lavender-light px-3 py-1.5 text-xs font-extrabold text-primary transition-colors hover:bg-primary/15 disabled:opacity-50"
          disabled={thinking}
          onClick={() => void requestHint()}
          data-testid="mentor-chat-hint"
        >
          <Lightbulb className="h-3.5 w-3.5" aria-hidden />
          Hint
        </button>
      </div>

      {/* Input */}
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
          placeholder="Ask anything…"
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
