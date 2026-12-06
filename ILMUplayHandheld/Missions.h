#pragma once
#include <Arduino.h>
#include <ctype.h>
#include <string.h>

// ---------------------------------------------------------------------------
// Exact Wau Adventure mission metadata & on-device validator for ESP32-S3.
// Matches src/missions/missions.ts + studio/src/app/(shell)/connect/mission-blocks.tsx
// byte-for-byte so Studio's Block Coding, JavaScript, Mentor, and Concept Cards
// behave identically to ILMUplay Go on the phone!
// ---------------------------------------------------------------------------

struct MissionSpec {
  const char* id;            // "m1" .. "m5"
  const char* bugKey;        // "wau-adventure:m1" .. "wau-adventure:m5"
  const char* title;
  const char* concept;
  const char* hudHint;       // Short HUD goal shown during flight
  const char* objective;
  const char* observed;
  const char* expected;
  const char* completion;
  const char* starter;
};

struct ValidationOut {
  bool passed = false;
  int passedTests = 0;
  int totalTests = 1;
  String feedback;
};

inline constexpr MissionSpec MISSIONS[5] = {
  {
    "m1",
    "wau-adventure:m1",
    "The Confused Kite",
    "Arithmetic operators and directional movement",
    "Climb up or down",
    "Understand positive and negative movement in a screen coordinate system.",
    "The kite moves the opposite way from the direction you press.",
    "UP moves the kite toward the top of the screen. DOWN moves it toward the bottom.",
    "Screens measure y downwards: minus flies UP and plus flies DOWN!",
    "// Runs every frame to decide vertical movement.\n"
    "// up and down are true when those buttons are pressed.\n"
    "function applyVerticalMove(up, down, speed) {\n"
    "  let dy = 0;\n"
    "  let maxStep = speed;\n"
    "\n"
    "  if (maxStep < 0) {\n"
    "    maxStep = 0;\n"
    "  }\n"
    "\n"
    "  // Pressing both up and down at once cancels out movement.\n"
    "  if (up && down) {\n"
    "    return 0;\n"
    "  }\n"
    "\n"
    "  if (up) {\n"
    "    dy = speed;\n"
    "  }\n"
    "  if (down) {\n"
    "    dy = -speed;\n"
    "  }\n"
    "\n"
    "  return dy;\n"
    "}"
  },
  {
    "m2",
    "wau-adventure:m2",
    "The Missing Score",
    "Variables and assignment",
    "Collect a gold coin",
    "Understand how variables store information and how their values change.",
    "You collected a coin, but the score stayed the same.",
    "Collecting a coin adds 1 to the score. Collecting three coins adds 3.",
    "Your score variable now adds +1 every time you catch a coin!",
    "// Runs every time the kite touches a coin.\n"
    "// score holds the points collected so far.\n"
    "function onCoinCollected(score) {\n"
    "  let startingScore = score;\n"
    "  if (startingScore < 0) {\n"
    "    score = 0;\n"
    "  }\n"
    "\n"
    "  // Update the player's coin score when a coin is picked up.\n"
    "  score += 0;\n"
    "\n"
    "  let updatedScore = score;\n"
    "  return updatedScore;\n"
    "}"
  },
  {
    "m3",
    "wau-adventure:m3",
    "The Invisible Collision",
    "Conditional statements and Boolean logic",
    "Hit obstacle (no shield)",
    "Understand conditions and logical negation.",
    "You hit an obstacle, but your lives did not change.",
    "Touching an obstacle while unprotected costs one life.",
    "Removed the backwards ! check so real collisions now register!",
    "// Runs when the kite touches an obstacle.\n"
    "// isColliding: is the kite touching it right now?\n"
    "// shielded: is the shield protecting the kite?\n"
    "function shouldLoseLife(isColliding, shielded) {\n"
    "  let hitDetected = false;\n"
    "  let canTakeDamage = !shielded;\n"
    "\n"
    "  if (!isColliding) {\n"
    "    hitDetected = true;\n"
    "  }\n"
    "\n"
    "  if (hitDetected && canTakeDamage) {\n"
    "    return true;\n"
    "  }\n"
    "  return false;\n"
    "}"
  },
  {
    "m4",
    "wau-adventure:m4",
    "The Lonely Obstacle",
    "Loops",
    "Check opening wave",
    "Understand how loops repeat instructions.",
    "The sky feels empty - only one obstacle shows up.",
    "Exactly five obstacles appear in the opening wave.",
    "Your loop now repeats 5 times to summon the full opening wave!",
    "// Runs once when the game starts.\n"
    "// Each loop pass places one obstacle in the sky.\n"
    "function spawnWaveObstacles() {\n"
    "  let spawnedCount = 0;\n"
    "  let firstSlot = 0;\n"
    "\n"
    "  for (let i = firstSlot; i < 1; i++) {\n"
    "    spawnObstacle(i);\n"
    "    spawnedCount += 1;\n"
    "  }\n"
    "\n"
    "  return spawnedCount;\n"
    "}"
  },
  {
    "m5",
    "wau-adventure:m5",
    "The Broken Shield",
    "Functions and return values",
    "Shield (A) + hit hazard",
    "Understand function parameters, return values and reusable logic.",
    "The shield glows, but collisions still cost lives.",
    "An active shield prevents collision damage.",
    "Returning shieldActive lets your Aegis shield protect the kite!",
    "// The engine asks this before every collision.\n"
    "// shieldActive: is the shield glowing right now?\n"
    "function canBlockDamage(shieldActive) {\n"
    "  let shieldReady = shieldActive;\n"
    "  let blockDamage = false;\n"
    "\n"
    "  if (shieldReady) {\n"
    "    blockDamage = true;\n"
    "  }\n"
    "\n"
    "  // Bug: this ignores blockDamage and always returns false.\n"
    "  return false;\n"
    "}"
  }
};

inline const MissionSpec& missionSpec(int m) {
  const int idx = (m >= 1 && m <= 5) ? (m - 1) : 0;
  return MISSIONS[idx];
}

// ---------------------------------------------------------------------------
// Lightweight on-device JS source sanitizer + mission solution validator
// ---------------------------------------------------------------------------

namespace MissionCheck {

inline String stripCommentsAndCompact(const String& src) {
  String out;
  out.reserve(src.length());
  bool inLine = false, inBlock = false, inStr = false;
  char quote = 0;
  for (size_t i = 0; i < src.length(); ++i) {
    char c = src[i];
    char n = (i + 1 < src.length()) ? src[i + 1] : '\0';
    if (inLine) {
      if (c == '\n') { inLine = false; out += ' '; }
      continue;
    }
    if (inBlock) {
      if (c == '*' && n == '/') { inBlock = false; ++i; out += ' '; }
      continue;
    }
    if (inStr) {
      out += c;
      if (c == '\\' && i + 1 < src.length()) { out += src[++i]; continue; }
      if (c == quote) inStr = false;
      continue;
    }
    if (c == '/' && n == '/') { inLine = true; ++i; continue; }
    if (c == '/' && n == '*') { inBlock = true; ++i; continue; }
    if (c == '\'' || c == '"') { inStr = true; quote = c; out += c; continue; }
    if (c == '\r' || c == '\n' || c == '\t') c = ' ';
    if (c == ' ' && out.length() > 0 && out[out.length() - 1] == ' ') continue;
    out += c;
  }
  out.trim();
  return out;
}

inline String noSpaces(const String& s) {
  String out;
  out.reserve(s.length());
  for (size_t i = 0; i < s.length(); ++i) {
    if (s[i] != ' ') out += s[i];
  }
  return out;
}

inline bool balancedDelims(const String& s) {
  int braces = 0, parens = 0;
  for (size_t i = 0; i < s.length(); ++i) {
    if (s[i] == '{') ++braces;
    else if (s[i] == '}') { if (--braces < 0) return false; }
    else if (s[i] == '(') ++parens;
    else if (s[i] == ')') { if (--parens < 0) return false; }
  }
  return braces == 0 && parens == 0;
}

// Extract body of `if (<cond>) { ... }` (or single statement) from spaceless string
inline String extractIfBlock(const String& compact, const String& cond) {
  const String needle = "if(" + cond + ")";
  int pos = compact.indexOf(needle);
  if (pos < 0) return "";
  int start = pos + needle.length();
  if (start >= (int)compact.length()) return "";
  if (compact[start] == '{') {
    int depth = 0;
    for (int i = start; i < (int)compact.length(); ++i) {
      if (compact[i] == '{') ++depth;
      else if (compact[i] == '}') {
        if (--depth == 0) return compact.substring(start + 1, i);
      }
    }
    return "";
  }
  int semi = compact.indexOf(';', start);
  return semi > start ? compact.substring(start, semi + 1) : compact.substring(start);
}

inline bool hasTokenExactNumber(const String& ns, const String& prefix) {
  int pos = 0;
  while ((pos = ns.indexOf(prefix, pos)) >= 0) {
    const int after = pos + prefix.length();
    if (after >= (int)ns.length() || !isdigit(uint8_t(ns[after]))) return true;
    pos = after;
  }
  return false;
}

inline bool validate(int mission, const String& source, ValidationOut& out) {
  const String clean = stripCommentsAndCompact(source);
  const String ns = noSpaces(clean);

  if (clean.length() < 12 || !balancedDelims(clean)) {
    out = {false, 0, 1, "Check your syntax - braces or parentheses don't match."};
    return false;
  }

  // --- Mission 1: applyVerticalMove(up, down, speed) ---
  if (mission == 1) {
    out.totalTests = 7;
    if (ns.indexOf("functionapplyVerticalMove(") < 0) {
      out = {false, 0, 7, "Keep the applyVerticalMove(up, down, speed) function name."};
      return false;
    }
    String upBlock = extractIfBlock(ns, "up");
    if (upBlock.isEmpty()) upBlock = extractIfBlock(ns, "up===true");
    if (upBlock.isEmpty()) upBlock = extractIfBlock(ns, "up==true");

    String downBlock = extractIfBlock(ns, "down");
    if (downBlock.isEmpty()) downBlock = extractIfBlock(ns, "down===true");
    if (downBlock.isEmpty()) downBlock = extractIfBlock(ns, "down==true");

    const bool upFixed =
      upBlock.indexOf("dy=-speed") >= 0 ||
      upBlock.indexOf("dy-=speed") >= 0 ||
      upBlock.indexOf("dy=0-speed") >= 0 ||
      upBlock.indexOf("return-speed") >= 0 ||
      upBlock.indexOf("dy=-maxStep") >= 0 ||
      upBlock.indexOf("dy-=maxStep") >= 0 ||
      upBlock.indexOf("dy=0-maxStep") >= 0 ||
      upBlock.indexOf("return-maxStep") >= 0;

    const bool downFixed =
      (downBlock.indexOf("dy=speed") >= 0 ||
       downBlock.indexOf("dy+=speed") >= 0 ||
       downBlock.indexOf("dy=+speed") >= 0 ||
       downBlock.indexOf("returnspeed") >= 0 ||
       downBlock.indexOf("dy=maxStep") >= 0 ||
       downBlock.indexOf("dy+=maxStep") >= 0 ||
       downBlock.indexOf("dy=+maxStep") >= 0 ||
       downBlock.indexOf("returnmaxStep") >= 0) &&
      downBlock.indexOf("dy=-speed") < 0 &&
      downBlock.indexOf("dy-=speed") < 0 &&
      downBlock.indexOf("dy=-maxStep") < 0 &&
      downBlock.indexOf("dy-=maxStep") < 0;

    int passed = 3;  // neutral + horizontal + bounds
    if (upFixed) passed += 2;
    if (downFixed) passed += 2;

    if (upFixed && downFixed) {
      out = {true, 7, 7, "Nice! UP moves the kite up (-speed) and DOWN moves it down (+speed)."};
      return true;
    }
    if (!upFixed && !downFixed) {
      out = {false, passed, 7, "Both directions are still reversed - UP needs -speed and DOWN needs speed."};
      return false;
    }
    if (!upFixed) {
      out = {false, passed, 7, "UP still moves the wrong way - set dy to -speed when up is pressed."};
      return false;
    }
    out = {false, passed, 7, "DOWN still moves the wrong way - set dy to speed when down is pressed."};
    return false;
  }

  // --- Mission 2: onCoinCollected(score) ---
  if (mission == 2) {
    out.totalTests = 3;
    if (ns.indexOf("functiononCoinCollected(") < 0) {
      out = {false, 0, 3, "Keep the onCoinCollected(score) function name."};
      return false;
    }
    const bool addsZero = hasTokenExactNumber(ns, "score+=0") || hasTokenExactNumber(ns, "score=score+0");
    const bool addsOne =
      hasTokenExactNumber(ns, "score+=1") ||
      hasTokenExactNumber(ns, "score=score+1") ||
      hasTokenExactNumber(ns, "score=1+score") ||
      ns.indexOf("score++") >= 0 ||
      ns.indexOf("++score") >= 0 ||
      hasTokenExactNumber(ns, "updatedScore=score+1") ||
      hasTokenExactNumber(ns, "updatedScore=1+score") ||
      hasTokenExactNumber(ns, "updatedScore+=1") ||
      hasTokenExactNumber(ns, "returnscore+1") ||
      ns.indexOf("return1+score") >= 0;

    if (addsOne) {
      out = {true, 3, 3, "Awesome! Every collected coin now adds +1 to your score."};
      return true;
    }
    if (addsZero) {
      out = {false, 1, 3, "score += 0 keeps the score stuck at 0 - add 1 instead!"};
      return false;
    }
    out = {false, 1, 3, "Each coin should add exactly 1 to score (score += 1;)."};
    return false;
  }

  // --- Mission 3: shouldLoseLife(isColliding, shielded) ---
  if (mission == 3) {
    out.totalTests = 8;
    if (ns.indexOf("functionshouldLoseLife(") < 0) {
      out = {false, 0, 8, "Keep the shouldLoseLife(isColliding, shielded) function name."};
      return false;
    }
    if (ns.indexOf("if(!isColliding)") >= 0) {
      out = {false, 2, 8, "if (!isColliding) triggers when NOT touching! Remove the ! before isColliding."};
      return false;
    }
    if (ns.indexOf("if(shielded)") >= 0 || ns.indexOf("if(isColliding&&shielded)") >= 0 || ns.indexOf("if(shielded&&isColliding)") >= 0) {
      out = {false, 3, 8, "Lose a life when colliding and NOT shielded (isColliding && !shielded)."};
      return false;
    }
    const bool hasDirectReturn =
      ns.indexOf("returnisColliding&&!shielded") >= 0 ||
      ns.indexOf("return!shielded&&isColliding") >= 0;
    const bool hasCombinedIf =
      (ns.indexOf("if(isColliding&&!shielded)") >= 0 ||
       ns.indexOf("if(!shielded&&isColliding)") >= 0 ||
       (ns.indexOf("canTakeDamage=!shielded") >= 0 &&
        (ns.indexOf("if(isColliding&&canTakeDamage)") >= 0 ||
         ns.indexOf("if(canTakeDamage&&isColliding)") >= 0))) &&
      ns.indexOf("returntrue") >= 0;
    const bool hasStarterFixed =
      (ns.indexOf("if(isColliding)") >= 0 ||
       ns.indexOf("if(isColliding===true)") >= 0 ||
       ns.indexOf("if(isColliding==true)") >= 0) &&
      ns.indexOf("canTakeDamage=!shielded") >= 0 &&
      (ns.indexOf("if(hitDetected&&canTakeDamage)") >= 0 ||
       ns.indexOf("if(canTakeDamage&&hitDetected)") >= 0);

    if (hasDirectReturn || hasCombinedIf || hasStarterFixed) {
      out = {true, 8, 8, "Spot on! Unprotected collisions now cost 1 life while shielded hits stay safe."};
      return true;
    }
    out = {false, 3, 8, "Check both conditions: lose a life only when isColliding && !shielded."};
    return false;
  }

  // --- Mission 4: spawnWaveObstacles() ---
  if (mission == 4) {
    out.totalTests = 4;
    if (ns.indexOf("functionspawnWaveObstacles(") < 0) {
      out = {false, 0, 4, "Keep the spawnWaveObstacles() function name."};
      return false;
    }
    if (ns.indexOf("spawnObstacle(") < 0) {
      out = {false, 0, 4, "Call spawnObstacle(i) inside your loop to place obstacles."};
      return false;
    }
    const bool oneBasedFive =
      (hasTokenExactNumber(ns, "i=1") || hasTokenExactNumber(ns, "firstSlot=1")) &&
      hasTokenExactNumber(ns, "i<=5");
    const bool exactFiveLoop =
      hasTokenExactNumber(ns, "i<5") ||
      hasTokenExactNumber(ns, "i<=4") ||
      hasTokenExactNumber(ns, "i!==5") ||
      hasTokenExactNumber(ns, "i!=5") ||
      ns.indexOf("5>i;") >= 0 ||
      ns.indexOf("5>i)") >= 0 ||
      oneBasedFive;

    // Also allow 5 explicit calls
    int callCount = 0;
    for (int pos = 0; (pos = ns.indexOf("spawnObstacle(", pos)) >= 0; pos += 14) ++callCount;

    if (exactFiveLoop || callCount == 5) {
      out = {true, 4, 4, "Loop fixed! Your opening wave now spawns all 5 obstacles."};
      return true;
    }
    if (ns.indexOf("i<1;") >= 0) {
      out = {false, 1, 4, "Your loop stops at i < 1 (only 1 obstacle). Change the limit to 5!"};
      return false;
    }
    out = {false, 1, 4, "The opening wave needs exactly 5 obstacles (repeat 5 times: i < 5)."};
    return false;
  }

  // --- Mission 5: canBlockDamage(shieldActive) ---
  if (mission == 5) {
    out.totalTests = 4;
    if (ns.indexOf("functioncanBlockDamage(") < 0) {
      out = {false, 0, 4, "Keep the canBlockDamage(shieldActive) function name."};
      return false;
    }
    const bool invertedShield =
      ns.indexOf("return!shieldActive") >= 0 ||
      ns.indexOf("return!shieldReady") >= 0 ||
      ns.indexOf("return!blockDamage") >= 0;
    if (invertedShield) {
      out = {false, 0, 4, "That reverses the shield! Return shieldActive (without !) so an active shield blocks hits."};
      return false;
    }
    const bool conditionalReturnTrue =
      (ns.indexOf("if(shieldActive)returntrue") >= 0 ||
       ns.indexOf("if(shieldActive){returntrue") >= 0 ||
       ns.indexOf("if(shieldActive===true)returntrue") >= 0 ||
       ns.indexOf("if(shieldActive===true){returntrue") >= 0 ||
       (ns.indexOf("shieldReady=shieldActive") >= 0 &&
        (ns.indexOf("if(shieldReady)returntrue") >= 0 ||
         ns.indexOf("if(shieldReady){returntrue") >= 0)));

    const bool fixed =
      ns.indexOf("returnshieldActive") >= 0 ||
      ns.indexOf("returnBoolean(shieldActive)") >= 0 ||
      ns.indexOf("return!!shieldActive") >= 0 ||
      (ns.indexOf("returnblockDamage") >= 0 &&
       (ns.indexOf("if(shieldReady)") >= 0 || ns.indexOf("if(shieldActive)") >= 0) &&
       ns.indexOf("blockDamage=true") >= 0) ||
      (ns.indexOf("returnshieldReady") >= 0 && ns.indexOf("shieldReady=shieldActive") >= 0) ||
      (conditionalReturnTrue && ns.indexOf("returnfalse") >= 0);

    if (fixed) {
      out = {true, 4, 4, "Aegis online! Your shield now blocks damage only while active."};
      return true;
    }
    if (ns.indexOf("returnfalse") >= 0) {
      out = {false, 2, 4, "Returning false always ignores the shield! Return shieldActive instead."};
      return false;
    }
    if (ns.indexOf("returntrue") >= 0) {
      out = {false, 2, 4, "Returning true always blocks hits even when the shield is OFF! Return shieldActive."};
      return false;
    }
    out = {false, 1, 4, "Return shieldActive so the game knows whether your shield is glowing."};
    return false;
  }

  out = {false, 0, 1, "Unknown mission."};
  return false;
}

}  // namespace MissionCheck
