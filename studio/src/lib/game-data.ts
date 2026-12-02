import type { Game, Mission, Achievement } from "./types";

// ---------------------------------------------------------------------------
// Game catalogue. Editable by the game design lead without touching the UI.
// ---------------------------------------------------------------------------

export const games: Game[] = [
  {
    id: "wau-adventure",
    title: "Wau Adventure",
    tagline: "Fly the traditional wau, collect coins, dodge obstacles!",
    description:
      "A Malaysian-inspired kite adventure. You control a traditional wau bulan soaring over paddy fields and kampung rooftops, collecting shimmering coins and dodging obstacles. But watch out — the game code hides sneaky bugs that only a true debug detective can fix!",
    thumbnail: "wau",
    difficulty: "beginner",
    missionIds: [
      "mission-01",
      "mission-02",
      "mission-03",
      "mission-04",
      "mission-05",
    ],
    concepts: ["variables", "operators", "conditions", "loops", "functions"],
    accent: "primary",
  },
];

export const missions: Mission[] = [
  {
    id: "mission-01",
    gameId: "wau-adventure",
    order: 1,
    title: "The Missing Point",
    description:
      "Your wau glides beautifully and collects coins — but the score board never moves. Something in the coin-collecting code is quietly eating your points.",
    objective: "Collect a coin and make the score increase by 1.",
    programmingConcept: "variables",
    bugDescription:
      "Collecting a coin does not increase the score. The code adds 0 instead of 1.",
    expectedBehaviour: "Every collected coin adds 1 point to the score.",
    initialCode: `function collectCoin() {
    score += 0;
}`,
    initialIr: {
      functions: [
        {
          name: "collectCoin",
          params: [],
          body: [{ kind: "assign", target: "score", op: "+=", value: 0 }],
        },
      ],
    },
    hints: [
      { text: "Play the game and collect a coin. Watch the score closely — what number does it show?" },
      { text: "Look inside the collectCoin function. Which line changes the score variable?" },
      { text: "Adding zero keeps a number exactly the same. What should the wau add to the score each time?" },
    ],
    xpReward: 50,
    difficulty: "beginner",
    prerequisites: [],
    validationRules: [
      {
        id: "m1-score-increment",
        description: "collectCoin increases the score by 1",
        check: "irStatementMatches",
        functionName: "collectCoin",
        statementIndex: 0,
        expected: { kind: "assign", target: "score", op: "+=", value: 1 },
      },
    ],
  },
  {
    id: "mission-02",
    gameId: "wau-adventure",
    order: 2,
    title: "Wrong Direction",
    description:
      "You tilt left, the wau dives right! The wind isn't confused — the movement code is using the wrong sign.",
    objective: "Make the wau move in the same direction you steer.",
    programmingConcept: "operators",
    bugDescription:
      "The character moves in the opposite direction because the movement code subtracts instead of adds.",
    expectedBehaviour: "Pressing left moves the wau left, pressing right moves it right.",
    initialCode: `function moveRight() {
    x -= 10;
}`,
    initialIr: {
      functions: [
        {
          name: "moveRight",
          params: [],
          body: [{ kind: "assign", target: "x", op: "-=", value: 10 }],
        },
      ],
    },
    hints: [
      { text: "Steer the wau and watch which way it actually moves. Is it mirroring you?" },
      { text: "Open the moveRight function. What does the -= operator do to x?" },
      { text: "Moving right should grow x. Which operator makes a number bigger?" },
    ],
    xpReward: 60,
    difficulty: "beginner",
    prerequisites: ["mission-01"],
    validationRules: [
      {
        id: "m2-move-operator",
        description: "moveRight increases x by 10",
        check: "irStatementMatches",
        functionName: "moveRight",
        statementIndex: 0,
        expected: { kind: "assign", target: "x", op: "+=", value: 10 },
      },
    ],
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
    if (isTouching == "no") {
        hitObstacle();
    }
}`,
    initialIr: {
      functions: [
        {
          name: "checkObstacle",
          params: [],
          body: [
            {
              kind: "if",
              conditions: [
                { left: "isTouching", comparison: "==", right: "no" },
              ],
              then: [{ kind: "call", name: "hitObstacle" }],
            },
          ],
        },
      ],
    },
    hints: [
      { text: "Fly into an obstacle on purpose. Does the game react at all?" },
      { text: "Read the if condition inside checkObstacle. When is isTouching equal to \"no\" — before or after a crash?" },
      { text: "A collision means the wau IS touching. Compare isTouching to \"yes\" instead." },
    ],
    xpReward: 80,
    difficulty: "intermediate",
    prerequisites: ["mission-02"],
    validationRules: [
      {
        id: "m3-condition-right-value",
        description: "The condition compares isTouching to \"yes\"",
        check: "codeContains",
        text: 'isTouching == "yes"',
      },
      {
        id: "m3-condition-not-old",
        description: "The old broken condition is removed",
        check: "codeNotContains",
        text: 'isTouching == "no"',
      },
    ],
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
    repeat (1) {
        spawnObstacle();
    }
}`,
    initialIr: {
      functions: [
        {
          name: "spawnObstacles",
          params: [],
          body: [
            {
              kind: "repeat",
              times: 1,
              body: [{ kind: "call", name: "spawnObstacle" }],
            },
          ],
        },
      ],
    },
    hints: [
      { text: "Play the game. How many obstacles appear before the sky goes empty?" },
      { text: "Look at the repeat block inside spawnObstacles. What number controls how many times it repeats?" },
      { text: "To keep obstacles coming, repeat needs more than one turn. Try a larger number like 10." },
    ],
    xpReward: 90,
    difficulty: "intermediate",
    prerequisites: ["mission-03"],
    validationRules: [
      {
        id: "m4-repeat-count",
        description: "The repeat loop runs more than once",
        check: "irStatementMatches",
        functionName: "spawnObstacles",
        statementIndex: 0,
        expected: { kind: "repeat", minTimes: 2 },
      },
    ],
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
    speed += 5;
}

function usePower() {
    score += 1;
}`,
    initialIr: {
      functions: [
        {
          name: "activateWindBoost",
          params: [],
          body: [{ kind: "assign", target: "speed", op: "+=", value: 5 }],
        },
        {
          name: "usePower",
          params: [],
          body: [{ kind: "assign", target: "score", op: "+=", value: 1 }],
        },
      ],
    },
    hints: [
      { text: "Trigger the special power in the game. What happens — anything at all?" },
      { text: "There are two functions here. activateWindBoost has the boost… but is anyone calling it?" },
      { text: "Inside usePower, add a call to activateWindBoost() so the boost actually runs." },
    ],
    xpReward: 120,
    difficulty: "advanced",
    prerequisites: ["mission-04"],
    validationRules: [
      {
        id: "m5-call-boost",
        description: "usePower calls activateWindBoost",
        check: "codeContains",
        text: "activateWindBoost()",
      },
      {
        id: "m5-call-in-right-function",
        description: "The call lives inside usePower, not outside",
        check: "irStatementMatches",
        functionName: "usePower",
        statementIndex: 1,
        expected: { kind: "call", name: "activateWindBoost" },
      },
    ],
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
    name: "Coin Collector",
    description: "Completed Wau Adventure Mission 01.",
    requirement: "Complete The Missing Point.",
    icon: "coin",
  },
  {
    id: "logic-explorer",
    name: "Logic Explorer",
    description: "Solved an operators challenge.",
    requirement: "Complete Mission 02: Wrong Direction.",
    icon: "compass",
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
