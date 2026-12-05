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
    title: "Wrong Direction",
    description:
      "You tilt left, the wau dives right! The wind isn't confused — the movement code is using the wrong sign.",
    objective: "Make the wau move in the same direction you steer.",
    programmingConcept: "operators",
    bugDescription:
      "The character moves in the opposite direction because the movement code subtracts instead of adds.",
    expectedBehaviour: "Pressing left moves the wau left, pressing right moves it right.",
    initialCode: `function moveRight() {
    let step = 10;
    if (step > 0) {
        x -= 10;
    }
    return x;
}`,

    hints: [
      { text: "Steer the wau and watch which way it actually moves. Is it mirroring you?" },
      { text: "Open the moveRight function. What does the -= operator do to x?" },
      { text: "Moving right should grow x. Which operator makes a number bigger?" },
    ],
    xpReward: 50,
    difficulty: "beginner",
    prerequisites: [],

  },
  {
    id: "mission-02",
    gameId: "wau-adventure",
    order: 2,
    title: "The Missing Point",
    description:
      "Your wau glides beautifully and collects coins — but the score board never moves. Something in the coin-collecting code is quietly eating your points.",
    objective: "Collect a coin and make the score increase by 1.",
    programmingConcept: "variables",
    bugDescription:
      "Collecting a coin does not increase the score. The code adds 0 instead of 1.",
    expectedBehaviour: "Every collected coin adds 1 point to the score.",
    initialCode: `function collectCoin() {
    let startingScore = score;
    if (startingScore < 0) {
        score = 0;
    }

    score += 0;

    return score;
}`,

    hints: [
      { text: "Play the game and collect a coin. Watch the score closely — what number does it show?" },
      { text: "Look inside the collectCoin function. Which line changes the score variable?" },
      { text: "Adding zero keeps a number exactly the same. What should the wau add to the score each time?" },
    ],
    xpReward: 60,
    difficulty: "beginner",
    prerequisites: ["mission-01"],

  },
  {
    id: "mission-03",
    gameId: "wau-adventure",
    order: 3,
    title: "The Invisible Barrier",
    description:
      "Mountains, towers, even the giant durian cart — your wau flies straight through them all. The collision check is letting everything pass.",
    objective: "Make obstacles actually block the wau on collision.",
    programmingConcept: "conditions",
    bugDescription:
      "The character passes through obstacles because the collision condition is wrong: it only triggers when the wau and the obstacle are NOT touching.",
    expectedBehaviour: "When the wau touches an obstacle, the collision is detected.",
    initialCode: `function checkObstacle() {
    let hitDetected = false;
    if (isTouching == "no") {
        hitDetected = true;
    }
    if (hitDetected) {
        hitObstacle();
    }
}`,

    hints: [
      { text: "Fly into an obstacle on purpose. Does the game react at all?" },
      { text: "Read the if condition inside checkObstacle. When is isTouching equal to \"no\" — before or after a crash?" },
      { text: "A collision means the wau IS touching. Compare isTouching to \"yes\" instead." },
    ],
    xpReward: 80,
    difficulty: "intermediate",
    prerequisites: ["mission-02"],

  },
  {
    id: "mission-04",
    gameId: "wau-adventure",
    order: 4,
    title: "Missing Obstacles",
    description:
      "One obstacle floats past, and then… nothing. The sky is empty forever. The code that should keep obstacles coming only ever makes one.",
    objective: "Make obstacles keep respawning so the game stays challenging.",
    programmingConcept: "loops",
    bugDescription:
      "Obstacles do not respawn because the repetition loop is set to run only once.",
    expectedBehaviour: "Obstacles continuously respawn as old ones leave the screen.",
    initialCode: `function spawnObstacles() {
    let spawned = 0;
    repeat (1) {
        spawnObstacle();
        spawned += 1;
    }
    return spawned;
}`,

    hints: [
      { text: "Play the game. How many obstacles appear before the sky goes empty?" },
      { text: "Look at the repeat block inside spawnObstacles. What number controls how many times it repeats?" },
      { text: "To keep obstacles coming, repeat needs more than one turn. Try a larger number like 10." },
    ],
    xpReward: 90,
    difficulty: "intermediate",
    prerequisites: ["mission-03"],

  },
  {
    id: "mission-05",
    gameId: "wau-adventure",
    order: 5,
    title: "Broken Special Power",
    description:
      "You found the legendary Wind Boost — but nothing happens when you use it. The power function exists… it just never gets called.",
    objective: "Fix the special power so it activates when used.",
    programmingConcept: "functions",
    bugDescription:
      "The special ability does not work: the usePower function never calls the activateWindBoost function.",
    expectedBehaviour: "Using the special power triggers the Wind Boost effect.",
    initialCode: `function activateWindBoost() {
    let boostAmount = 5;
    speed += boostAmount;
    return speed;
}

function usePower() {
    let bonusPoints = 1;
    score += bonusPoints;
    return score;
}`,

    hints: [
      { text: "Trigger the special power in the game. What happens — anything at all?" },
      { text: "There are two functions here. activateWindBoost has the boost… but is anyone calling it?" },
      { text: "Inside usePower, add a call to activateWindBoost() so the boost actually runs." },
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
    requirement: "Complete Wrong Direction.",
    icon: "compass",
  },
  {
    id: "logic-explorer",
    name: "Coin Collector",
    description: "Solved a variables challenge.",
    requirement: "Complete Mission 02: The Missing Point.",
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
