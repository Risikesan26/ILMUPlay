// ---------------------------------------------------------------------------
// Shared Mission Block Guide & Live Code Diagnostics for all 5 Wau Adventure
// missions. Used by Block Coding (visual spotlight + pointer), ILMU Mentor
// chat panel, and /api/go-mentor/[action] so both the visual blocks and the
// AI/built-in mentor always agree on WHERE to adjust and WHY.
// ---------------------------------------------------------------------------

export type MissionKey = "m1" | "m2" | "m3" | "m4" | "m5";

export interface EditableBlockGuide {
  /** Matches BlockNode.id in mission-blocks.tsx */
  blockId: string;
  /** Index in mission-blocks.tsx `fields[mission]` */
  patchIndex: number;
  /** Short badge title for step chips (e.g. "UP block") */
  shortLabel: string;
  /** Enclosing container block label if nested (e.g. 'if UP button is pressed then') */
  parentLabel?: string;
  /** Human-readable block text (uses `{value}` where the white pill sits) */
  blockTemplate: string;
  /** Equivalent JS line pattern shown in JavaScript mode */
  jsTemplate: string;
  /** Default buggy value in the starter program */
  buggyValue: string;
  /** Valid values that fix this specific editable slot */
  validValues: string[];
  /** Human-friendly display labels for dropdown values */
  valueLabels?: Record<string, string>;
  /** Where to look in Block Coding */
  whereBlocks: string;
  /** Where to look in JavaScript */
  whereJs: string;
  /** Why this specific block causes the bug (depends on current value) */
  whyForValue: (currentValue: string) => string;
  /** Socratic nudge for this slot without spoiling immediately */
  nudgeForValue: (currentValue: string) => string;
}

export interface MissionGuideDef {
  missionKey: MissionKey;
  missionId: string;
  title: string;
  concept: "operators" | "variables" | "conditions" | "loops" | "functions";
  conceptLabel: string;
  bugSummary: string;
  goalSummary: string;
  /** High-level "why" for the whole mission */
  whySummary: string;
  /** Progressive Socratic hints (1 = gentle, 2 = pinpoint block, 3 = strong clue) */
  hints: {
    blocks: [string, string, string];
    text: [string, string, string];
  };
  targets: EditableBlockGuide[];
}

export interface TargetDiagnostic {
  blockId: string;
  patchIndex: number;
  shortLabel: string;
  parentLabel?: string;
  blockLabel: string;
  jsLine: string;
  currentValue: string;
  displayValue: string;
  isFixed: boolean;
  whereBlocks: string;
  whereJs: string;
  why: string;
  nudge: string;
}

export interface MissionDiagnosis {
  missionKey: MissionKey;
  title: string;
  concept: string;
  targets: TargetDiagnostic[];
  /** Editable block IDs that still have a buggy value */
  unfixedBlockIds: string[];
  /** Editable block IDs already set to a valid fix */
  fixedBlockIds: string[];
  /** True when every editable slot matches a working value */
  allTargetsFixed: boolean;
}

export function normalizeMissionKey(input?: string | null): MissionKey | null {
  if (!input) return null;
  const cleaned = input.trim().toLowerCase();
  if (cleaned === "m1" || cleaned === "mission-01" || cleaned === "1") return "m1";
  if (cleaned === "m2" || cleaned === "mission-02" || cleaned === "2") return "m2";
  if (cleaned === "m3" || cleaned === "mission-03" || cleaned === "3") return "m3";
  if (cleaned === "m4" || cleaned === "mission-04" || cleaned === "4") return "m4";
  if (cleaned === "m5" || cleaned === "mission-05" || cleaned === "5") return "m5";
  return null;
}

export const MISSION_GUIDES: Record<MissionKey, MissionGuideDef> = {
  m1: {
    missionKey: "m1",
    missionId: "mission-01",
    title: "The Confused Kite",
    concept: "operators",
    conceptLabel: "Operators & Screen Coordinates",
    bugSummary: "Pressing UP makes the kite fly down, and pressing DOWN makes it fly up.",
    goalSummary: "UP moves the kite toward the top of the screen; DOWN moves it toward the bottom.",
    whySummary:
      "On a screen, y = 0 is at the top — minus (-speed) moves UP and plus (speed) moves DOWN.",
    hints: {
      blocks: [
        "Scroll down past the top setup blocks until you see the two blue blocks for UP and DOWN — remember, y = 0 is at the top of the screen!",
        "Look inside 'if UP button is pressed' and 'if DOWN button is pressed'. Tap the white pills on the two 'set dy to' Action blocks — their + and - signs are swapped!",
        "Climbing UP means making y smaller (-speed), and dropping DOWN means making y bigger (speed (+)). Swap those two white dropdowns inside the UP and DOWN blocks!",
      ],
      text: [
        "On a computer screen, y = 0 is at the top. Look at applyVerticalMove() — which lines run when up or down is pressed?",
        "Compare the two lines inside if (up) and if (down). Right now dy = speed pushes y bigger (downward), and dy = -speed pulls y smaller (upward).",
        "Inside if (up), set dy = -speed; so the kite climbs toward 0, and inside if (down), set dy = speed; so it drops downward.",
      ],
    },
    targets: [
      {
        blockId: "set_up_dy",
        patchIndex: 0,
        shortLabel: "UP movement",
        parentLabel: "if UP button is pressed then",
        blockTemplate: "set dy to {value}",
        jsTemplate: "dy = {value}; (inside if (up))",
        buggyValue: "speed",
        validValues: ["-speed"],
        valueLabels: {
          speed: "speed (+)",
          "-speed": "-speed (-)",
          "0": "0",
        },
        whereBlocks: 'Inside "if UP button is pressed", tap the white box on "set dy to".',
        whereJs: "Inside `if (up)`, check `dy = ...;`.",
        whyForValue: (val) => {
          if (val === "-speed") return "UP is set to -speed — climbing toward y = 0.";
          if (val === "0") return "0 stops UP from moving; climbing toward y = 0 needs -speed.";
          return "Top is y = 0, so positive speed pushes DOWN instead of UP — use -speed.";
        },
        nudgeForValue: (val) =>
          val === "-speed"
            ? "UP is fixed!"
            : "Which choice makes y smaller so the kite climbs toward y = 0?",
      },
      {
        blockId: "set_down_dy",
        patchIndex: 1,
        shortLabel: "DOWN movement",
        parentLabel: "if DOWN button is pressed then",
        blockTemplate: "set dy to {value}",
        jsTemplate: "dy = {value}; (inside if (down))",
        buggyValue: "-speed",
        validValues: ["speed"],
        valueLabels: {
          speed: "speed (+)",
          "-speed": "-speed (-)",
          "0": "0",
        },
        whereBlocks: 'Inside "if DOWN button is pressed", tap the white box on "set dy to".',
        whereJs: "Inside `if (down)`, check `dy = ...;`.",
        whyForValue: (val) => {
          if (val === "speed") return "DOWN is set to speed (+) — moving downward cleanly.";
          if (val === "0") return "0 stops DOWN from moving; going down needs positive speed.";
          return "-speed pulls UP instead of DOWN — switch to positive speed.";
        },
        nudgeForValue: (val) =>
          val === "speed"
            ? "DOWN is fixed!"
            : "Which choice makes y bigger so the kite moves toward the bottom?",
      },
    ],
  },

  m2: {
    missionKey: "m2",
    missionId: "mission-02",
    title: "The Missing Score",
    concept: "variables",
    conceptLabel: "Variables & Assignment",
    bugSummary: "You collect gold coins, but the score stays stuck at 0.",
    goalSummary: "Every collected coin adds 1 point to the score.",
    whySummary: "Adding 0 leaves the score variable frozen — each coin should add 1.",
    hints: {
      blocks: [
        "Look in the middle of the stack right below the blue 'if startingScore < 0' block — find the sky-blue Action block that updates score.",
        "Tap the white number inside 'change score by [0] (coin points)'. Adding 0 keeps a number frozen at the same value!",
        "Change the white number inside 'change score by …' from 0 to 1 so every coin gives +1 point to your score.",
      ],
      text: [
        "Look inside onCoinCollected(score) for the line that updates the score variable.",
        "Check `score += 0;`. Adding 0 leaves score completely unchanged every time you pick up a coin!",
        "Change `score += 0;` to `score += 1;` so each coin adds 1 point to score.",
      ],
    },
    targets: [
      {
        blockId: "add_score",
        patchIndex: 0,
        shortLabel: "Score change",
        blockTemplate: "change score by {value} (coin points)",
        jsTemplate: "score += {value};",
        buggyValue: "0",
        validValues: ["1"],
        whereBlocks: 'Tap the white number in "change score by".',
        whereJs: "Edit the `score += ...;` line.",
        whyForValue: (val) => {
          if (val === "1") return "Score now grows by +1 per coin.";
          if (val === "0") return "Adding 0 leaves score frozen — change it to 1.";
          const num = Number(val);
          if (!Number.isNaN(num) && num < 0) return `Adding ${val} subtracts points — use 1 instead.`;
          return `Adding ${val} gives ${val} points per coin instead of 1.`;
        },
        nudgeForValue: (val) =>
          val === "1"
            ? "Score update looks great!"
            : "How many points should one coin add to score?",
      },
    ],
  },

  m3: {
    missionKey: "m3",
    missionId: "mission-03",
    title: "The Invisible Collision",
    concept: "conditions",
    conceptLabel: "Conditionals & Boolean Logic",
    bugSummary: "Your kite flies straight through obstacles without losing a life.",
    goalSummary: "Touching an obstacle while unprotected costs 1 life.",
    whySummary: "'!' (NOT) flips true/false, so real collisions are ignored instead of detected.",
    hints: {
      blocks: [
        "Look for the first blue 'if … then' block — the one wrapped around 'set hitDetected to true'. Read its white condition carefully!",
        "The white dropdown currently says 'NOT isColliding (!isColliding)'. The '!' flips true to false, so crashing actually skips 'set hitDetected to true'!",
        "Tap the white dropdown on 'if [NOT isColliding] then' and switch it to 'isColliding' (or 'isColliding AND NOT shielded') so real crashes are detected.",
      ],
      text: [
        "Look at the first `if` inside shouldLoseLife(isColliding, shielded). Read what `!isColliding` means in English.",
        "`!` means NOT — so `if (!isColliding)` marks `hitDetected = true` only when you are NOT touching an obstacle!",
        "Remove the `!` so it reads `if (isColliding)` (or `if (isColliding && !shielded)`). Notice the next `if` already checks `canTakeDamage` (`!shielded`).",
      ],
    },
    targets: [
      {
        blockId: "if_hit",
        patchIndex: 0,
        shortLabel: "Collision check",
        blockTemplate: "if {value} then",
        jsTemplate: "if ({value})",
        buggyValue: "!isColliding",
        validValues: ["isColliding", "isColliding && !shielded"],
        valueLabels: {
          "!isColliding": "NOT isColliding (!isColliding)",
          isColliding: "isColliding",
          shielded: "shielded",
          "isColliding && shielded": "isColliding AND shielded",
          "isColliding && !shielded": "isColliding AND NOT shielded",
        },
        whereBlocks: 'Tap the white dropdown in the first blue "if … then" block.',
        whereJs: "Edit the first `if (...)` condition.",
        whyForValue: (val) => {
          if (val === "isColliding" || val === "isColliding && !shielded") {
            return "Real collisions are now detected properly.";
          }
          if (val === "!isColliding") {
            return '"!" flips true/false, so real crashes are skipped — check when you ARE colliding.';
          }
          if (val === "shielded") return "That only checks the shield, not whether you hit an obstacle.";
          if (val === "isColliding && shielded") return "That only counts hits when shielded — we need unprotected hits.";
          return "The condition should be true when colliding.";
        },
        nudgeForValue: (val) =>
          val === "isColliding" || val === "isColliding && !shielded"
            ? "Collision condition looks great!"
            : "Pick the condition that is true when the kite IS colliding (and not protected).",
      },
    ],
  },

  m4: {
    missionKey: "m4",
    missionId: "mission-04",
    title: "The Lonely Obstacle",
    concept: "loops",
    conceptLabel: "Loops & Repetition",
    bugSummary: "Only 1 obstacle spawns in the sky instead of a wave of 5.",
    goalSummary: "Spawn exactly 5 obstacles in the opening wave.",
    whySummary: "Stopping at i < 1 runs the loop only once — raise it to 5 for 5 obstacles.",
    hints: {
      blocks: [
        "Find the green Loop C-block wrapped around 'spawn obstacle at slot (i)'. Check the white number that controls how many times it repeats.",
        "Right now the green block says 'repeat for i from firstSlot while i < [1]', so it stops after just 1 pass (i = 0)!",
        "Tap the white number on the green Loop block and change 1 to 5 so the loop counts 0, 1, 2, 3, 4 and spawns 5 obstacles.",
      ],
      text: [
        "Look at the `for` loop inside spawnWaveObstacles(). Which number controls how many times `spawnObstacle(i)` runs?",
        "In `for (let i = firstSlot; i < 1; i++)`, the stop condition `i < 1` only runs once (for `i = 0`).",
        "Change `i < 1` to `i < 5` so the loop repeats 5 times and spawns 5 obstacles.",
      ],
    },
    targets: [
      {
        blockId: "repeat_wave",
        patchIndex: 0,
        shortLabel: "Loop count",
        blockTemplate: "repeat for i from firstSlot while i < {value}",
        jsTemplate: "for (let i = firstSlot; i < {value}; i++)",
        buggyValue: "1",
        validValues: ["5"],
        whereBlocks: 'Tap the white number in the green "repeat while i < …" block.',
        whereJs: "Edit the `i < ...` limit in the `for` loop.",
        whyForValue: (val) => {
          if (val === "5") return "Loop runs 5 times (0–4) for a full wave.";
          const num = Number(val);
          if (val === "1") return "i < 1 stops after just 1 pass — change it to 5.";
          if (!Number.isNaN(num) && num <= 0) return `i < ${val} spawns 0 obstacles — change it to 5.`;
          return `i < ${val} spawns ${val} obstacles instead of 5.`;
        },
        nudgeForValue: (val) =>
          val === "5"
            ? "Loop count looks great!"
            : "What number should the loop stop at so it spawns 5 obstacles?",
      },
    ],
  },

  m5: {
    missionKey: "m5",
    missionId: "mission-05",
    title: "The Broken Shield",
    concept: "functions",
    conceptLabel: "Functions & Return Values",
    bugSummary: "Your shield glows, but crashing into obstacles still costs a life.",
    goalSummary: "An active shield blocks collision damage; an inactive shield does not.",
    whySummary: "Returning false always says NO — return blockDamage (or shieldActive) so the shield works.",
    hints: {
      blocks: [
        "Follow the stack all the way to the pink Return block at the very bottom. Notice how the blocks above already set 'blockDamage' to true when the shield is ready!",
        "Look at the pink block 'return [false] (block collision damage?)'. Returning a fixed 'false' ignores the shield and always tells the game NO!",
        "Tap the white dropdown on the pink 'return …' block at the bottom and switch it from 'false' to 'blockDamage' (or 'shieldActive') so it answers based on your live shield.",
      ],
      text: [
        "Read canBlockDamage(shieldActive) from top to bottom. Notice `blockDamage` gets updated when `shieldReady` is true — what does the last line actually return?",
        "`return false;` ignores both `blockDamage` and `shieldActive`, so the function ALWAYS tells the game the shield cannot block!",
        "Change `return false;` to `return blockDamage;` (or `return shieldActive;`) so the answer matches whether your shield is on.",
      ],
    },
    targets: [
      {
        blockId: "ret",
        patchIndex: 0,
        shortLabel: "Return value",
        blockTemplate: "return {value} (block collision damage?)",
        jsTemplate: "return {value};",
        buggyValue: "false",
        validValues: ["blockDamage", "shieldActive"],
        valueLabels: {
          false: "false",
          true: "true",
          shieldActive: "shieldActive",
          blockDamage: "blockDamage",
        },
        whereBlocks: 'At the bottom, tap the white dropdown on the pink "return" block.',
        whereJs: "Edit the `return ...;` line at the bottom.",
        whyForValue: (val) => {
          if (val === "blockDamage" || val === "shieldActive") return `Returning ${val} matches your live shield state.`;
          if (val === "true") return "Returning true blocks hits even with no shield — return blockDamage or shieldActive.";
          return "Returning false ignores your shield — switch to blockDamage or shieldActive.";
        },
        nudgeForValue: (val) =>
          val === "blockDamage" || val === "shieldActive"
            ? "Return value looks great!"
            : "Which variable holds the real true/false shield answer?",
      },
    ],
  },
};

/**
 * Extract the live editable values from the student's current JS source
 * (works even if comments or spacing were tweaked slightly).
 */
export function extractCurrentValues(missionKey: MissionKey, currentCode?: string): string[] {
  const guide = MISSION_GUIDES[missionKey];
  const defaults = guide.targets.map((t) => t.buggyValue);
  if (!currentCode) return defaults;
  const code = currentCode.replace(/\r\n/g, "\n");

  switch (missionKey) {
    case "m1": {
      const upMatch = code.match(/if\s*\(\s*up\s*\)\s*\{\s*dy\s*=\s*([^;\n]+);/);
      const downMatch = code.match(/if\s*\(\s*down\s*\)\s*\{\s*dy\s*=\s*([^;\n]+);/);
      return [
        upMatch ? upMatch[1].trim() : defaults[0],
        downMatch ? downMatch[1].trim() : defaults[1],
      ];
    }
    case "m2": {
      const match = code.match(/score\s*\+=\s*(-?\d+)\s*;/);
      return [match ? match[1].trim() : defaults[0]];
    }
    case "m3": {
      const match = code.match(/if\s*\(([^)\n]+)\)\s*\{\s*hitDetected\s*=\s*true/);
      return [match ? match[1].trim() : defaults[0]];
    }
    case "m4": {
      const match = code.match(/for\s*\([^;]*;\s*i\s*<\s*(-?\d+)\s*;/);
      return [match ? match[1].trim() : defaults[0]];
    }
    case "m5": {
      const match = code.match(/return\s+([^;\n]+)\s*;/);
      return [match ? match[1].trim() : defaults[0]];
    }
  }
}

/**
 * Inspect the student's current code for a mission and report exact per-block
 * diagnostics (which blocks still need fixing, where they are, and why).
 */
export function diagnoseMissionCode(
  missionInput: string | undefined | null,
  currentCode?: string,
  overrideValues?: string[] | null,
): MissionDiagnosis | null {
  const key = normalizeMissionKey(missionInput);
  if (!key) return null;
  const guide = MISSION_GUIDES[key];
  const values = overrideValues && overrideValues.length === guide.targets.length
    ? overrideValues
    : extractCurrentValues(key, currentCode);

  const targets: TargetDiagnostic[] = guide.targets.map((t, idx) => {
    const currentValue = (values[idx] ?? t.buggyValue).trim();
    const displayValue = t.valueLabels?.[currentValue] ?? currentValue;
    const isFixed = t.validValues.includes(currentValue);
    return {
      blockId: t.blockId,
      patchIndex: t.patchIndex,
      shortLabel: t.shortLabel,
      parentLabel: t.parentLabel,
      blockLabel: t.blockTemplate.replace("{value}", `[${displayValue}]`),
      jsLine: t.jsTemplate.replace("{value}", currentValue),
      currentValue,
      displayValue,
      isFixed,
      whereBlocks: t.whereBlocks,
      whereJs: t.whereJs,
      why: t.whyForValue(currentValue),
      nudge: t.nudgeForValue(currentValue),
    };
  });

  const unfixedBlockIds = targets.filter((t) => !t.isFixed).map((t) => t.blockId);
  const fixedBlockIds = targets.filter((t) => t.isFixed).map((t) => t.blockId);

  return {
    missionKey: key,
    title: guide.title,
    concept: guide.conceptLabel,
    targets,
    unfixedBlockIds,
    fixedBlockIds,
    allTargetsFixed: unfixedBlockIds.length === 0,
  };
}
