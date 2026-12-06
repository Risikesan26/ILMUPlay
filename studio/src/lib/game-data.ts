import type { Game, Mission, Achievement } from "./types";

// ---------------------------------------------------------------------------
// Game catalogue. Editable by the game design lead without touching the UI.
// Every game is rooted in Malaysian culture, heritage, nature or landmarks.
// Only `available` games can be launched; the rest are coming soon.
// ---------------------------------------------------------------------------

export type GameAvailability = "available" | "coming-soon";

export const games: Game[] = [
  {
    id: "wau-adventure",
    title: "Wau Adventure",
    tagline: "Fly the traditional wau bulan over the paddy fields of Kelantan.",
    description:
      "A Malaysian kite adventure. You pilot a traditional wau bulan soaring over kampung rooftops and paddy fields, collecting shimmering coins and dodging obstacles. But watch out — the game code hides sneaky bugs that only a true debug detective can fix!",
    thumbnail: "wau",
    difficulty: "beginner",
    availability: "available",
    missionIds: [
      "mission-01",
      "mission-02",
      "mission-03",
      "mission-04",
      "mission-05",
    ],
    concepts: ["operators", "variables", "conditions", "loops", "functions"],
    accent: "primary",
  },
  {
    id: "rimba-explorer",
    title: "Rimba Explorer",
    tagline: "Trek the rainforest with orangutans, hornbills and tigers.",
    description:
      "Venture into Malaysia's ancient rainforest. Track orangutans, spot hornbills, meet the Malayan tiger, and take on challenges that protect the rimba.",
    thumbnail: "rimba",
    difficulty: "intermediate",
    availability: "coming-soon",
    missionIds: [],
    concepts: ["loops", "conditions"],
    accent: "primary",
  },
  {
    id: "penang-heritage-trail",
    title: "Penang Heritage Trail",
    tagline: "Wander George Town's shophouses, trishaws and food stalls.",
    description:
      "Stroll the heritage streets of George Town — past shophouses, trishaw rides and famous street food — solving puzzles hidden in the city's history.",
    thumbnail: "penang",
    difficulty: "beginner",
    availability: "coming-soon",
    missionIds: [],
    concepts: ["variables", "operators"],
    accent: "orange",
  },
];

export const missions: Mission[] = [
  {
    id: "mission-01",
    gameId: "wau-adventure",
    order: 1,
    title: "The Confused Kite",
    description:
      "You press UP, the wau dives DOWN! The wind isn't confused — the vertical movement code has its signs swapped.",
    objective: "Make the wau climb UP when you press UP and drop DOWN when you press DOWN.",
    programmingConcept: "operators",
    bugDescription:
      "Pressing UP makes the kite move down instead of up because the signs on speed are swapped.",
    expectedBehaviour: "UP moves the kite toward the top of the screen; DOWN moves it toward the bottom.",
    initialCode: `function applyVerticalMove(up, down, speed) {
  let dy = 0;
  let maxStep = speed;

  if (maxStep < 0) {
    maxStep = 0;
  }

  if (up && down) {
    return 0;
  }

  if (up) {
    dy = speed;
  }
  if (down) {
    dy = -speed;
  }

  return dy;
}`,

    hints: [
      { text: "On a screen, y = 0 is the top. Moving up means making y smaller, and moving down makes y bigger." },
      { text: "Look inside the if (up) and if (down) blocks. They set dy — which sign moves toward the top of the screen?" },
      { text: "Inside if (up), set dy to -speed so y shrinks upward. Inside if (down), set dy to speed so y grows downward." },
    ],
    xpReward: 50,
    difficulty: "beginner",
    prerequisites: [],

  },
  {
    id: "mission-02",
    gameId: "wau-adventure",
    order: 2,
    title: "The Missing Score",
    description:
      "Your wau glides beautifully and collects gold coins — but the score never moves. Something in the coin-collecting block is adding nothing.",
    objective: "Collect a coin and make the score increase by 1.",
    programmingConcept: "variables",
    bugDescription:
      "Collecting a coin does not increase the score because the code adds 0 instead of 1.",
    expectedBehaviour: "Every collected coin adds 1 point to the score.",
    initialCode: `function onCoinCollected(score) {
  let startingScore = score;
  if (startingScore < 0) {
    score = 0;
  }

  score += 0;

  let updatedScore = score;
  return updatedScore;
}`,

    hints: [
      { text: "A variable is like a box that remembers your total. Every coin should add something into the score box." },
      { text: "Look inside onCoinCollected for the change score block (score += 0). Adding 0 never changes a number!" },
      { text: "Change score += 0 to score += 1 so every collected coin adds 1 point." },
    ],
    xpReward: 60,
    difficulty: "beginner",
    prerequisites: ["mission-01"],

  },
  {
    id: "mission-03",
    gameId: "wau-adventure",
    order: 3,
    title: "The Invisible Collision",
    description:
      "Storm clouds and towers — your wau flies straight through them without losing a life. The collision condition is backwards.",
    objective: "Make touching an obstacle while unprotected cost 1 life.",
    programmingConcept: "conditions",
    bugDescription:
      "The kite passes through obstacles because the if condition uses !isColliding (NOT colliding).",
    expectedBehaviour: "Touching an obstacle while unprotected costs one life.",
    initialCode: `function shouldLoseLife(isColliding, shielded) {
  let hitDetected = false;
  let canTakeDamage = !shielded;

  if (!isColliding) {
    hitDetected = true;
  }

  if (hitDetected && canTakeDamage) {
    return true;
  }
  return false;
}`,

    hints: [
      { text: "The ! symbol flips true and false. Read the first if condition out loud: 'if NOT colliding…'" },
      { text: "Right now if (!isColliding) marks hitDetected = true only when you are NOT touching an obstacle!" },
      { text: "Change the condition from !isColliding to isColliding (or isColliding && !shielded) so real crashes count." },
    ],
    xpReward: 80,
    difficulty: "intermediate",
    prerequisites: ["mission-02"],

  },
  {
    id: "mission-04",
    gameId: "wau-adventure",
    order: 4,
    title: "The Lonely Obstacle",
    description:
      "One lonely obstacle floats past, and then the sky is empty! The loop that spawns the opening wave stops after just 1 pass.",
    objective: "Make the opening wave spawn exactly 5 obstacles.",
    programmingConcept: "loops",
    bugDescription:
      "Only 1 obstacle spawns at the start because the loop condition stops at i < 1 instead of i < 5.",
    expectedBehaviour: "Exactly five obstacles appear in the opening wave.",
    initialCode: `function spawnWaveObstacles() {
  let spawnedCount = 0;
  let firstSlot = 0;

  for (let i = firstSlot; i < 1; i++) {
    spawnObstacle(i);
    spawnedCount += 1;
  }

  return spawnedCount;
}`,

    hints: [
      { text: "A loop repeats its inner blocks until its counter hits the limit. How many times does this loop repeat right now?" },
      { text: "Look at the loop block: while i < 1 stops after just 1 obstacle (slot 0)." },
      { text: "Change the loop limit from 1 to 5 (i < 5) so 5 obstacles spawn in the wave." },
    ],
    xpReward: 90,
    difficulty: "intermediate",
    prerequisites: ["mission-03"],

  },
  {
    id: "mission-05",
    gameId: "wau-adventure",
    order: 5,
    title: "The Broken Shield",
    description:
      "Your shield glows brightly, yet crashes still cost a life! The shield function ignores its own answer and always returns false.",
    objective: "Make an active shield block collision damage.",
    programmingConcept: "functions",
    bugDescription:
      "The shield glows, but collisions still cost lives because canBlockDamage always returns false.",
    expectedBehaviour: "An active shield prevents collision damage; an inactive shield does not.",
    initialCode: `function canBlockDamage(shieldActive) {
  let shieldReady = shieldActive;
  let blockDamage = false;

  if (shieldReady) {
    blockDamage = true;
  }

  return false;
}`,

    hints: [
      { text: "A function sends its answer back with return. Notice how blockDamage is set to true above when shieldReady is true." },
      { text: "Look at the return block at the very bottom: return false always answers NO, ignoring the shield!" },
      { text: "Change return false to return blockDamage (or return shieldActive) so your live shield status decides." },
    ],
    xpReward: 120,
    difficulty: "advanced",
    prerequisites: ["mission-04"],

  },
];

export const achievements: Achievement[] = [
  {
    id: "first-debug",
    name: "First Debug",
    description: "Fixed your first intentional bug.",
    requirement: "Complete any 1 mission.",
    icon: "bug",
  },
  {
    id: "first-mission",
    name: "Sky Steerer",
    description: "Completed Wau Adventure Mission 01.",
    requirement: "Complete The Confused Kite.",
    icon: "compass",
  },
  {
    id: "logic-explorer",
    name: "Coin Collector",
    description: "Solved a variables challenge.",
    requirement: "Complete Mission 02: The Missing Score.",
    icon: "coin",
  },
  {
    id: "three-missions",
    name: "Trail Blazer",
    description: "Completed three missions.",
    requirement: "Complete any 3 missions.",
    icon: "flag",
  },
  {
    id: "independent-debugger",
    name: "Independent Thinker",
    description: "Completed a challenge without requesting hints.",
    requirement: "Pass any mission with 0 hints used.",
    icon: "lightbulb",
  },
  {
    id: "hint-free-solver",
    name: "Hint-Free Solver",
    description: "Solved a mission using no hints at all.",
    requirement: "Pass a mission on your first attempt, hint-free.",
    icon: "star",
  },
  {
    id: "debugging-champion",
    name: "Debugging Champion",
    description: "Completed all five initial missions.",
    requirement: "Complete all 5 Wau Adventure missions.",
    icon: "trophy",
  },
];

// ---------------------------------------------------------------------------
// Lookup helpers
// ---------------------------------------------------------------------------

export function getGame(gameId: string): Game | undefined {
  return games.find((g) => g.id === gameId);
}

export function getMission(missionId: string): Mission | undefined {
  return missions.find((m) => m.id === missionId);
}

export function getMissionsForGame(gameId: string): Mission[] {
  return missions
    .filter((m) => m.gameId === gameId)
    .sort((a, b) => a.order - b.order);
}

export const conceptLabels: Record<string, string> = {
  variables: "Variables",
  operators: "Operators",
  conditions: "Conditions",
  loops: "Loops",
  functions: "Functions",
};

export const difficultyLabels: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};
