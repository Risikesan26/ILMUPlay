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
      "On a game screen, y = 0 is at the very top and y gets bigger going down. Subtracting (-speed) climbs UP, while adding (+speed) moves DOWN — right now the signs are backwards!",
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
        whereBlocks: 'Inside the blue "if UP button is pressed then" block, tap the white box on "set dy to …".',
        whereJs: "Inside `if (up) { ... }`, check the `dy = ...;` line.",
        whyForValue: (val) => {
          if (val === "-speed") {
            return "Nice! Using -speed subtracts from y, so pressing UP climbs toward the top (y = 0).";
          }
          if (val === "0") {
            return "Setting dy to 0 means pressing UP doesn't move the kite at all. Since the top of the screen is y = 0, climbing UP needs a negative speed!";
          }
          return "Because y = 0 is at the top of the screen, positive speed (+) pushes the kite DOWN instead of UP! Changing the sign makes it climb toward the top.";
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
        whereBlocks: 'Right below it, inside "if DOWN button is pressed then", tap the white box on "set dy to …".',
        whereJs: "Inside `if (down) { ... }`, check the `dy = ...;` line.",
        whyForValue: (val) => {
          if (val === "speed") {
            return "Spot on! Positive speed (+) increases y, so pressing DOWN glides smoothly toward the bottom.";
          }
          if (val === "0") {
            return "Setting dy to 0 freezes the DOWN button. Since y gets larger toward the bottom of the screen, DOWN needs a positive value!";
          }
          return "Negative -speed pulls y smaller (upward), so pressing DOWN makes the kite climb instead of drop! Positive speed moves y downward.";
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
    whySummary:
      "A variable like score only changes when you add a real number to it. Right now the block adds 0 to score, so grabbing coins never changes the total!",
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
        whereBlocks: 'In the middle of the stack, tap the white number inside the sky-blue "change score by … (coin points)" block.',
        whereJs: "Inside `onCoinCollected(score)`, edit the `score += ...;` line.",
        whyForValue: (val) => {
          if (val === "1") {
            return "Awesome! Adding 1 updates the score variable by +1 every time your kite grabs a coin.";
          }
          if (val === "0") {
            return "Adding 0 leaves the score variable completely unchanged — like putting 0 coins into a piggy bank! Each coin needs to add 1 point.";
          }
          const num = Number(val);
          if (!Number.isNaN(num) && num < 0) {
            return `Adding ${val} actually takes points AWAY when you grab a coin! Each coin should increase your score by 1.`;
          }
          return `Adding ${val} jumps the score by ${val} per coin, but the mission expects exactly 1 point per coin.`;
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
    whySummary:
      "The ! (NOT) symbol flips true and false! Right now the condition checks if you are NOT colliding, so real crashes are ignored instead of setting hitDetected to true.",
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
        whereBlocks: 'Find the first blue "if … then" block (wrapped around "set hitDetected to true") and tap its white dropdown.',
        whereJs: "Inside `shouldLoseLife`, edit the condition in the first `if (...)` line.",
        whyForValue: (val) => {
          if (val === "isColliding" || val === "isColliding && !shielded") {
            return "Great logic! Now real collisions mark hitDetected = true, and the block below still keeps you safe when shielded.";
          }
          if (val === "!isColliding") {
            return 'The "!" (NOT) flips the answer backwards — it triggers when you are NOT colliding and ignores real crashes! We want it to trigger when you ARE colliding.';
          }
          if (val === "shielded") {
            return "Checking `shielded` only triggers when your shield is ON — it doesn't even check whether you touched an obstacle!";
          }
          if (val === "isColliding && shielded") {
            return "`isColliding AND shielded` only detects a hit when your shield IS on — the opposite of taking unprotected damage!";
          }
          return "The condition needs to be true when the kite actually collides with an obstacle (not when it is flying clear).";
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
    whySummary:
      "A loop repeats its inner blocks until the counter reaches the stop limit. Because the green loop stops at i < 1, it only runs once (i = 0) and creates just 1 obstacle!",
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
        whereBlocks: 'Find the green Loop block "repeat for i from firstSlot while i < …" and tap its white number.',
        whereJs: "Inside `spawnWaveObstacles()`, edit the `i < ...` limit in the `for` loop.",
        whyForValue: (val) => {
          if (val === "5") {
            return "Nice! Looping while i < 5 runs 5 times (slots 0, 1, 2, 3, 4) to spawn the full 5-obstacle wave.";
          }
          const num = Number(val);
          if (val === "1") {
            return "Starting at 0 and stopping at i < 1 only runs ONCE (i = 0), so only 1 lonely obstacle spawns! We need 5 obstacles in the wave.";
          }
          if (!Number.isNaN(num) && num <= 0) {
            return `With i < ${val}, the loop runs 0 times — the sky will be completely empty! We need 5 obstacles.`;
          }
          return `With i < ${val}, the loop spawns ${val} obstacles instead of the 5 obstacles the opening wave needs.`;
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
    whySummary:
      "The blocks above already set blockDamage to true when shieldReady is true — but the pink Return block at the very bottom ignores it and always sends back false!",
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
        whereBlocks: 'At the very bottom of the stack, tap the white dropdown on the pink "return … (block collision damage?)" block.',
        whereJs: "At the bottom of `canBlockDamage`, edit the `return ...;` line.",
        whyForValue: (val) => {
          if (val === "blockDamage" || val === "shieldActive") {
            return `Spot on! Returning ${val} sends back true when your shield is ON and false when it's OFF.`;
          }
          if (val === "true") {
            return "Returning a fixed `true` blocks hits EVEN when your shield is OFF (invincible cheat)! Return the live variable that matches your shield state instead.";
          }
          return "The blocks above already set `blockDamage` to true when your shield is active, but returning a fixed `false` throws that answer away and says NO every time!";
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
