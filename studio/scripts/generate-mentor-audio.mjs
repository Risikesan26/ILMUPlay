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
  m1: "Eh, hold on! Pressing UP is making your kite fly DOWN instead! Try the mini sky below to see why minus flies up, then let's fix it in Code Lab.",
  m2: "Alamak, you caught the gold coins, but your score didn't budge! Tap Grab Coin below to see how a variable updates, then fix it with Blocks or JavaScript.",
  m3: "Whoa, your kite just flew straight through the storm cloud! Test the crash gate below to spot the backwards condition, then let's repair it in Code Lab.",
  m4: "Hmm, the sky feels a bit empty, only one obstacle showed up! Try switching the loop from one to five times below, then beam the fix to your console.",
  m5: "Your shield is glowing nicely, but crashes are still costing lives! Test what the shield function returns below, then let's fix it in Code Lab.",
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
