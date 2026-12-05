"use client";

/**
 * mentor-voice.ts — natural-sounding narration engine for ILMU Mentor.
 *
 * Built on the browser SpeechSynthesis API, tuned to avoid the classic
 * "robotic narrator" failure modes:
 *
 * 1. Voice selection prefers high-quality neural/natural voices the platform
 *    provides (Google UK English Female, Microsoft Aria/Jenny/Sonia, Samantha,
 *    Microsoft Guy/Mark), and locks ONE voice for the whole platform so the
 *    mentor keeps a consistent identity across lessons.
 * 2. Per-line prosody: rate and pitch vary with the dialogue's emotion
 *    (encouraging = slightly slower & warmer; explaining = measured; cheerful
 *    = brighter), and every line gets ±5% random variation so consecutive
 *    sentences don't share the exact same intonation contour.
 * 3. Sentence chunking: long text is split at sentence boundaries and spoken
 *    as queued utterances — the engine inserts the natural inter-sentence
 *    pause the platform provides, instead of one flat monotone run.
 * 4. Chrome's ~15s utterance cutoff and paused-after-tab-switch states are
 *    handled with a resume() watchdog.
 *
 * The class guarantees: one stream at a time (speak cancels previous),
 * immediate stop(), mute, replay, and a callback lifecycle that drives the
 * auto-advancing conversation (onEnd fires only when the FULL line finished).
 */

export type Emotion =
  | "happy" | "explaining" | "thinking" | "encouraging" | "curious"
  | "proud" | "celebrate" | "reassure"
  | "excited" | "confused" | "concerned" | "neutral" | "celebrating";

export type SpeakingStyle = "enthusiastic" | "warm" | "calm" | "playful" | "neutral";

interface Prosody {
  rate: number;
  pitch: number;
}

const EMOTION_PROSODY: Record<Emotion, Prosody> = {
  happy: { rate: 1.02, pitch: 1.15 },
  explaining: { rate: 0.97, pitch: 1.03 },
  thinking: { rate: 0.92, pitch: 0.98 },
  encouraging: { rate: 0.95, pitch: 1.08 },
  curious: { rate: 1.0, pitch: 1.18 },
  proud: { rate: 0.96, pitch: 1.12 },
  celebrate: { rate: 1.06, pitch: 1.22 },
  reassure: { rate: 0.9, pitch: 1.0 },
  excited: { rate: 1.06, pitch: 1.2 },
  confused: { rate: 0.94, pitch: 1.06 },
  concerned: { rate: 0.9, pitch: 0.98 },
  neutral: { rate: 1.0, pitch: 1.04 },
  celebrating: { rate: 1.06, pitch: 1.22 },
};

// Conversational speaking styles (from the mentorChat contract) adjust the
// emotion baseline: delivery changes with the situation, not just the words.
const STYLE_ADJUST: Record<SpeakingStyle, Partial<Prosody>> = {
  enthusiastic: { rate: 0.06, pitch: 0.08 },
  warm: { rate: -0.04, pitch: 0.02 },
  calm: { rate: -0.07, pitch: -0.02 },
  playful: { rate: 0.03, pitch: 0.1 },
  neutral: {},
};

// Preference order for natural/neural voices (substring match on voice name).
// First match wins; falls back to any en-* voice, then any voice at all.
const PREFERRED_VOICES = [
  "Google UK English Female",
  "Microsoft Aria",
  "Microsoft Jenny",
  "Microsoft Sonia",
  "Microsoft Guy",
  "Microsoft Mark",
  "Google US English",
  "Samantha",
  "Serena",
  "Daniel",
];

export interface SpeakCallbacks {
  onStart?: () => void;
  /** Fires once per spoken chunk — use for mouth-activity pulses. */
  onChunk?: (chunkIndex: number, totalChunks: number) => void;
  /** Fires when the entire line has finished (or was stopped). */
  onEnd?: (completed: boolean) => void;
}

export class MentorVoice {
  private synthesis: SpeechSynthesis | null =
    typeof window !== "undefined" && "speechSynthesis" in window
      ? window.speechSynthesis
      : null;
  private voice: SpeechSynthesisVoice | null = null;
  private voiceLocked = false;
  private queue: SpeechSynthesisUtterance[] = [];
  private muted = false;
  private lineCallbacks: SpeakCallbacks | null = null;
  private watchdog: ReturnType<typeof setInterval> | null = null;
  private stopped = true;

  get available(): boolean {
    return this.synthesis !== null;
  }

  get isMuted(): boolean {
    return this.muted;
  }

  get isSpeaking(): boolean {
    return !this.stopped && this.queue.length >= 0 && this.synthesis?.speaking === true;
  }

  /** Pick the platform's best voice once, then keep it (consistent identity). */
  private ensureVoice(): void {
    if (!this.synthesis || this.voiceLocked) return;
    const voices = this.synthesis.getVoices();
    if (voices.length === 0) return;
    for (const wanted of PREFERRED_VOICES) {
      const match = voices.find((v) => v.name.includes(wanted) && v.lang.toLowerCase().startsWith("en"));
      if (match) {
        this.voice = match;
        break;
      }
    }
    if (!this.voice) {
      this.voice = voices.find((v) => v.lang.toLowerCase().startsWith("en")) ?? voices[0] ?? null;
    }
    if (this.voice) this.voiceLocked = true;
  }

  /** Some browsers populate the voice list asynchronously — call on mount. */
  prime(): void {
    if (!this.synthesis) return;
    this.ensureVoice();
    if (!this.voiceLocked) {
      this.synthesis.addEventListener?.("voiceschanged", () => this.ensureVoice(), { once: true });
      // second attempt after the event race
      window.setTimeout(() => this.ensureVoice(), 500);
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.stop();
  }

  /**
   * Narrate one dialogue line. Splits into sentence chunks, applies emotion
   * prosody (optionally adjusted by the conversational speaking style) with
   * per-chunk variation, and queues them. Only one line ever plays: a
   * previous line is cancelled first.
   */
  speak(
    text: string,
    emotion: Emotion = "explaining",
    callbacks: SpeakCallbacks = {},
    style: SpeakingStyle = "neutral",
  ): void {
    this.stop();
    this.lineCallbacks = callbacks;
    if (this.muted || !this.synthesis || !text.trim()) {
      callbacks.onEnd?.(false);
      return;
    }
    this.ensureVoice();
    const base = EMOTION_PROSODY[emotion] ?? EMOTION_PROSODY.explaining;
    const adjust = STYLE_ADJUST[style] ?? {};
    const rate0 = base.rate + (adjust.rate ?? 0);
    const pitch0 = base.pitch + (adjust.pitch ?? 0);
    const chunks = splitSentences(text);
    this.stopped = false;
    this.queue = chunks.map((chunk, i) => {
      const utterance = new SpeechSynthesisUtterance(chunk);
      if (this.voice) utterance.voice = this.voice;
      utterance.lang = this.voice?.lang ?? "en-US";
      // per-chunk prosody variation: ±4% around the emotion baseline
      utterance.rate = clamp(rate0 + (i % 2 === 0 ? 0.02 : -0.02) + jitter(0.02), 0.6, 1.4);
      utterance.pitch = clamp(pitch0 + jitter(0.03), 0.5, 1.8);
      if (i === 0) {
        utterance.addEventListener("start", () => {
          this.lineCallbacks?.onStart?.();
          this.startWatchdog();
        });
      }
      utterance.addEventListener("end", () => {
        this.queue = this.queue.filter((u) => u !== utterance);
        this.lineCallbacks?.onChunk?.(chunks.length - this.queue.length, chunks.length);
        if (this.queue.length === 0) {
          this.stopWatchdog();
          const completed = !this.stopped;
          this.stopped = true;
          this.lineCallbacks?.onEnd?.(completed);
          this.lineCallbacks = null;
        }
      });
      utterance.addEventListener("error", () => {
        // 'interrupted'/'canceled' come from our own stop(); others advance
        this.queue = this.queue.filter((u) => u !== utterance);
        if (this.queue.length === 0 && !this.stopped) {
          this.stopWatchdog();
          this.stopped = true;
          this.lineCallbacks?.onEnd?.(false);
          this.lineCallbacks = null;
        }
      });
      return utterance;
    });
    for (const utterance of this.queue) {
      this.synthesis.speak(utterance);
    }
    // Chrome sometimes stays "paused" after a background tab switch — nudge it
    this.tryResume();
  }

  /** Immediately stop the current line. onEnd fires with completed=false. */
  stop(): void {
    this.stopWatchdog();
    const callbacks = this.lineCallbacks;
    const wasStopped = this.stopped;
    this.lineCallbacks = null;
    this.stopped = true;
    this.queue = [];
    if (this.synthesis) {
      try {
        this.synthesis.cancel();
      } catch {
        // engines can throw when cancel races speak(); safe to ignore
      }
    }
    if (!wasStopped) callbacks?.onEnd?.(false);
  }

  /** Chrome can silently pause long queues; a periodic resume keeps it alive. */
  private startWatchdog(): void {
    this.stopWatchdog();
    this.watchdog = setInterval(() => this.tryResume(), 5000);
  }

  private stopWatchdog(): void {
    if (this.watchdog) {
      clearInterval(this.watchdog);
      this.watchdog = null;
    }
  }

  private tryResume(): void {
    if (!this.synthesis) return;
    try {
      if (this.synthesis.paused) this.synthesis.resume();
    } catch {
      // ignore — some platforms throw on resume without speak
    }
  }

  destroy(): void {
    this.stop();
  }
}

/** Split text into sentence-ish chunks (keeps punctuation; max ~220 chars). */
function splitSentences(text: string): string[] {
  const sentences = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= 220) {
      chunks.push(sentence);
      continue;
    }
    // long sentence: split at commas/colons, reassemble to ~200 char chunks
    let current = "";
    for (const part of sentence.split(/(?<=[,;:])\s+/)) {
      if ((current + " " + part).trim().length > 200 && current) {
        chunks.push(current.trim());
        current = part;
      } else {
        current = `${current} ${part}`.trim();
      }
    }
    if (current) chunks.push(current.trim());
  }
  return chunks.length > 0 ? chunks : [text.trim()];
}

function jitter(range: number): number {
  return (Math.random() - 0.5) * 2 * range;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
