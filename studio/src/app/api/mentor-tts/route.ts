import { MsEdgeTTS, OUTPUT_FORMAT, type ProsodyOptions } from "msedge-tts";
import { escapeXml, prepareForSpeech } from "@/lib/speech-text";

export const runtime = "nodejs";

// Malaysian / Singaporean English neural voices (warm, natural SEA accent)
// Default: en-SG-LunaNeural ("Friendly, Positive") — Microsoft Edge's closest
// native Malaysian-English neural voice (ms-MY-YasminNeural is Bahasa Melayu).
const DEFAULT_VOICE = process.env.MENTOR_TTS_VOICE || "en-SG-LunaNeural";

const ALLOWED_VOICES = new Set([
  "en-SG-LunaNeural",
  "en-SG-WayneNeural",
  "ms-MY-YasminNeural",
  "ms-MY-OsmanNeural",
  "en-GB-SoniaNeural",
  "en-US-AvaMultilingualNeural",
]);

// Subtle human prosody tweaks — keep pitch shifts tiny (±1–2Hz) so the neural
// voice stays warm and expressive without sounding artificial.
function prosodyFor(emotion: string, style: string): ProsodyOptions {
  const e = emotion.toLowerCase();
  const s = style.toLowerCase();

  if (e === "celebrating" || e === "celebrate" || e === "excited" || s === "enthusiastic") {
    return { rate: "+4%", pitch: "+2Hz" };
  }
  if (e === "happy" || e === "curious" || s === "playful") {
    return { rate: "+1%", pitch: "+1Hz" };
  }
  if (e === "thinking" || e === "reassure" || e === "concerned" || s === "calm") {
    return { rate: "-4%", pitch: "-1Hz" };
  }
  if (e === "encouraging" || e === "proud" || s === "warm") {
    return { rate: "-1%", pitch: "+0Hz" };
  }
  return { rate: "+0%", pitch: "+0Hz" };
}

// Lightweight in-memory LRU cache (up to 60 clips) so repeated hints/replays
// stream back instantly without re-synthesizing.
const MAX_CACHE = 60;
const audioCache = new Map<string, Uint8Array>();

function cacheGet(key: string): Uint8Array | undefined {
  const hit = audioCache.get(key);
  if (!hit) return undefined;
  audioCache.delete(key);
  audioCache.set(key, hit);
  return hit;
}

function cacheSet(key: string, data: Uint8Array): void {
  if (audioCache.size >= MAX_CACHE) {
    const oldest = audioCache.keys().next().value;
    if (oldest) audioCache.delete(oldest);
  }
  audioCache.set(key, data);
}

export async function POST(request: Request) {
  let body: { text?: unknown; emotion?: unknown; style?: unknown; voice?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const rawText = typeof body.text === "string" ? body.text.trim().slice(0, 700) : "";
  const spoken = prepareForSpeech(rawText);
  if (!spoken) {
    return Response.json({ error: "Text is required." }, { status: 400 });
  }

  const requestedVoice = typeof body.voice === "string" ? body.voice.trim() : "";
  const voice = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : DEFAULT_VOICE;
  const emotion = typeof body.emotion === "string" ? body.emotion.slice(0, 32) : "warm";
  const style = typeof body.style === "string" ? body.style.slice(0, 32) : "warm";
  const prosody = prosodyFor(emotion, style);

  const cacheKey = `${voice}|${prosody.rate}|${prosody.pitch}|${spoken}`;
  const cached = cacheGet(cacheKey);
  if (cached) {
    return new Response(new Uint8Array(cached), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(cached.byteLength),
        "Cache-Control": "public, max-age=86400",
        "X-Mentor-Voice": voice,
        "X-Mentor-Cache": "hit",
      },
    });
  }

  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 7000,
    synthesisTimeoutMs: 12000,
  });

  try {
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(escapeXml(spoken), prosody);

    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    const combined = Buffer.concat(chunks);
    if (combined.byteLength < 100) {
      return Response.json({ error: "Empty audio stream." }, { status: 502 });
    }

    const bytes = new Uint8Array(combined.buffer, combined.byteOffset, combined.byteLength);
    cacheSet(cacheKey, bytes);

    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=86400",
        "X-Mentor-Voice": voice,
        "X-Mentor-Cache": "miss",
      },
    });
  } catch {
    return Response.json({ error: "Neural voice temporarily unavailable." }, { status: 503 });
  } finally {
    try {
      tts.close();
    } catch {
      // ignore close errors
    }
  }
}
