#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
using std::max;
using std::min;

// ---------------------------------------------------------------------------
// Wau Adventure deterministic flight engine (exact parity with src/core/engine.ts
// and src/missions/missions.ts).
//
// Mission progression (identical to ILMUplay Go on phone & Connected Studio):
//   m1 (bit 0): The Confused Kite      — Operators & vertical movement
//   m2 (bit 1): The Missing Score      — Variables & coin score += 1
//   m3 (bit 2): The Invisible Collision — Conditions & obstacle hit lives
//   m4 (bit 3): The Lonely Obstacle    — Loops & 5-obstacle opening wave
//   m5 (bit 4): The Broken Shield      — Functions & shield damage blocking
//
// Gated seams: uncompleted missions run their buggy seam until fixed!
// ---------------------------------------------------------------------------

struct Flight {
  struct Object {
    float x, y, vy;
    int id;
    bool used;
  };
  struct Spark {
    float x, y, vx, vy;
    int life;
  };

  Object coins[24]{}, hazards[24]{};
  Spark sparks[18]{};
  int coinCount = 0, hazardCount = 0, sparkCount = 0;
  int coinIndex = 0, hazardIndex = 0;
  int frame = 0, score = 0, lives = 3, chain = 0;
  int flash = 0, invincible = 0, shield = 0, boost = 0;
  int shieldWait = 0, boostWait = 0, tailwind = 0;
  int m1MoveFrames = 0;
  float x = 180, y = 270, vx = 0, vy = 0;
  float distance = 0, coinClock = 0, hazardClock = 0;
  float bobPhase = 0;
  int mission = 0;       // 1..5 active mission, or 0 for Free Flight
  uint8_t fixedMask = 0; // bit (m-1) set when mission m is repaired
  int discovered = 0;    // 1..5 when active mission bug is triggered
  bool landed = false, over = false;

  bool isFixed(int m) const {
    return m >= 1 && m <= 5 && ((fixedMask & (1u << (m - 1))) != 0);
  }

  void addSparkBurst(float cx, float cy) {
    static constexpr float dirs[6][2] = {
      { 1.0f,  0.0f}, {-1.0f,  0.0f},
      { 0.5f,  0.86f}, {-0.5f,  0.86f},
      { 0.5f, -0.86f}, {-0.5f, -0.86f},
    };
    for (int i = 0; i < 6; ++i) {
      if (sparkCount >= 18) break;
      sparks[sparkCount++] = {cx, cy, dirs[i][0] * 3.8f, dirs[i][1] * 3.8f, 16};
    }
  }

  void hazard(float at, int index, int altitude = -1) {
    if (hazardCount >= 24) return;
    const float yPos = float(altitude < 0 ? 60 + (index * 97) % 420 : altitude);
    const float speedY = (index % 2 ? -1.f : 1.f) * (.28f + .06f * min(5, frame / 1800));
    hazards[hazardCount++] = {at, yPos, speedY, index, false};
  }

  void start(int challenge, uint8_t mask, const int* repairedWave = nullptr) {
    *this = Flight{};
    x = 180;
    y = 270;
    lives = 3;
    mission = challenge;
    fixedMask = mask;

    // Opening wave: buggy m4 spawns only 1 obstacle until m4 is fixed
    const bool waveWorks = isFixed(4);
    const int n = waveWorks ? 5 : 1;
    for (int i = 0; i < n; ++i) {
      const int alt = (waveWorks && repairedWave) ? repairedWave[i] : -1;
      hazard(1014.f + i * 90.f, i, alt);
    }
    hazardIndex = n + 1;
    coinClock = 92;
    hazardClock = 330.f + n * 90.f;

    // Exact match to phone: m4 discovers the lonely 1-obstacle wave immediately at run start
    if (mission == 4 && !isFixed(4)) {
      discovered = 4;
    }
  }

  bool hits(float left, float top, float size) const {
    return x + 12 > left && x - 12 < left + size && y + 12 > top && y - 12 < top + size;
  }

  static float glide(float current, float target) {
    if (current * target < 0) current = 0;
    const float v = current + (target - current) * (target == 0 ? .22f : .48f);
    return std::abs(v) < .025f ? 0 : v;
  }

  void tick(float sx, float sy, bool a, bool b) {
    if (discovered || landed || over) return;
    ++frame;
    bobPhase += 0.11f;

    // --- Mission 1 seam: vertical movement direction ---
    const float span = max(1.f, std::sqrt(sx * sx + sy * sy));
    const float verticalSign = isFixed(1) ? 5.f : -5.f;
    vx = glide(vx, 5.f * sx / span);
    vy = glide(vy, verticalSign * sy / span);
    x = max(24.f, min(528.f, x + vx));
    y = max(24.f, min(516.f, y + vy));

    if (mission == 1 && !isFixed(1) && std::abs(sy) > .26f) {
      if (++m1MoveFrames >= 8) {
        discovered = 1;
        return;
      }
    }

    // --- Shield (A) and Wind Boost (B) timers ---
    if (shieldWait > 0) --shieldWait;
    if (boostWait > 0) --boostWait;
    if (a && !shieldWait) {
      shield = 150;
      shieldWait = 310;
    }
    if (b && !boostWait) {
      boost = 90;
      boostWait = 225;
    }
    if (shield > 0) --shield;
    if (boost > 0) --boost;
    if (invincible > 0) --invincible;
    if (flash > 0) --flash;
    if (tailwind > 0) --tailwind;

    // --- World scroll & spawning ---
    const float speed = 2.45f * (1.f + min(5, frame / 1800) * .09f) * (boost ? 1.65f : 1.f);
    distance += speed;
    coinClock -= speed;
    hazardClock -= speed;

    if (coinClock <= 0 && coinCount < 24) {
      const int i = coinIndex++;
      coinClock = 92.f * (i % 4 == 3 ? 2.3f : .85f);
      const float cy = 270.f + std::sin(i / 4 * 1.53f) * 119.f + std::sin((i % 4) * .88f) * 29.f;
      coins[coinCount++] = {990.f, max(54.f, min(480.f, cy)), 0.f, i, false};
    }

    if (hazardClock <= 0) {
      hazardClock = 330.f * (1.f + .15f * std::sin(float(hazardIndex)));
      hazard(1014.f, hazardIndex);
      ++hazardIndex;
    }

    // --- Coins & Mission 2 seam (Variables: score += 1) ---
    for (int i = 0; i < coinCount; ++i) {
      auto& o = coins[i];
      o.x -= speed;
      if (o.used) continue;
      if (o.x < -22) {
        o.used = true;
        chain = 0;
      } else if (hits(o.x - 11, o.y - 11, 22)) {
        o.used = true;
        addSparkBurst(o.x, o.y);
        if (!isFixed(2)) {
          // Buggy m2 seam: score does not increase!
          if (mission == 2) {
            discovered = 2;
            return;
          }
        } else {
          ++score;
          if (++chain == 3) {
            chain = 0;
            tailwind = 130;
            shieldWait = shield;
            boostWait = boost;
          }
        }
      }
    }

    // --- Hazards & Mission 3 (Collisions) + Mission 5 (Shield) seams ---
    for (int i = 0; i < hazardCount; ++i) {
      auto& o = hazards[i];
      o.x -= speed;
      o.y += o.vy;
      if (o.y < 40 || o.y > 454) o.vy = -o.vy;
      if (o.used || invincible || !hits(o.x, o.y, 46)) continue;
      o.used = true;

      if (!isFixed(3)) {
        // Buggy m3 seam: unshielded collisions pass right through!
        if (!shield && mission == 3) {
          discovered = 3;
          return;
        }
        continue;
      }

      // m3 is fixed: collisions check shield (Mission 5 seam)
      if (shield) {
        if (isFixed(5)) {
          continue;  // Shield blocks damage properly!
        }
        // Buggy m5 seam: shield glows, but still loses a life!
        --lives;
        invincible = 90;
        flash = 20;
        if (mission == 5) {
          discovered = 5;
          return;
        }
        if (lives <= 0) {
          over = true;
          return;
        }
        continue;
      }

      // Unshielded collision with m3 fixed costs 1 life
      --lives;
      invincible = 90;
      flash = 20;
      if (lives <= 0) {
        over = true;
        return;
      }
    }

    // --- Update sparkle particles ---
    for (int i = 0; i < sparkCount;) {
      sparks[i].x += sparks[i].vx;
      sparks[i].y += sparks[i].vy;
      if (--sparks[i].life <= 0) sparks[i] = sparks[--sparkCount];
      else ++i;
    }

    // --- Cull off-screen entities ---
    for (int i = 0; i < coinCount;) {
      if (coins[i].x < -44) coins[i] = coins[--coinCount];
      else ++i;
    }
    for (int i = 0; i < hazardCount;) {
      if (hazards[i].x < -92) hazards[i] = hazards[--hazardCount];
      else ++i;
    }

    // 1,200m Kelantan flight route complete!
    if (distance >= 14400.f) landed = true;
  }
};
