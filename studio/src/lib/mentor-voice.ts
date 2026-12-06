"use client";

/**
 * mentor-voice.ts — warm, human-sounding Malaysian English narration engine
 * for ILMU Mentor.
 *
 * Three-tier playback pipeline (100% free, zero API keys required):
 * 1. Instant pre-generated neural MP3s for the 5 mission intros (zero latency).
 * 2. Live neural TTS via /api/mentor-tts (Microsoft Edge en-SG-LunaNeural —
 *    authentic warm Malaysian/Singaporean English accent) with client-side
 *    blob caching so Replay is instant.
 * 3. Polished browser SpeechSynthesis fallback (only when offline or if the
 *    neural route is temporarily unavailable) — prefers "Natural" voices,
 *    keeps pitch near 1.0 (no robotic distortion), and cleans code symbols.
 */

import { prepareForSpeech } from "@/lib/speech-text";

export type Emotion =
  | "happy" | "explaining" | "thinking" | "encouraging" | "curious"
  | "proud" | "celebrate" | "reassure"
  | "excited" | "confused" | "concerned" | "neutral" | "celebrating";

export type SpeakingStyle = "enthusiastic" | "warm" | "calm" | "playful" | "neutral";

export interface SpeakCallbacks {
  onStart?: () => void;
  /** Fires once per spoken chunk — use for mouth-activity pulses. */
  onChunk?: (chunkIndex: number, totalChunks: number) => void;
  /** Fires when the entire line has finished (or was stopped). */
  onEnd?: (completed: boolean) => void;
}

export interface SpeakOptions {
  /** Optional static pre-generated MP3 URL (e.g. /audio/mentor-intro-m1.mp3). */
  staticAudioUrl?: string;
  /** Optional neural voice override (defaults to en-SG-LunaNeural on server). */
  voice?: string;
}

interface FallbackProsody {
  rate: number;
  pitch: number;
}

// Gentle fallback prosody — keeps pitch close to 1.0 so browser voices never
// develop metallic/chipmunk distortion.
const FALLBACK_PROSODY: Record<Emotion, FallbackProsody> = {
  happy: { rate: 1.0, pitch: 1.04 },
  explaining: { rate: 0.97, pitch: 1.0 },
  thinking: { rate: 0.94, pitch: 0.98 },
  encouraging: { rate: 0.96, pitch: 1.02 },
  curious: { rate: 0.99, pitch: 1.04 },
  proud: { rate: 0.98, pitch: 1.03 },
  celebrate: { rate: 1.03, pitch: 1.05 },
  reassure: { rate: 0.94, pitch: 0.99 },
  excited: { rate: 1.03, pitch: 1.05 },
  confused: { rate: 0.95, pitch: 1.0 },
  concerned: { rate: 0.94, pitch: 0.98 },
  neutral: { rate: 0.98, pitch: 1.0 },
  celebrating: { rate: 1.03, pitch: 1.05 },
};

// Prefer modern neural/natural voices first (Edge/macOS/Chrome), especially
// Southeast Asian English before legacy voices.
const FALLBACK_PREFERRED_VOICES = [
  "Luna Online (Natural)",
  "Luna",
  "Ava Online (Natural)",
  "Aria Online (Natural)",
  "Sonia Online (Natural)",
  "Jenny Online (Natural)",
  "Emma Online (Natural)",
  "Natural",
  "Samantha",
  "Serena",
  "Karen",
  "Google UK English Female",
  "Google US English",
];

const MAX_BLOB_CACHE = 25;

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

  // Neural audio playback state
  private audio: HTMLAudioElement | null = null;
  private fetchAbort: AbortController | null = null;
  private speakSeq = 0;
  private blobCache = new Map<string, string>();

  get available(): boolean {
    return typeof window !== "undefined";
  }

  get isMuted(): boolean {
    return this.muted;
  }

  get isSpeaking(): boolean {
    if (this.stopped) return false;
    if (this.audio && !this.audio.paused && !this.audio.ended) return true;
    return this.synthesis?.speaking === true;
  }

  /** Pick the best available browser fallback voice once. */
  private ensureFallbackVoice(): void {
    if (!this.synthesis || this.voiceLocked) return;
    const voices = this.synthesis.getVoices();
    if (voices.length === 0) return;

    // 1. Prefer any Malaysian/Singaporean English voice first
    const seaMatch = voices.find((v) =>
      /^en-(sg|my)\b/i.test(v.lang) && /natural|luna|wayne|neural/i.test(v.name)
    ) ?? voices.find((v) => /^en-(sg|my)\b/i.test(v.lang));
    if (seaMatch) {
      this.voice = seaMatch;
      this.voiceLocked = true;
      return;
    }

    // 2. Otherwise prefer modern Natural/Neural English voices
    for (const wanted of FALLBACK_PREFERRED_VOICES) {
      const match = voices.find((v) =>
        v.name.includes(wanted) && v.lang.toLowerCase().startsWith("en")
      );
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

  /** Pre-warm fallback voice list asynchronously on mount. */
  prime(): void {
    if (!this.synthesis) return;
    this.ensureFallbackVoice();
    if (!this.voiceLocked) {
      this.synthesis.addEventListener?.("voiceschanged", () => this.ensureFallbackVoice(), { once: true });
      window.setTimeout(() => this.ensureFallbackVoice(), 500);
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.stop();
  }

  /**
   * Speak one line with warm Malaysian-English neural audio (instant pre-generated
   * clip if provided, else /api/mentor-tts), falling back cleanly to tuned browser
   * speech only if neural audio cannot play.
   */
  speak(
    text: string,
    emotion: Emotion = "explaining",
    callbacks: SpeakCallbacks = {},
    style: SpeakingStyle = "warm",
    options: SpeakOptions = {},
  ): void {
    this.stop();
    const seq = ++this.speakSeq;
    this.lineCallbacks = callbacks;

    const cleaned = prepareForSpeech(text);
    if (this.muted || !cleaned || typeof window === "undefined") {
      this.lineCallbacks = null;
      callbacks.onEnd?.(false);
      return;
    }

    this.stopped = false;
    void this.playNeuralOrFallback(seq, cleaned, emotion, style, options);
  }

  private async playNeuralOrFallback(
    seq: number,
    cleanedText: string,
    emotion: Emotion,
    style: SpeakingStyle,
    options: SpeakOptions,
  ): Promise<void> {
    // Tier 1: Instant pre-generated MP3 (zero network synthesis latency)
    if (options.staticAudioUrl) {
      const outcome = await this.playAudioUrl(seq, options.staticAudioUrl);
      if (seq !== this.speakSeq || this.stopped) return;
      if (outcome === "played" || outcome === "autoplay-blocked") return;
      // If static file failed to load (e.g. 404), fall through to live neural TTS
    }

    // Tier 2: Free Malaysian-English neural TTS (/api/mentor-tts) with blob cache
    try {
      const url = await this.fetchNeuralAudioUrl(seq, cleanedText, emotion, style, options.voice);
      if (seq !== this.speakSeq || this.stopped) return;
      if (url) {
        const outcome = await this.playAudioUrl(seq, url);
        if (seq !== this.speakSeq || this.stopped) return;
        if (outcome === "played" || outcome === "autoplay-blocked") return;
      }
    } catch {
      if (seq !== this.speakSeq || this.stopped) return;
    }

    // Tier 3: Polished browser SpeechSynthesis fallback
    if (seq !== this.speakSeq || this.stopped) return;
    this.speakBrowserFallback(cleanedText, emotion);
  }

  private async fetchNeuralAudioUrl(
    seq: number,
    text: string,
    emotion: Emotion,
    style: SpeakingStyle,
    voice?: string,
  ): Promise<string | null> {
    const cacheKey = `${voice ?? "default"}|${emotion}|${style}|${text}`;
    const existing = this.blobCache.get(cacheKey);
    if (existing) {
      // Refresh LRU position
      this.blobCache.delete(cacheKey);
      this.blobCache.set(cacheKey, existing);
      return existing;
    }

    const controller = new AbortController();
    this.fetchAbort = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 9000);

    try {
      const res = await fetch("/api/mentor-tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, emotion, style, ...(voice ? { voice } : {}) }),
        signal: controller.signal,
      });
      if (!res.ok || seq !== this.speakSeq || this.stopped) return null;

      const blob = await res.blob();
      if (blob.size < 100 || seq !== this.speakSeq || this.stopped) return null;

      const url = URL.createObjectURL(blob);
      if (this.blobCache.size >= MAX_BLOB_CACHE) {
        const oldestKey = this.blobCache.keys().next().value;
        if (oldestKey) {
          const oldestUrl = this.blobCache.get(oldestKey);
          if (oldestUrl) URL.revokeObjectURL(oldestUrl);
          this.blobCache.delete(oldestKey);
        }
      }
      this.blobCache.set(cacheKey, url);
      return url;
    } finally {
      window.clearTimeout(timeoutId);
      if (this.fetchAbort === controller) this.fetchAbort = null;
    }
  }

  private playAudioUrl(seq: number, url: string): Promise<"played" | "autoplay-blocked" | "error"> {
    return new Promise((resolve) => {
      if (seq !== this.speakSeq || this.stopped) {
        resolve("error");
        return;
      }

      const audio = new Audio(url);
      audio.preload = "auto";
      this.audio = audio;

      let settled = false;
      let started = false;

      const cleanup = () => {
        audio.onplaying = null;
        audio.onended = null;
        audio.onerror = null;
        if (this.audio === audio) this.audio = null;
      };

      const finish = (outcome: "played" | "autoplay-blocked" | "error", completed: boolean) => {
        if (settled) return;
        settled = true;
        cleanup();
        if (seq === this.speakSeq && (outcome === "played" || outcome === "autoplay-blocked")) {
          const cb = this.lineCallbacks;
          this.stopped = true;
          this.lineCallbacks = null;
          cb?.onEnd?.(completed);
        }
        resolve(outcome);
      };

      audio.onplaying = () => {
        if (seq !== this.speakSeq || this.stopped) {
          audio.pause();
          finish("error", false);
          return;
        }
        if (!started) {
          started = true;
          this.lineCallbacks?.onStart?.();
        }
      };

      audio.onended = () => {
        this.lineCallbacks?.onChunk?.(1, 1);
        finish("played", !this.stopped);
      };

      audio.onerror = () => {
        finish("error", false);
      };

      audio.play().catch((err: unknown) => {
        const isAutoplayBlock = err instanceof DOMException && err.name === "NotAllowedError";
        finish(isAutoplayBlock ? "autoplay-blocked" : "error", false);
      });
    });
  }

  private speakBrowserFallback(cleanedText: string, emotion: Emotion): void {
    if (!this.synthesis) {
      const cb = this.lineCallbacks;
      this.stopped = true;
      this.lineCallbacks = null;
      cb?.onEnd?.(false);
      return;
    }
    this.ensureFallbackVoice();
    const prosody = FALLBACK_PROSODY[emotion] ?? FALLBACK_PROSODY.explaining;
    const chunks = splitSentences(cleanedText);
    this.queue = chunks.map((chunk, i) => {
      const utterance = new SpeechSynthesisUtterance(chunk);
      if (this.voice) utterance.voice = this.voice;
      utterance.lang = this.voice?.lang ?? "en-SG";
      utterance.rate = clamp(prosody.rate, 0.85, 1.12);
      utterance.pitch = clamp(prosody.pitch, 0.94, 1.08);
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
    this.tryResume();
  }

  /** Immediately stop the current line. onEnd fires with completed=false. */
  stop(): void {
    this.speakSeq += 1;
    this.stopWatchdog();
    if (this.fetchAbort) {
      this.fetchAbort.abort();
      this.fetchAbort = null;
    }
    if (this.audio) {
      try {
        this.audio.onplaying = null;
        this.audio.onended = null;
        this.audio.onerror = null;
        this.audio.pause();
        this.audio.currentTime = 0;
      } catch {
        // ignore audio reset issues
      }
      this.audio = null;
    }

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
      // ignore
    }
  }

  destroy(): void {
    this.stop();
    for (const url of this.blobCache.values()) {
      URL.revokeObjectURL(url);
    }
    this.blobCache.clear();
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

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
