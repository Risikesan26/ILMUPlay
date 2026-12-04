#!/usr/bin/env bash
# Sample API requests for ILMU Mentor (run against localhost:8000).
# usage: bash samples/sample_requests.sh

BASE=http://localhost:8000

echo "== GET /api/health =="
curl -s $BASE/api/health; echo; echo

echo "== POST /api/mentor/chat (age 9-11, English, NaN score bug) =="
curl -s -X POST $BASE/api/mentor/chat -H "Content-Type: application/json" -d '{
  "student": {"age_group": "9-11", "language": "en"},
  "game_context": {
    "game_name": "Star Collector",
    "mission": "Collect 10 stars to win",
    "programming_concept": "Variables",
    "expected_behaviour": "Collecting a star adds 10 points to the score",
    "actual_behaviour": "Score shows NaN after collecting the first star"
  },
  "code": "let playerName = \"Ali\";\n\nfunction collectStar() {\n  score += 10;\n}\n\ncollectStar();",
  "question": "Why is my score showing NaN?"
}'; echo; echo

echo "== POST /api/mentor/hint (age 12-15, Bahasa Melayu, off-by-one loop, level 1) =="
curl -s -X POST $BASE/api/mentor/hint -H "Content-Type: application/json" -d '{
  "student": {"age_group": "12-15", "language": "ms"},
  "game_context": {
    "game_name": "Space Defenders",
    "mission": "Spawn the enemy wave",
    "programming_concept": "Loops",
    "expected_behaviour": "5 enemies spawn",
    "actual_behaviour": "Only 4 enemies appear"
  },
  "code": "for (let i = 1; i < 5; i++) {\n  spawnEnemy();\n}",
  "hint_level": 1,
  "previous_hints": []
}'; echo; echo

echo "== POST /api/mentor/hint (level 3, with previous hints) =="
curl -s -X POST $BASE/api/mentor/hint -H "Content-Type: application/json" -d '{
  "student": {"age_group": "12-15", "language": "en"},
  "game_context": {
    "game_name": "Star Collector",
    "mission": "Collect stars",
    "programming_concept": "Collision Detection",
    "expected_behaviour": "Player only collects a star when touching it",
    "actual_behaviour": "Player collects stars from across the screen"
  },
  "code": "if (player.x < star.x + star.width || player.x + player.width > star.x ||\n    player.y < star.y + star.height || player.y + player.height > star.y) {\n  collectStar();\n}",
  "hint_level": 3,
  "previous_hints": ["Re-read the section about Common collision bugs"]
}'; echo; echo

echo "== POST /api/mentor/analyze =="
curl -s -X POST $BASE/api/mentor/analyze -H "Content-Type: application/json" -d '{
  "student": {"age_group": "12-15", "language": "en"},
  "game_context": {
    "game_name": "Star Collector",
    "mission": "Collect 10 stars",
    "expected_behaviour": "Collecting a star adds 10 points",
    "actual_behaviour": "Score shows NaN"
  },
  "code": "function collectStar() {\n  score += 10;\n}\n\ncollectStar();"
}'; echo; echo

echo "== validation error example (hint_level 4) =="
curl -s -X POST $BASE/api/mentor/hint -H "Content-Type: application/json" -d '{
  "student": {"age_group": "12-15", "language": "en"},
  "game_context": {"game_name": "Star Collector"},
  "hint_level": 4
}'; echo; echo

echo "== POST /api/mentor/chat (follow-up with conversation memory) =="
curl -s -X POST $BASE/api/mentor/chat -H "Content-Type: application/json" -d '{
  "student": {"age_group": "12-15", "language": "en"},
  "game_context": {
    "game_name": "Star Collector",
    "mission": "Collect 10 stars",
    "programming_concept": "Variables",
    "expected_behaviour": "Collecting a star adds 10 points",
    "actual_behaviour": "Score shows NaN"
  },
  "code": "function collectStar() {\n  score += 10;\n}\n\ncollectStar();",
  "question": "I tried adding let score = 0; at the top but the score still shows NaN. What now?",
  "previous_hints": ["where in your code do you tell the game what score starts as?"],
  "conversation_history": [
    {"role": "student", "content": "Why is my score showing NaN?"},
    {"role": "mentor", "content": "Think about what value score has before collectStar() runs — where is it first set?"}
  ]
}'; echo
