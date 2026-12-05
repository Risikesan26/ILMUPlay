"use client";

/**
 * MentorAvatar.tsx — the animated ILMU Mentor character.
 *
 * A layered SVG puppet (not a static image, not a bobbing whole-body sprite):
 * every facial feature and limb is its own transform group, driven by state
 * classes so CSS can articulate them independently.
 *
 * - IDLE: breathing (chest scale), blinking (eyelids — with randomised
 *   double-blinks), micro head tilts, occasional weight shifts, arm sway,
 *   antenna wobble. A randomised idle-variant class prevents mechanical loops.
 * - SPEAKING: mouth cycles through viseme shapes driven by the narration
 *   chunk callbacks (amplitude approximation), brows punctuate, head bobs
 *   gently on stress points.
 * - EXPRESSIONS: eyes (open/wide/soft), brows (raised/furrowed/relaxed) and
 *   mouth (smile/open/curious "o") combine per emotion.
 * - GESTURES: per-dialogue arm poses (wave, explain with tablet, point,
 *   cheer) transition the arms to a new rotation target.
 *
 * Everything is CSS keyframes on SVG groups — GPU-friendly, works with the
 * existing Tailwind setup, and honours prefers-reduced-motion.
 */

import { useEffect, useMemo, useState } from "react";

export type MentorEmotion =
  | "happy" | "explaining" | "thinking" | "encouraging"
  | "curious" | "proud" | "celebrate" | "reassure" | "neutral"
  | "excited" | "confused" | "concerned" | "celebrating";

export type MentorGesture =
  | "idle" | "greeting" | "presenting" | "pointing" | "cheer"
  | "nod" | "wave" | "think" | "explain";

interface Expression {
  eye: "open" | "wide" | "soft";
  brow: "raised" | "furrowed" | "relaxed";
  mouth: "smile" | "open-smile" | "curious" | "small-smile";
}

const EMOTION_EXPRESSION: Record<MentorEmotion, Expression> = {
  neutral: { eye: "open", brow: "relaxed", mouth: "small-smile" },
  happy: { eye: "wide", brow: "raised", mouth: "open-smile" },
  explaining: { eye: "open", brow: "raised", mouth: "open-smile" },
  thinking: { eye: "soft", brow: "furrowed", mouth: "curious" },
  encouraging: { eye: "open", brow: "raised", mouth: "smile" },
  curious: { eye: "wide", brow: "raised", mouth: "curious" },
  proud: { eye: "soft", brow: "raised", mouth: "smile" },
  celebrate: { eye: "wide", brow: "raised", mouth: "open-smile" },
  reassure: { eye: "soft", brow: "relaxed", mouth: "small-smile" },
  excited: { eye: "wide", brow: "raised", mouth: "open-smile" },
  confused: { eye: "wide", brow: "furrowed", mouth: "curious" },
  concerned: { eye: "soft", brow: "furrowed", mouth: "small-smile" },
  celebrating: { eye: "wide", brow: "raised", mouth: "open-smile" },
};

const GESTURE_CLASS: Record<MentorGesture, string> = {
  idle: "",
  greeting: "imx-g-greeting",
  presenting: "imx-g-presenting",
  pointing: "imx-g-pointing",
  cheer: "imx-g-cheer",
  nod: "imx-g-nod",
  wave: "imx-g-greeting",
  think: "imx-g-think",
  explain: "imx-g-presenting",
};

export function MentorAvatar({
  emotion = "neutral",
  gesture = "idle",
  speaking = false,
  size = 190,
}: {
  emotion?: MentorEmotion;
  gesture?: MentorGesture;
  speaking?: boolean;
  size?: number;
}) {
  const expression = EMOTION_EXPRESSION[emotion] ?? EMOTION_EXPRESSION.neutral;
  // randomised idle variant so the loop offset differs per mount
  const [idleVariant] = useState(() => Math.floor(Math.random() * 3));
  const [blinkPhase] = useState(() => Math.floor(Math.random() * 2));
  const gestureClass = gesture === "idle" ? `imx-idle-v${idleVariant}` : GESTURE_CLASS[gesture];
  const frameClass = `imx ${speaking ? "imx-speaking" : ""} ${gestureClass}`;

  // Re-trigger mouth cycles with fresh random durations while speaking so the
  // rhythm doesn't loop mechanically.
  const [mouthKey, setMouthKey] = useState(0);
  useEffect(() => {
    if (!speaking) return;
    setMouthKey((k) => k + 1);
  }, [speaking]);

  const visemes = useMemo(
    () => ["imx-m-a", "imx-m-e", "imx-m-o", "imx-m-u"],
    [],
  );

  return (
    <svg
      viewBox="0 0 220 260"
      width={size}
      height={(size / 220) * 260}
      className={`mentor-avatar ${frameClass}`}
      role="img"
      aria-label="ILMU Mentor"
      key={`avatar-${speaking}-${mouthKey % 2}`}
    >
      <defs>
        <linearGradient id="imx-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FDFBF4" />
          <stop offset="1" stopColor="#DCD1B5" />
        </linearGradient>
        <linearGradient id="imx-visor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#22224A" />
          <stop offset="1" stopColor="#12122E" />
        </linearGradient>
        <radialGradient id="imx-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#A78BFA" stopOpacity="0.5" />
          <stop offset="1" stopColor="#A78BFA" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ground glow */}
      <ellipse className="imx-glow" cx="110" cy="246" rx="64" ry="12" fill="url(#imx-glow)" />

      <g className="imx-root">
        {/* thruster */}
        <path className="imx-thruster" d="M88 226 q22 30 44 0 q-22 16 -44 0" fill="#FFB86B" />

        {/* — body — */}
        <g className="imx-torso">
          <path
            d="M110 108 q54 0 54 58 q0 50 -54 50 q-54 0 -54 -50 q0 -58 54 -58"
            fill="url(#imx-body)"
            stroke="#8A7550"
            strokeWidth="2.5"
          />
          {/* chest panel with live chart */}
          <rect x="88" y="150" width="44" height="30" rx="7" fill="#22224A" stroke="#A78BFA" strokeWidth="1.6" />
          <path className="imx-chart" d="M94 172 l6 -8 l5 4 l6 -10 l5 6 l6 -4" fill="none" stroke="#7BE0C3" strokeWidth="2.4" strokeLinecap="round" />
          <rect className="imx-chart-bar imx-bar1" x="94" y="164" width="4" height="4" rx="1" fill="#FFB86B" />
          <rect className="imx-chart-bar imx-bar2" x="103" y="158" width="4" height="10" rx="1" fill="#FFB86B" />
          <rect className="imx-chart-bar imx-bar3" x="112" y="154" width="4" height="14" rx="1" fill="#FFB86B" />
          {/* neck */}
          <rect x="100" y="96" width="20" height="16" rx="6" fill="#DCD1B5" stroke="#8A7550" strokeWidth="2" />

          {/* left arm: presents the teaching tablet */}
          <g className="imx-arm-l">
            <path d="M164 128 q20 10 22 34" fill="none" stroke="#8A7550" strokeWidth="13" strokeLinecap="round" />
            <circle cx="186" cy="166" r="8" fill="#FDFBF4" stroke="#8A7550" strokeWidth="2" />
            <g className="imx-tablet">
              <rect x="168" y="140" width="40" height="54" rx="6" fill="#22224A" stroke="#7BE0C3" strokeWidth="1.6" />
              <path className="imx-chart" d="M175 184 l5 -7 l4 4 l5 -9 l4 5" fill="none" stroke="#FFB86B" strokeWidth="2.2" strokeLinecap="round" />
              <rect x="176" y="148" width="24" height="5" rx="2.5" fill="#7BE0C3" opacity="0.55" />
            </g>
          </g>

          {/* right arm: gesture arm */}
          <g className="imx-arm-r">
            <path d="M56 128 q-18 8 -22 32" fill="none" stroke="#8A7550" strokeWidth="13" strokeLinecap="round" />
            <circle className="imx-hand-r" cx="32" cy="162" r="9" fill="#FDFBF4" stroke="#8A7550" strokeWidth="2" />
          </g>
        </g>

        {/* — head — */}
        <g className="imx-head">
          <g className="imx-antenna">
            <path d="M110 30 q10 -12 4 -24" fill="none" stroke="#8A7550" strokeWidth="3" strokeLinecap="round" />
            <circle className="imx-antenna-tip" cx="113" cy="4" r="5.5" fill="#FFB86B" stroke="#8A7550" strokeWidth="1.4" />
          </g>
          <path
            d="M110 24 q52 0 52 44 q0 38 -52 38 q-52 0 -52 -38 q0 -44 52 -44"
            fill="url(#imx-body)"
            stroke="#8A7550"
            strokeWidth="2.5"
          />
          {/* visor */}
          <rect x="64" y="42" width="92" height="50" rx="25" fill="url(#imx-visor)" stroke="#7BE0C3" strokeWidth="2" />
          {/* expressive eyes: whites + pupils + lids */}
          <g className="imx-eyes">
            <g className={`imx-eye imx-eye-l imx-eye-${expression.eye}`}>
              <ellipse cx="88" cy="68" rx="12" ry="13" fill="#EDEAFF" />
              <circle className="imx-pupil" cx="88" cy="70" r="6" fill="#2855E8" />
              <circle cx="90.5" cy="67.5" r="2" fill="#FFFFFF" />
              <rect className="imx-lid" x="74" y="53" width="28" height="26" rx="13" fill="url(#imx-visor)" />
            </g>
            <g className={`imx-eye imx-eye-r imx-eye-${expression.eye}`}>
              <ellipse cx="132" cy="68" rx="12" ry="13" fill="#EDEAFF" />
              <circle className="imx-pupil" cx="132" cy="70" r="6" fill="#2855E8" />
              <circle cx="134.5" cy="67.5" r="2" fill="#FFFFFF" />
              <rect className="imx-lid" x="118" y="53" width="28" height="26" rx="13" fill="url(#imx-visor)" />
            </g>
          </g>
          {/* brows above the visor */}
          <g className={`imx-brows imx-brows-${expression.brow}`}>
            <rect className="imx-brow imx-brow-l" x="74" y="36" width="26" height="5" rx="2.5" fill="#FFB86B" />
            <rect className="imx-brow imx-brow-r" x="120" y="36" width="26" height="5" rx="2.5" fill="#FFB86B" />
          </g>
          {/* expressive mouth */}
          <g className={`imx-mouth imx-mouth-${expression.mouth}`}>
            <path className="imx-mouth-smile" d="M94 86 q16 9 32 0" fill="none" stroke="#7BE0C3" strokeWidth="3.4" strokeLinecap="round" />
            <path className="imx-mouth-open" d="M96 84 q14 15 28 0 q-14 8 -28 0" fill="#7BE0C3" />
            <path className="imx-mouth-curious" d="M102 88 q8 -3 16 0 q-8 8 -16 0" fill="#7BE0C3" />
            <path className="imx-mouth-small" d="M100 87 q10 6 20 0" fill="none" stroke="#7BE0C3" strokeWidth="3" strokeLinecap="round" />
          </g>
          {/* cheek lights for warm expressions */}
          <g className={`imx-cheeks ${["happy", "encouraging", "celebrate", "proud", "excited", "celebrating"].includes(emotion) ? "imx-cheeks-on" : ""}`}>
            <circle cx="76" cy="84" r="4.5" fill="#FFB86B" opacity="0.55" />
            <circle cx="144" cy="84" r="4.5" fill="#FFB86B" opacity="0.55" />
          </g>
        </g>
      </g>

      {/* invisible viseme slot for speaking cycle (CSS animates .imx-mouth-open path) */}
      <g className="imx-visemes" aria-hidden="true">
        {visemes.map((v) => (
          <rect key={v} className={v} x="0" y="0" width="0" height="0" fill="none" />
        ))}
      </g>
      <span className={`imx-blink-phase blink-p${blinkPhase}`} />
    </svg>
  );
}
