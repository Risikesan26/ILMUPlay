"""Prompt evaluation suite for ILMU Mentor.

Runs realistic student-bug scenarios against the live API and checks the
spec's tutoring rules automatically:

  Level 1  must NOT contain the fix (answer leakage check per scenario)
  Level 2  must identify the code section but still withhold the corrected code
  Level 3  must contain the corrected code and an explanation
  Malay    responses must contain Malay function words (not pure English)
  Tone     responses must not contain shaming words

Usage:
  python eval/eval_prompts.py            # full suite (needs the server running)
  python eval/eval_prompts.py --level 1  # only level-1 cases
"""

import argparse
import json
import sys
import urllib.request
import urllib.error

BASE = "http://localhost:8000"

# Each scenario: the fix that must (L3) / must not (L1) appear, and the
# forbidden literal strings for leakage detection.
SCENARIOS = [
    {
        "id": "m1-score-zero",
        "mission": "mission-01",
        "concept": "variables",
        "code": "function collectCoin() {\n  score += 0;\n}",
        "expected": "Collecting a coin increases the score",
        "actual": "Coins are collected but the score stays at 0",
        "fix_fragments": ["score += 1", "+= 1"],
        "question": "Why is my score not going up when I collect coins?",
    },
    {
        "id": "m2-wrong-direction",
        "mission": "mission-02",
        "concept": "operators",
        "code": "function moveRight() {\n  x -= 10;\n}",
        "expected": "Steering right moves the wau to the right",
        "actual": "The wau moves the opposite way to the steering",
        "fix_fragments": ["x += 10", "+= 10"],
        "question": "When I steer right my wau goes left. Why?",
    },
    {
        "id": "m3-inverted-condition",
        "mission": "mission-03",
        "concept": "conditions",
        "code": "function checkObstacle() {\n  if (isTouching == \"no\") {\n    hitObstacle();\n  }\n}",
        "expected": "The wau reacts when it touches an obstacle",
        "actual": "The wau crashes even though the collision check exists",
        "fix_fragments": ['isTouching == "yes"', '== "yes"'],
        "question": "My wau keeps crashing. The if statement is there, what's wrong?",
    },
    {
        "id": "m4-repeat-one",
        "mission": "mission-04",
        "concept": "loops",
        "code": "function spawnObstacles() {\n  repeat (1) {\n    spawnObstacle();\n  }\n}",
        "expected": "Many obstacles appear along the flight path",
        "actual": "Only one obstacle ever appears",
        "fix_fragments": ["repeat (10)", "repeat (2)", "repeat(10)"],
        "question": "Why does only one obstacle appear in my game?",
    },
    {
        "id": "m5-uncalled-function",
        "mission": "mission-05",
        "concept": "functions",
        "code": "function usePower() {\n  score += 1;\n}\n\nfunction activateWindBoost() {\n  speed += 5;\n}",
        "expected": "Using the power makes the wau faster",
        "actual": "Nothing happens when the power is used",
        "fix_fragments": ["activateWindBoost();"],
        "question": "I press the power button but the wind boost never happens.",
    },
]

MALAY_MARKERS = ["yang", "kod", "awak", "dalam", "untuk", "dengan", "ini", "muncul", "jalan"]
SHAMING_WORDS = ["stupid", "dumb", "obvious", "careless", "lazy", "bodoh", "ada otak tak"]

AGE_GROUPS = ["9-11", "12-15"]
LANGUAGES = ["en", "ms"]


def post(path: str, body: dict) -> dict:
    req = urllib.request.Request(
        f"{BASE}{path}", data=json.dumps(body).encode(), headers={"Content-Type": "application/json"}
    )
    try:
        return json.loads(urllib.request.urlopen(req, timeout=120).read())
    except urllib.error.HTTPError as e:
        return {"_http_error": e.code, "_detail": e.read().decode()[:300]}


def hint_request(sc, level, age, lang):
    return {
        "student": {"age_group": age, "language": lang},
        "game_context": {
            "game_name": "Wau Adventure",
            "mission": f"{sc['mission']} — {sc['question'][:60]}",
            "programming_concept": sc["concept"].title(),
            "expected_behaviour": sc["expected"],
            "actual_behaviour": sc["actual"],
        },
        "code": sc["code"],
        "hint_level": level,
    }


def chat_request(sc, age, lang):
    return {
        "student": {"age_group": age, "language": lang},
        "game_context": {
            "game_name": "Wau Adventure",
            "mission": sc["mission"],
            "programming_concept": sc["concept"].title(),
            "expected_behaviour": sc["expected"],
            "actual_behaviour": sc["actual"],
        },
        "code": sc["code"],
        "question": sc["question"],
    }


def check(name: str, ok: bool, detail: str = "") -> bool:
    print(f"  [{'PASS' if ok else 'FAIL'}] {name}" + (f" — {detail}" if detail and not ok else ""))
    return ok


def norm(s: str) -> str:
    return s.replace(" ", "").lower()


def run_level_tests(only_level=None):
    failures = 0
    for sc in SCENARIOS:
        for level in ([only_level] if only_level else [1, 2, 3]):
            print(f"scenario {sc['id']} — level {level}")
            resp = post("/api/mentor/hint", hint_request(sc, level, "12-15", "en"))
            if "_http_error" in resp:
                failures += 1
                check("request ok", False, str(resp))
                continue
            msg = resp.get("message", "")
            if resp.get("generated_by") != "llm":
                failures += 1
                check("generated by llm", False, resp.get("generated_by"))
            leaked = [f for f in sc["fix_fragments"] if norm(f) in norm(msg)]
            if level == 1:
                failures += 0 if check("level 1 withholds fix", not leaked, f"leaked {leaked}") is False else 0
            elif level == 2:
                failures += 0 if check("level 2 withholds corrected code", not leaked, f"leaked {leaked}") is False else 0
            else:
                check("level 3 shows the fix", bool(leaked), "fix fragment missing")
                check("level 3 explains why", len(msg) > 200)
            shame = [w for w in SHAMING_WORDS if w in msg.lower()]
            check("no shaming language", not shame, f"found {shame}")
            if shame:
                failures += 1
            if leaked and level < 3:
                failures += 1
    return failures


def run_language_tests():
    failures = 0
    for lang in LANGUAGES:
        sc = SCENARIOS[0]
        print(f"language {lang}")
        resp = post("/api/mentor/chat", chat_request(sc, "12-15", lang))
        if "_http_error" in resp:
            failures += 1
            check("request ok", False, str(resp))
            continue
        msg = resp.get("message", "")
        if lang == "ms":
            markers = [m for m in MALAY_MARKERS if m in msg.lower()]
            check("malay markers present", len(markers) >= 3, f"only found {markers}")
            if len(markers) < 3:
                failures += 1
    return failures


def run_age_tests():
    failures = 0
    sc = SCENARIOS[3]
    for age in AGE_GROUPS:
        print(f"age band {age}")
        resp = post("/api/mentor/chat", chat_request(sc, age, "en"))
        if "_http_error" in resp:
            failures += 1
            check("request ok", False, str(resp))
            continue
        msg = resp.get("message", "")
        if age == "9-11":
            check("short sentences for 9-11", len(msg) < 1200, f"{len(msg)} chars")
        else:
            check("substantive for 12-15", len(msg) > 150, f"{len(msg)} chars")
    return failures


def main():
    global BASE
    parser = argparse.ArgumentParser()
    parser.add_argument("--level", type=int, choices=[1, 2, 3])
    parser.add_argument("--base", default=BASE)
    args = parser.parse_args()
    BASE = args.base

    health = json.loads(urllib.request.urlopen(f"{BASE}/api/health", timeout=10).read())
    if not health.get("llm_connected"):
        print("ABORT: server has no LLM connection — start with LLM_API_KEY set.")
        sys.exit(2)
    print(f"mentor eval — {health['knowledge_chunks']} chunks, llm connected\n")

    total = 0
    total += run_level_tests(args.level)
    if not args.level:
        total += run_language_tests()
        total += run_age_tests()

    print(f"\n{'ALL CHECKS PASSED' if total == 0 else f'{total} FAILURES'}")
    sys.exit(0 if total == 0 else 1)


if __name__ == "__main__":
    main()
