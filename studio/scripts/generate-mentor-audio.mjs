/**
 * Pre-generates crisp Malaysian-English neural MP3 clips for the 5 Wau Adventure
 * mission intros so MentorLesson plays instantly with zero API latency.
 *
 * Run from `studio/`: node scripts/generate-mentor-audio.mjs
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

const VOICE = process.env.MENTOR_TTS_VOICE || "en-SG-LunaNeural";
const OUT_DIR = join(process.cwd(), "public", "audio");

const INTROS = {
  m1: "Pressing UP makes your kite dive DOWN! Test the signs below, then fix it in Code Lab.",
  m2: "You caught the coins, but your score stayed at 0! Test the block below to see why.",
  m3: "Your kite flew straight through the obstacle! Flip the condition below to see why.",
  m4: "Only one obstacle appeared in the sky! Try changing the repeat count below.",
  m5: "Your shield is glowing, yet hits still cost lives! Test what the return block sends back.",
};

function escapeXml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

mkdirSync(OUT_DIR, { recursive: true });

for (const [mission, text] of Object.entries(INTROS)) {
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 10000, synthesisTimeoutMs: 20000 });
  try {
    await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(escapeXml(text), { rate: "+1%", pitch: "+1Hz" });
    const chunks = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const buf = Buffer.concat(chunks);
    const outPath = join(OUT_DIR, `mentor-intro-${mission}.mp3`);
    writeFileSync(outPath, buf);
    console.log(`Generated ${outPath} (${(buf.length / 1024).toFixed(1)} KB) [${VOICE}]`);
  } finally {
    tts.close();
  }
}
