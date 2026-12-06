#include "Flight.h"
#include "Tft.h"
#include "Art.h"
#include "Tile.h"
#include "Missions.h"
#include "StudioClient.h"
#include <Preferences.h>
#include <WiFi.h>
#include <atomic>
#include <esp_wifi.h>
#include <esp_system.h>
#include <math.h>
#include <string.h>

// ---------------------------------------------------------------------------
// ILMUplay Handheld (ESP32-S3 + 320x240 ILI9341 SPI TFT)
// Full feature & visual parity with ILMUplay Go on the phone:
//   - Direct HTTPS connection to Connected Studio (https://ilmuplay.vercel.app)
//   - 6-digit numeric pairing (0-9) + automatic trusted deviceToken reconnect
//   - Exact 5-mission order (m1..m5) + gated seams + on-device code validator
//   - Two-way progress reset sync with Studio
//   - Rich 320x240 TFT graphics: Kelantan sky, parallax wind/motes, billowing
//     kite tether, spinning coins + bursts, storm clouds & flapping birds,
//     shield/boost bars, hearts, tailwind banner, and zero-clipping UI screens
// ---------------------------------------------------------------------------

constexpr int W = 320, H = 240, TILE = 16;

// Built-in Wi-Fi credentials (auto-connects on boot — no Serial Monitor needed)
constexpr const char* DEFAULT_WIFI_SSID = "Risikesan";
constexpr const char* DEFAULT_WIFI_PASS = "risi2605";

// RGB565 brand palette matching ILMUplay Go + Studio
constexpr uint16_t GOLD        = 0xFE46;  // #FFCA31
constexpr uint16_t CREAM       = 0xFF7A;  // #FFEED5
constexpr uint16_t ORANGE      = 0xF383;  // #F4711C
constexpr uint16_t TEAL        = 0x132A;  // #106552
constexpr uint16_t MINT        = 0x2DF4;  // #2BBFA3
constexpr uint16_t EMERALD     = 0x2E8D;  // #28D16B
constexpr uint16_t CORAL       = 0xE2AA;  // #E45552
constexpr uint16_t INK         = 0x0926;  // #082431
constexpr uint16_t CARD        = 0x118A;  // #113152
constexpr uint16_t SLOT_BG     = 0x1A0C;  // #184163
constexpr uint16_t PALE        = 0x96B7;  // #94D6BD
constexpr uint16_t CLOUD_DARK  = 0x422B;
constexpr uint16_t CLOUD_LIGHT = 0x7BF1;
constexpr uint16_t BIRD_BODY   = 0x29C7;
constexpr uint16_t BIRD_WING   = 0x51E7;
constexpr uint16_t COIN_RIM    = 0x8420;

enum class View { Cover, Guide, Pair, Flight, Pause, Bug, Complete, Finish };

View page = View::Cover;
View pairReturn = View::Cover;
Flight game{};
Preferences saved;

String studioBase;
String sessionToken;
String deviceToken;
String networkStatus;
String serialLine;
String lastCheckedDraftId;
String wifiSsid, wifiPassword;
std::atomic<unsigned int> wifiDisconnectReason{0};
uint32_t nextWifiAttempt = 0;
constexpr uint32_t wifiRetryMs = 15000;

char pairCode[7] = "000000";
int digit = 0;
int currentMission = 0;
int bestScore = 0;
bool newBestAchieved = false;
int centreX = 2048, centreY = 2048, signX = 1, signY = 1;
bool swapAxes = false, dirtyAll = true, waitingInput = false;
bool bugOpenedInStudio = false;
bool studioOnline = false;
bool confirmResetArmed = false;
uint8_t fixedMask = 0;
int repairedWave[5] = {60, 157, 254, 351, 448};

unsigned long nextSync = 0;
unsigned long nextHeartbeat = 0;
uint32_t nextTick = 0, lastDraw = 0;
bool redrawHUD = true;

// ---------------------------------------------------------------------------
// Hardware button debouncer (exact board pins: A=1, B=2, STICK=6)
// ---------------------------------------------------------------------------

struct Button {
  int pin;
  bool raw = false, held = false, edge = false;
  uint32_t count = 0;
  uint32_t changed = 0;
  void sample(uint32_t now) {
    bool value = digitalRead(pin) == LOW;
    if (value != raw) { raw = value; changed = now; }
    if (raw != held && now - changed >= 21) {
      held = raw;
      if (held) { edge = true; ++count; }
    }
  }
  bool take() { bool e = edge; edge = false; return e; }
};
Button a{1}, b{2}, stick{6};
portMUX_TYPE buttonLock = portMUX_INITIALIZER_UNLOCKED;
bool buttonTaskRunning = false;

void sampleButtons(uint32_t now) {
  a.sample(now);
  b.sample(now);
  stick.sample(now);
}

void buttonTask(void*) {
  for (;;) {
    const uint32_t now = millis();
    portENTER_CRITICAL(&buttonLock);
    sampleButtons(now);
    portEXIT_CRITICAL(&buttonLock);
    vTaskDelay(max(TickType_t(1), pdMS_TO_TICKS(5)));
  }
}

// ---------------------------------------------------------------------------
// Dirty-tile tracking (Tile rasterizer lives in Tile.h)
// ---------------------------------------------------------------------------

bool redraw[15][20]{}, old[15][20]{};

void mark(int x, int y, int w, int h) {
  const int j0 = max(0, y) / 16, j1 = (min(H, y + h) + 15) / 16;
  const int i0 = max(0, x) / 16, i1 = (min(W, x + w) + 15) / 16;
  for (int j = j0; j < j1; ++j)
    for (int i = i0; i < i1; ++i)
      redraw[j][i] = true;
}

inline int px(float x) { return int(x / 3.0f); }
inline int py(float y) { return 31 + int(y / 3.0f); }

int nextUnfixedMission() {
  for (int i = 0; i < 5; ++i) {
    if (!(fixedMask & (1u << i))) return i + 1;
  }
  return 0;
}

int completedCount() {
  int c = 0;
  for (int i = 0; i < 5; ++i) if (fixedMask & (1u << i)) ++c;
  return c;
}

void logSerial(const String& text) {
  Serial0.println(text);
#if ARDUINO_USB_CDC_ON_BOOT
  Serial.println(text);
#endif
}

void status(const String& text) {
  networkStatus = text;
  dirtyAll = true;
  logSerial(networkStatus);
}

void select(View next) {
  if (next == View::Pair && page != View::Pair) pairReturn = page;
  page = next;
  confirmResetArmed = false;
  dirtyAll = true;
  redrawHUD = true;
  nextTick = micros();
}

// ---------------------------------------------------------------------------
// Screen & Sprite Rendering (320x240 pixel-accurate layout)
// ---------------------------------------------------------------------------

void drawPanel(Tile& t, int x, int y, int w, int h, uint16_t accent = GOLD) {
  t.roundBox(x, y, w, h, CARD);
  t.box(x + 2, y, w - 4, 3, accent);
}

void drawCommands(Tile& t, const char* words) {
  t.box(0, 214, W, 26, INK);
  t.box(0, 214, W, 1, TEAL);
  t.centerLabel(W / 2, 222, words, CREAM, 1);
}

void drawCoinSprite(Tile& t, int cx, int cy, int frame, int id) {
  const int bob = int(sinf((frame * 0.14f) + id) * 1.5f);
  const int phase = ((frame / 8) + id) % 3;
  const int rx = phase == 0 ? 5 : (phase == 1 ? 4 : 2);
  t.ellipse(cx, cy + bob, rx + 1, 6, COIN_RIM);
  t.ellipse(cx, cy + bob, rx, 5, GOLD);
  if (rx >= 3) {
    t.dot(cx - 1, cy + bob - 2, CREAM);
    t.dot(cx, cy + bob - 2, CREAM);
  } else {
    t.dot(cx, cy + bob - 1, CREAM);
  }
}

void drawStormCloud(Tile& t, int cx, int cy, int frame, int id) {
  // Multi-puff storm cloud + flickering golden lightning bolt
  t.circle(cx - 6, cy + 1, 5, CLOUD_DARK);
  t.circle(cx + 6, cy + 1, 5, CLOUD_DARK);
  t.circle(cx, cy - 3, 7, CLOUD_LIGHT);
  t.circle(cx - 4, cy - 1, 5, CLOUD_LIGHT);
  t.circle(cx + 4, cy - 1, 5, CLOUD_LIGHT);
  t.box(cx - 8, cy + 2, 16, 4, CLOUD_DARK);
  const uint16_t bolt = ((frame / 6 + id) % 2) ? GOLD : CREAM;
  t.line(cx + 1, cy + 2, cx - 2, cy + 6, bolt);
  t.line(cx - 2, cy + 6, cx + 1, cy + 6, bolt);
  t.line(cx + 1, cy + 6, cx - 1, cy + 10, bolt);
}

void drawBirdSprite(Tile& t, int cx, int cy, int frame, int id) {
  const int pose = (frame / 8 + id) % 3;
  const int wingDy = pose == 0 ? -7 : (pose == 1 ? -1 : 6);
  // Swept Malaysian bird wing silhouette + golden highlight
  t.line(cx - 2, cy, cx + 4, cy + wingDy, BIRD_WING);
  t.line(cx - 1, cy, cx + 6, cy + wingDy, BIRD_WING);
  t.line(cx, cy + 1, cx + 8, cy + wingDy + 1, BIRD_WING);
  t.line(cx + 1, cy + 1, cx + 7, cy + wingDy + 2, BIRD_BODY);
  // Streamlined body flying left toward the Wau Bulan
  t.ellipse(cx, cy + 1, 7, 3, BIRD_BODY);
  t.line(cx - 10, cy + 1, cx - 6, cy, GOLD);  // Sharp beak
  t.line(cx - 9, cy + 2, cx - 6, cy + 2, GOLD);
  t.line(cx + 6, cy + 1, cx + 11, cy - 1, BIRD_BODY);  // Forked tail
  t.line(cx + 6, cy + 2, cx + 10, cy + 3, BIRD_BODY);
  t.dot(cx - 4, cy, CREAM);  // Eye glint
}

void renderTile(Tile& t) {
  // 1. Background Kelantan sky
  for (int j = 0; j < 16; ++j) {
    const int sy = t.y + j;
    const uint16_t* row = Art::sky + sy * W + t.x;
    for (int i = 0; i < 16; ++i) {
      const uint16_t p = row[i];
      t.pix[j * 16 + i] = (page == View::Flight || page == View::Cover) ? p : darken50(p);
    }
  }

  // ==================== VIEW: COVER (Home + Flight Log) ====================
  if (page == View::Cover) {
    // Smooth dark translucent top strip (no ugly vertical cut!)
    t.tintBox(0, 0, W, 22, INK);
    t.label(8, 6, "ILMUPLAY GO", GOLD, 1);

    // Live Studio / Wi-Fi status pill on top right
    const bool wifiOk = (WiFi.status() == WL_CONNECTED);
    const bool studioLive = wifiOk && studioOnline;
    const char* badgeTxt = studioLive ? "STUDIO ON" : (wifiOk ? "WIFI OK" : "WIFI OFF");
    const uint16_t badgeCol = studioLive ? EMERALD : (wifiOk ? GOLD : PALE);
    const int bw = Tile::textWidth(badgeTxt, 1) + 12;
    t.roundBox(W - bw - 6, 3, bw, 16, INK);
    t.label(W - bw, 6, badgeTxt, badgeCol, 1);

    // Subtle translucent readability card behind left title (keeps hero sky bright!)
    t.tintBox(8, 28, 188, 104, INK);
    t.label(14, 33, "KELANTAN, MALAYSIA", GOLD, 1);
    t.label(14, 49, "Wau", CREAM, 3);
    t.label(14, 83, "Adventure", GOLD, 2);
    t.label(14, 111, "Fix bugs. Fly the sky!", CREAM, 1);

    // Crisp silk Wau Bulan hero art cleanly on right (ZERO text overlap!)
    t.image(204, 26, 110, 108, Art::hero);

    // Flight Log Card (matches phone footer: Next Mission, X/5 pips, Best Score)
    drawPanel(t, 8, 140, 304, 68, GOLD);
    const int nextM = nextUnfixedMission();
    if (nextM > 0) {
      char line1[44];
      snprintf(line1, sizeof(line1), "NEXT M%d: %s", nextM, missionSpec(nextM).title);
      t.label(16, 149, line1, GOLD, 1);
    } else {
      t.label(16, 149, "ALL 5 FIXED! FREE FLIGHT READY", EMERALD, 1);
    }

    // 5 Mission Pips + Repaired Count + Best Score
    char statsLine[24];
    snprintf(statsLine, sizeof(statsLine), "FIXED %d/5", completedCount());
    t.label(16, 168, statsLine, CREAM, 1);
    for (int i = 0; i < 5; ++i) {
      const bool done = (fixedMask & (1u << i)) != 0;
      const bool isNext = (i + 1 == nextM);
      const uint16_t col = done ? EMERALD : (isNext ? ORANGE : 0x29A7);
      t.roundBox(94 + i * 18, 167, 13, 12, col);
      char num[2] = {char('1' + i), 0};
      t.label(97 + i * 18, 168, num, done || isNext ? INK : PALE, 1);
    }
    char bestTxt[20];
    snprintf(bestTxt, sizeof(bestTxt), "BEST %d", bestScore);
    t.label(226, 168, bestTxt, GOLD, 1);

    const char* subLine = networkStatus.length()
                            ? networkStatus.c_str()
                            : (studioLive ? "Blocks + JS live via Studio" : "Press B to connect Studio");
    t.label(16, 188, subLine, PALE, 1);

    drawCommands(t, nextM > 0 ? "A PLAY MISSION   B STUDIO   SW GUIDE"
                              : "A FREE FLIGHT    B STUDIO   SW GUIDE");
    return;
  }

  // ==================== VIEW: FLIGHT (Live Gameplay) ====================
  if (page == View::Flight) {
    // 1. Parallax breeze streaks across sky (gives live sense of speed!)
    const int skyShift = int(game.distance * 0.45f);
    for (int bIdx = 0; bIdx < 3; ++bIdx) {
      const int bx = W - ((skyShift + bIdx * 113) % (W + 44)) + 16;
      const int by = 46 + bIdx * 48;
      if (by >= t.y && by < t.y + 16) {
        const int len = game.boost ? 28 : 16;
        for (int k = 0; k < len; ++k) t.blendDot(bx + k, by, CREAM);
      }
    }
    // Paddy field golden motes near horizon
    const int fieldShift = int(game.distance * 0.9f);
    for (int mIdx = 0; mIdx < 5; ++mIdx) {
      const int mx = W - ((fieldShift + mIdx * 67) % (W + 20));
      const int my = 190 + (mIdx % 3) * 7;
      if (my >= t.y && my < t.y + 16) {
        t.blendDot(mx, my, GOLD);
        t.blendDot(mx + 1, my, GOLD);
      }
    }

    // 2. Spinning Gold Coins
    for (int i = 0; i < game.coinCount; ++i) {
      const auto& o = game.coins[i];
      if (o.used) continue;
      drawCoinSprite(t, px(o.x), py(o.y), game.frame, o.id);
    }

    // 3. Coin Collection Sparkle Bursts
    for (int i = 0; i < game.sparkCount; ++i) {
      const auto& sp = game.sparks[i];
      const int sx = px(sp.x), sy = py(sp.y);
      const uint16_t sc = (sp.life > 8) ? CREAM : GOLD;
      t.dot(sx, sy, sc);
      t.dot(sx + 1, sy, sc);
      t.dot(sx, sy + 1, sc);
    }

    // 4. Hazards: Storm Clouds (even id) & Flapping Birds (odd id)
    for (int i = 0; i < game.hazardCount; ++i) {
      const auto& o = game.hazards[i];
      if (o.used) continue;
      const int hx = px(o.x) + 8, hy = py(o.y) + 8;
      if (o.id % 2 == 0) drawStormCloud(t, hx, hy, game.frame, o.id);
      else drawBirdSprite(t, hx, hy, game.frame, o.id);
    }

    // 5. Wau Bulan Kite + Billowing Curved Tether + Shield + Boost
    const int bob = int(sinf(game.bobPhase) * 2.0f);
    const int kx = px(game.x), ky = py(game.y) + bob;
    if (!game.invincible || (game.frame / 6) % 2) {
      // Billowing 3-segment curved golden kite string
      const int w1 = int(sinf(game.bobPhase - 1.0f) * 3.0f);
      const int w2 = int(sinf(game.bobPhase - 2.2f) * 4.0f);
      t.line(kx - 4, ky + 6, kx - 14, ky + 16 + w1, CREAM);
      t.line(kx - 14, ky + 16 + w1, kx - 26, ky + 27 + w2, GOLD);
      t.line(kx - 26, ky + 27 + w2, kx - 38, ky + 36, GOLD);

      // Boost speed lines behind kite
      if (game.boost) {
        t.line(kx - 20, ky - 8, kx - 34, ky - 8, GOLD);
        t.line(kx - 22, ky + 2, kx - 38, ky + 2, CREAM);
        t.line(kx - 20, ky + 11, kx - 32, ky + 11, GOLD);
      }

      // Silk Wau Bulan sprite (37x39)
      t.image(kx - 18, ky - 19, 37, 39, Art::kite);

      // Double pulsing translucent Shield aura
      if (game.shield) {
        const int sr = 21 + ((game.frame / 8) % 2);
        t.circle(kx, ky, sr, MINT, true);
        t.circle(kx, ky, sr - 2, CREAM, true);
      }
    }

    // 6. Tailwind 3-Coin Combo Banner
    if (game.tailwind > 0) {
      t.roundBox(54, 34, 212, 18, INK);
      t.frameRect(54, 34, 212, 18, GOLD);
      t.centerLabel(W / 2, 38, "TAILWIND! POWERS RECHARGED", GOLD, 1);
    }

    // 7. Brief Coral Hit Flash Border on Damage
    if (game.flash > 0 && (game.flash / 3) % 2) {
      t.box(0, 30, W, 3, CORAL);
      t.box(0, 211, W, 3, CORAL);
      t.box(0, 30, 3, 184, CORAL);
      t.box(W - 3, 30, 3, 184, CORAL);
    }

    // 8. Top HUD (y=0..30): Mission Hint + Distance + Coins + Hearts + Progress Bar
    t.box(0, 0, W, 30, INK);
    const char* goalTxt = (game.mission >= 1 && game.mission <= 5)
                            ? missionSpec(game.mission).hudHint
                            : "Free Flight (1,200m)";
    t.label(6, 5, goalTxt, game.mission ? GOLD : MINT, 1);

    char numBuf[28];
    snprintf(numBuf, sizeof(numBuf), "%4dm  C:%d", int(game.distance / 12.f), game.score);
    t.label(182, 5, numBuf, CREAM, 1);

    // 3 Heart Icons for Lives
    for (int l = 0; l < 3; ++l) {
      t.heart(278 + l * 12, 6, l < game.lives);
    }

    // Route progress bar (0..1200m)
    t.box(6, 21, 308, 4, TEAL);
    const int progW = min(308, max(2, int((game.distance / 14400.f) * 308.f)));
    t.box(6, 21, progW, 4, GOLD);

    // 9. Bottom HUD (y=214..240): Visual Shield (A) & Boost (B) Charge Bars
    t.box(0, 214, W, 26, INK);
    t.box(0, 214, W, 1, TEAL);

    // Shield bar
    t.label(6, 222, "A SHD", game.shield ? MINT : (game.shieldWait ? PALE : CREAM), 1);
    t.box(46, 223, 56, 8, SLOT_BG);
    const int shdFill = game.shield
                          ? int((game.shield / 150.f) * 54.f)
                          : int(((310 - game.shieldWait) / 310.f) * 54.f);
    t.box(47, 224, min(54, max(0, shdFill)), 6, game.shield ? CREAM : (game.shieldWait ? TEAL : MINT));

    // Boost bar
    t.label(116, 222, "B BST", game.boost ? GOLD : (game.boostWait ? PALE : CREAM), 1);
    t.box(156, 223, 56, 8, SLOT_BG);
    const int bstFill = game.boost
                          ? int((game.boost / 90.f) * 54.f)
                          : int(((225 - game.boostWait) / 225.f) * 54.f);
    t.box(157, 224, min(54, max(0, bstFill)), 6, game.boost ? CREAM : (game.boostWait ? TEAL : GOLD));

    t.label(250, 222, "SW PAUSE", PALE, 1);
    return;
  }

  // ==================== MODAL SCREENS (Guide, Pair, Bug, Complete, Pause, Finish) ====================
  if (page == View::Guide) {
    drawPanel(t, 10, 10, 300, 198, MINT);
    t.label(20, 20, "FLIGHT GUIDE", GOLD, 2);
    t.label(20, 48, "STICK : Steer your wau smoothly", CREAM, 1);
    t.label(20, 64, "A BTN : Raise Aegis Shield", MINT, 1);
    t.label(20, 80, "B BTN : Trigger Wind Boost", GOLD, 1);
    t.label(20, 96, "3 COINS IN A ROW: Tailwind refill!", CREAM, 1);
    t.label(20, 114, "BUGS  : Fix live in Studio using", PALE, 1);
    t.label(20, 128, "        Block Coding or JavaScript.", PALE, 1);

    t.roundBox(18, 148, 284, 48, INK);
    char infoLine[44];
    snprintf(infoLine, sizeof(infoLine), "Wi-Fi: %s", WiFi.status() == WL_CONNECTED ? "Connected" : "Connecting...");
    t.label(24, 155, infoLine, WiFi.status() == WL_CONNECTED ? EMERALD : GOLD, 1);
    if (confirmResetArmed) {
      t.label(24, 173, "Press SW AGAIN to reset all 5 tasks!", CORAL, 1);
    } else {
      String host = studioBase;
      host.replace("https://", "");
      host.replace("http://", "");
      if (host.length() > 32) host = host.substring(0, 32);
      String srv = String("Studio: ") + host;
      t.label(24, 173, srv.c_str(), PALE, 1);
    }
    drawCommands(t, confirmResetArmed ? "SW CONFIRM RESET   A BACK" : "A BACK   B RE-CENTER   SW RESET ALL");
  } else if (page == View::Pair) {
    drawPanel(t, 10, 10, 300, 198, GOLD);
    t.label(20, 20, "CONNECT STUDIO", GOLD, 2);

    const bool wifiOk = (WiFi.status() == WL_CONNECTED);
    String host = studioBase;
    host.replace("https://", "");
    host.replace("http://", "");
    if (host.length() > 24) host = host.substring(0, 24);
    String topInfo = wifiOk ? (String("Wi-Fi OK | ") + host) : String(wifiSsid.length() ? "Wi-Fi offline | retrying" : "Set Wi-Fi via USB");
    t.label(20, 48, topInfo.c_str(), wifiOk ? MINT : CORAL, 1);

    t.label(20, 64, wifiOk && studioOnline ? "Studio live | enter code to re-pair" : "Enter 6-digit code from Studio:", CREAM, 1);

    // 6 Large Numeric Digit Boxes (0-9)
    for (int i = 0; i < 6; ++i) {
      const int bx = 22 + i * 46;
      const bool active = (i == digit);
      t.roundBox(bx, 86, 40, 44, active ? TEAL : SLOT_BG);
      if (active) {
        t.frameRect(bx, 86, 40, 44, GOLD);
        t.centerLabel(bx + 20, 74, "^", GOLD, 1);
        t.centerLabel(bx + 20, 132, "v", GOLD, 1);
      }
      char c[2] = {pairCode[i], 0};
      t.centerLabel(bx + 20, 98, c, active ? GOLD : CREAM, 2);
    }

    t.label(20, 150, "Stick L/R: slot  |  Stick U/D: 0-9", PALE, 1);
    t.wrapLabel(20, 168, 280, networkStatus.c_str(), GOLD, 13, 2);

    drawCommands(t, "A PAIR NOW   B BACK   SW NEXT SLOT");
  } else if (page == View::Bug) {
    const MissionSpec& spec = missionSpec(currentMission);
    drawPanel(t, 10, 10, 300, 198, CORAL);

    char hdr[36];
    snprintf(hdr, sizeof(hdr), "BUG FOUND  |  MISSION 0%d", currentMission);
    t.label(20, 19, hdr, CORAL, 1);

    // Auto-scale title so even "The Invisible Collision" NEVER overflows!
    if (Tile::textWidth(spec.title, 2) <= 278) {
      t.label(20, 34, spec.title, CREAM, 2);
    } else {
      t.label(20, 36, spec.title, CREAM, 1);
      t.box(20, 49, min(280, Tile::textWidth(spec.title, 1)), 2, GOLD);
    }

    t.label(20, 60, "BUG:", CORAL, 1);
    t.wrapLabel(52, 60, 248, spec.observed, CREAM, 13, 2);

    t.label(20, 92, "GOAL:", MINT, 1);
    t.wrapLabel(60, 92, 240, spec.expected, PALE, 13, 2);

    // Live Studio Sync Panel
    t.roundBox(18, 132, 284, 66, INK);
    t.box(20, 132, 280, 2, GOLD);
    t.label(26, 140, "Open Connected Studio -> Code Lab", GOLD, 1);
    t.label(26, 154, "Fix in Block Coding or JavaScript!", CREAM, 1);
    t.wrapLabel(26, 170, 268, networkStatus.c_str(), MINT, 12, 2);

    drawCommands(t, "A STUDIO   B HOME   SW SYNC");
  } else if (page == View::Complete) {
    const int nextM = nextUnfixedMission();
    const bool allDone = (nextM == 0);
    drawPanel(t, 10, 10, 300, 198, allDone ? GOLD : EMERALD);

    if (!allDone) {
      const MissionSpec& spec = missionSpec(currentMission);
      t.label(20, 20, "BUG REPAIRED!", EMERALD, 2);
      t.label(20, 48, spec.title, GOLD, 1);
      t.wrapLabel(20, 64, 280, spec.completion, CREAM, 13, 3);

      t.roundBox(18, 122, 284, 74, INK);
      t.box(20, 122, 280, 2, GOLD);
      char nextHdr[44];
      snprintf(nextHdr, sizeof(nextHdr), "UNLOCKED: MISSION 0%d", nextM);
      t.label(26, 130, nextHdr, GOLD, 1);
      t.label(26, 147, missionSpec(nextM).title, CREAM, 1);
      t.wrapLabel(26, 164, 268, missionSpec(nextM).conceptLabel, MINT, 12, 2);

      drawCommands(t, "A NEXT MISSION   B TEST   SW HOME");
    } else {
      t.centerLabel(W / 2, 22, "ALL 5 COMPLETE!", GOLD, 2);
      t.centerLabel(W / 2, 52, "You fixed all of Wau Adventure!", EMERALD, 1);
      t.wrapLabel(22, 74, 276, "Every bug is repaired and synced with Studio! Fly free over Kelantan or redo all 5 quests.", CREAM, 14, 3);

      // 5 glowing emerald completion badges
      for (int i = 0; i < 5; ++i) {
        t.roundBox(34 + i * 52, 136, 44, 28, EMERALD);
        char tag[4];
        snprintf(tag, sizeof(tag), "M%d", i + 1);
        t.centerLabel(56 + i * 52, 145, tag, INK, 1);
      }
      t.centerLabel(W / 2, 176, confirmResetArmed ? "Press SW again to reset all 5!" : "Power Cards unlocked in Studio!", confirmResetArmed ? CORAL : PALE, 1);

      drawCommands(t, confirmResetArmed ? "SW CONFIRM REDO   A FREE FLY" : "A FREE FLIGHT   B HOME   SW REDO ALL");
    }
  } else if (page == View::Pause) {
    drawPanel(t, 10, 10, 300, 198, GOLD);
    t.label(20, 22, "FLIGHT PAUSED", GOLD, 2);
    t.label(20, 56, "Take a breath. The kite can wait.", CREAM, 1);

    t.roundBox(18, 82, 284, 78, INK);
    char l1[44], l2[44];
    snprintf(l1, sizeof(l1), "Mode: %s", currentMission ? missionSpec(currentMission).title : "Free Flight");
    snprintf(l2, sizeof(l2), "Dist: %dm   Coins: %d   Lives: %d", int(game.distance / 12.f), game.score, game.lives);
    t.label(26, 94, l1, GOLD, 1);
    t.label(26, 116, l2, CREAM, 1);
    t.label(26, 138, studioOnline ? "Studio: Connected live" : "Studio: Offline / Unpaired", studioOnline ? MINT : PALE, 1);

    drawCommands(t, "A RESUME   B HOME   SW RESTART");
  } else {
    // View::Finish (Route Complete or Flight Ended)
    drawPanel(t, 10, 10, 300, 198, game.landed ? GOLD : CORAL);
    t.label(20, 22, game.landed ? "ROUTE COMPLETE!" : "FLIGHT ENDED", game.landed ? GOLD : CORAL, 2);
    t.label(20, 54, game.landed ? "Back safely over Kelantan!" : "Watch out for birds & storm clouds!", CREAM, 1);

    t.roundBox(18, 78, 284, 96, INK);
    char dLine[40], sLine[40], bLine[40];
    snprintf(dLine, sizeof(dLine), "Distance : %d m / 1200 m", int(game.distance / 12.f));
    snprintf(sLine, sizeof(sLine), "Coins    : %d", game.score);
    snprintf(bLine, sizeof(bLine), "Best     : %d%s", bestScore, newBestAchieved ? "  NEW BEST!" : "");
    t.label(28, 92, dLine, CREAM, 1);
    t.label(28, 116, sLine, GOLD, 1);
    t.label(28, 140, bLine, newBestAchieved ? EMERALD : MINT, 1);

    drawCommands(t, "A FLY AGAIN   B HOME");
  }
}

void present() {
  if (page == View::Flight) {
    // Generous dirty bounds so no sprite, tether, spark, or cloud ever ghosts!
    for (int n = 0; n < game.coinCount; ++n) {
      const auto& o = game.coins[n];
      if (!o.used) mark(px(o.x) - 8, py(o.y) - 9, 17, 19);
    }
    for (int n = 0; n < game.sparkCount; ++n) {
      const auto& sp = game.sparks[n];
      mark(px(sp.x) - 2, py(sp.y) - 2, 6, 6);
    }
    for (int n = 0; n < game.hazardCount; ++n) {
      const auto& o = game.hazards[n];
      if (!o.used) mark(px(o.x) - 5, py(o.y) - 6, 30, 30);
    }
    // Kite + shield + billowing curved tether + boost streaks
    mark(px(game.x) - 42, py(game.y) - 26, 70, 68);

    // Parallax breeze & field motes rows (lightweight horizontal strips)
    mark(0, 44, W, 6);
    mark(0, 92, W, 6);
    mark(0, 140, W, 6);
    mark(0, 188, W, 24);

    if (game.tailwind > 0) mark(52, 32, 216, 22);
    if (game.flash > 0) {
      mark(0, 30, W, 4);
      mark(0, 210, W, 4);
      mark(0, 30, 4, 184);
      mark(W - 4, 30, 4, 184);
    }
    if (redrawHUD) {
      mark(0, 0, W, 30);
      mark(0, 214, W, 26);
      redrawHUD = false;
    }
  }

  uint8_t raw[512];
  for (int ty = 0; ty < 15; ++ty) {
    for (int tx = 0; tx < 20; ++tx) {
      const bool active = redraw[ty][tx];
      if (dirtyAll || active || old[ty][tx]) {
        Tile t;
        t.x = tx * 16;
        t.y = ty * 16;
        renderTile(t);
        for (int i = 0; i < 256; ++i) {
          raw[i * 2] = uint8_t(t.pix[i] >> 8);
          raw[i * 2 + 1] = uint8_t(t.pix[i] & 0xFF);
        }
        TFT::image(t.x, t.y, 16, 16, raw);
      }
      old[ty][tx] = active;
      redraw[ty][tx] = false;
    }
  }
  dirtyAll = false;
}

// ---------------------------------------------------------------------------
// Studio Connection, Trusted Reconnect & Two-Way Sync Logic
// ---------------------------------------------------------------------------

void markStudioOnline(bool online) {
  if (studioOnline != online) dirtyAll = true;
  studioOnline = online;
}

bool rejectedSession(int code) {
  return code == 401 || code == 403;
}

void clearSession() {
  sessionToken = "";
  saved.remove("token");
  bugOpenedInStudio = false;
  markStudioOnline(false);
}

void saveTokens(const String& sTok, const String& dTok) {
  sessionToken = sTok;
  deviceToken = dTok;
  saved.putString("token", sessionToken);
  saved.putString("devtoken", deviceToken);
}

void clearPairing() {
  clearSession();
  deviceToken = "";
  saved.remove("devtoken");
  dirtyAll = true;
}

void applyLocalReset(bool notifyStudio) {
  fixedMask = 0;
  saved.putUChar("fixed", 0);
  bugOpenedInStudio = false;
  lastCheckedDraftId = "";
  if (notifyStudio && sessionToken.length() && WiFi.status() == WL_CONNECTED) {
    int code = 0;
    Studio::sendResetProgress(studioBase, sessionToken, code);
  }
  status("Progress reset! Ready from Mission 1.");
  select(View::Cover);
}

bool ensureSessionToken() {
  if (WiFi.status() != WL_CONNECTED) {
    markStudioOnline(false);
    return false;
  }
  if (sessionToken.length() >= 20) return true;
  if (deviceToken.length() != 43) return false;

  String fresh;
  int code = 0;
  if (Studio::reconnect(studioBase, deviceToken, fresh, code)) {
    saveTokens(fresh, deviceToken);
    return true;
  }
  markStudioOnline(false);
  if (rejectedSession(code) || code == 404 || code == 410) {
    clearPairing();
    status("Studio disconnected. Enter a new code.");
  }
  return false;
}

void handleSessionFailure(int code, bool ended = false) {
  markStudioOnline(false);
  if (ended || code == 403) {
    clearPairing();
    status("Studio disconnected. Enter a new code.");
  } else if (code == 401) {
    clearSession();
    status("Studio session expired. Reconnecting...");
  }
}

void doPair() {
  for (int i = 0; i < 6; ++i) {
    if (pairCode[i] < '0' || pairCode[i] > '9') {
      status("Enter 6 digits (0-9) from Studio.");
      return;
    }
  }
  if (WiFi.status() != WL_CONNECTED) {
    status("Connect Wi-Fi first (WIFI name|pass).");
    return;
  }
  status("Pairing with Studio...");
  present();

  Studio::PairReply reply;
  int code = 0;
  if (Studio::pair(studioBase, pairCode, reply, code)) {
    saveTokens(reply.sessionToken, reply.deviceToken);
    markStudioOnline(true);
    status("Connected to Studio!");
    if (pairReturn == View::Bug && currentMission >= 1 && currentMission <= 5) {
      bugOpenedInStudio = false;
      select(View::Bug);
    } else {
      select(View::Cover);
    }
    return;
  }
  if (reply.error.length()) status(reply.error);
  else status(code >= 400 && code < 500 ? "Pairing rejected. Get a new code."
                                         : "Can't reach Studio. Try again.");
}

void heartbeatStudio() {
  if (!ensureSessionToken()) return;

  Studio::StateReply st;
  int code = 0;
  if (!Studio::pollState(studioBase, sessionToken, st, code)) {
    handleSessionFailure(code, st.sessionEnded);
    return;
  }
  if (st.sessionEnded) {
    handleSessionFailure(code, true);
    return;
  }
  markStudioOnline(true);
  if (st.resetRequested) applyLocalReset(false);
}

void syncMissionWithStudio() {
  if (WiFi.status() != WL_CONNECTED) {
    status(wifiSsid.length() ? "Wi-Fi offline. Retrying..." : "Set Wi-Fi using USB.");
    return;
  }
  if (!ensureSessionToken()) {
    if (deviceToken.length()) status("Waiting to reconnect to Studio.");
    else status("Press A to connect Studio.");
    return;
  }

  int code = 0;
  // 1. Ensure this bug brief is published to Studio
  if (!bugOpenedInStudio) {
    status("Sending mission to Studio...");
    if (Studio::openBug(studioBase, sessionToken, currentMission, code)) {
      bugOpenedInStudio = true;
      markStudioOnline(true);
      lastCheckedDraftId = "";
      status("Mission open in Studio. Waiting...");
    } else {
      handleSessionFailure(code);
      if (!rejectedSession(code)) status("Studio unreachable. Retrying...");
      return;
    }
  }

  // 2. Poll Studio for incoming code drafts or reset signals
  Studio::StateReply st;
  if (!Studio::pollState(studioBase, sessionToken, st, code) || st.sessionEnded) {
    handleSessionFailure(code, st.sessionEnded);
    if (!st.sessionEnded && !rejectedSession(code)) status("Studio unreachable. Retrying...");
    return;
  }
  markStudioOnline(true);

  if (st.resetRequested) {
    applyLocalReset(false);
    return;
  }

  if (st.hasDraft && st.draftId != lastCheckedDraftId) {
    lastCheckedDraftId = st.draftId;
    status("Testing your fix on console...");
    present();

    ValidationOut val;
    MissionCheck::validate(currentMission, st.draftSource, val);

    int repCode = 0;
    Studio::reportResult(studioBase, sessionToken, currentMission, st.draftId, val, repCode);

    if (val.passed) {
      fixedMask |= uint8_t(1u << (currentMission - 1));
      saved.putUChar("fixed", fixedMask);
      bugOpenedInStudio = false;
      status("Fix verified!");
      select(View::Complete);
    } else {
      status("Not quite yet! Check Studio feedback.");
    }
  }
}

// ---------------------------------------------------------------------------
// Joystick calibration & USB Serial provisioning
// ---------------------------------------------------------------------------

void centre() {
  long sx = 0, sy = 0;
  for (int i = 0; i < 32; ++i) {
    sx += analogRead(4);
    sy += analogRead(5);
    delay(2);
  }
  centreX = int(sx / 32);
  centreY = int(sy / 32);
}

float direction(int value, int center) {
  const int delta = value - center;
  const int sign = delta < 0 ? -1 : 1;
  const int range = max(300, delta < 0 ? center : 4095 - center);
  const int outside = max(0, abs(delta) - 105);
  return sign * min(1.f, float(outside) / max(250, range - 105));
}

void attemptWiFi(uint32_t now) {
  nextWifiAttempt = now + wifiRetryMs;
  if (!wifiSsid.length()) return;
  // Arduino's disconnect() skips attempts that have not associated yet.
  // Cancel those at the driver before writing the station configuration.
  esp_wifi_disconnect();
  delay(100);
  WiFi.begin(wifiSsid.c_str(), wifiPassword.c_str());
}

void serviceWiFi(uint32_t now, bool connected) {
  static int previous = -1;
  if (connected != previous) {
    previous = connected;
    dirtyAll = true;
    if (connected) {
      wifiDisconnectReason.store(0);
      nextHeartbeat = now + 500;
      nextSync = now + 500;
      status("Wi-Fi connected.");
    } else {
      markStudioOnline(false);
      if (wifiSsid.length()) status("Wi-Fi offline. Retrying...");
    }
  }
  if (!connected && wifiSsid.length() && int32_t(now - nextWifiAttempt) >= 0) {
    logSerial("Wi-Fi retry | disconnect reason=" + String(wifiDisconnectReason.load()));
    attemptWiFi(now);
  }
}

void provision(const String& line) {
  if (line.startsWith("WIFI ")) {
    int sep = line.indexOf('|', 5);
    if (sep < 6) { status("Use: WIFI name|password"); return; }
    const String ssid = line.substring(5, sep);
    const String pass = line.substring(sep + 1);
    if (ssid.length() > 32 || pass.length() > 64) {
      status("Wi-Fi name or password is too long.");
      return;
    }
    wifiSsid = ssid;
    wifiPassword = pass;
    saved.putString("ssid", wifiSsid);
    saved.putString("password", wifiPassword);
    markStudioOnline(false);
    attemptWiFi(millis());
    status("Connecting to Wi-Fi...");
  } else if (line == "RECONNECT") {
    if (!wifiSsid.length()) {
      status("Set Wi-Fi with WIFI name|password.");
    } else if (WiFi.status() != WL_CONNECTED) {
      attemptWiFi(millis());
      status("Retrying Wi-Fi...");
    } else {
      nextHeartbeat = millis();
      nextSync = millis();
      status("Wi-Fi connected. Checking Studio.");
    }
  } else if (line.startsWith("STUDIO ") || line.startsWith("BRIDGE ")) {
    String val = line.substring(7);
    val.trim();
    while (val.endsWith("/")) val.remove(val.length() - 1);
    const bool valid = (val.startsWith("https://") || val.startsWith("http://")) && val.length() > 10 && val.length() < 140;
    if (!valid) { status("Use: STUDIO https://ilmuplay.vercel.app"); return; }
    if (val != studioBase) {
      studioBase = val;
      saved.putString("base", studioBase);
      clearPairing();
    }
    status("Studio URL saved.");
  } else if (line.startsWith("AXIS ")) {
    int s, x, y;
    if (sscanf(line.c_str() + 5, "%d %d %d", &s, &x, &y) == 3 && (s == 0 || s == 1) && abs(x) == 1 && abs(y) == 1) {
      swapAxes = (s != 0);
      signX = x;
      signY = y;
      saved.putUChar("axis", uint8_t(s | (x < 0 ? 2 : 0) | (y < 0 ? 4 : 0)));
      status("Joystick axis saved.");
    } else status("AXIS <0|1> <1|-1> <1|-1>");
  } else if (line.startsWith("PAIR ") && line.length() == 11) {
    for (int i = 0; i < 6; ++i) pairCode[i] = line[i + 5];
    select(View::Pair);
    doPair();
  } else if (line == "CENTER") {
    centre();
    status("Joystick re-centred.");
  } else if (line == "RESET") {
    applyLocalReset(true);
  } else if (line == "FORGET") {
    clearPairing();
    status("Studio pairing cleared.");
  } else if (line == "STATUS") {
    String r = String("WiFi=") + (WiFi.status() == WL_CONNECTED ? WiFi.localIP().toString() : "offline")
               + " Studio=" + studioBase
               + " WiFiReason=" + String(wifiDisconnectReason.load())
               + " StudioLink=" + (WiFi.status() == WL_CONNECTED && studioOnline ? "live" : "offline")
               + " SavedLink=" + (deviceToken.length() ? "yes" : "no")
               + " Fixed=" + String(completedCount()) + "/5"
               + " Best=" + String(bestScore);
    logSerial(r);
  } else if (line == "INPUTS") {
    portENTER_CRITICAL(&buttonLock);
    const uint32_t pressesA = a.count, pressesB = b.count, pressesSW = stick.count;
    portEXIT_CRITICAL(&buttonLock);
    logSerial("Presses A=" + String(pressesA) + " B=" + String(pressesB) + " SW=" + String(pressesSW));
  } else {
    logSerial("Commands: WIFI, RECONNECT, STUDIO, PAIR, AXIS, CENTER, RESET, FORGET, STATUS, INPUTS");
  }
}

template <typename Port>
void receive(Port& port, String& buffer) {
  while (port.available()) {
    char ch = char(port.read());
    if (ch == '\n') {
      if (buffer.length()) provision(buffer);
      buffer = "";
    } else if (ch != '\r' && buffer.length() < 200) {
      buffer += ch;
    }
  }
}

// ---------------------------------------------------------------------------
// Flight Launcher & Main Loop
// ---------------------------------------------------------------------------

void startFlight(int mission) {
  currentMission = mission;
  bugOpenedInStudio = false;
  lastCheckedDraftId = "";
  newBestAchieved = false;
  game.start(mission, fixedMask, (fixedMask & 8) ? repairedWave : nullptr);
  select(View::Flight);
}

void finishFlight() {
  if (game.score > bestScore) {
    bestScore = game.score;
    saved.putInt("best", bestScore);
    newBestAchieved = true;
  }
  select(View::Finish);
}

void setup() {
  Serial0.begin(115200);
#if ARDUINO_USB_CDC_ON_BOOT
  Serial.begin(115200);
#endif

  TFT::init();
  saved.begin("ilmuplay", false);

  for (int pin : {1, 2, 6}) pinMode(pin, INPUT_PULLUP);
  buttonTaskRunning = xTaskCreate(buttonTask, "buttons", 2048, nullptr, 2, nullptr) == pdPASS;
  analogReadResolution(12);
  analogSetPinAttenuation(4, ADC_11db);
  analogSetPinAttenuation(5, ADC_11db);
  centre();

  uint8_t axis = saved.getUChar("axis", 0);
  swapAxes = (axis & 1) != 0;
  signX = (axis & 2) ? -1 : 1;
  signY = (axis & 4) ? -1 : 1;

  studioBase = saved.getString("base", Studio::DEFAULT_URL);
  if (!studioBase.startsWith("https://") && !studioBase.startsWith("http://")) {
    studioBase = Studio::DEFAULT_URL;
  }
  sessionToken = saved.getString("token", "");
  deviceToken = saved.getString("devtoken", "");
  fixedMask = saved.getUChar("fixed", 0) & 0x1F;
  bestScore = saved.getInt("best", 0);
  if (saved.getBytesLength("wave") == sizeof(repairedWave)) {
    saved.getBytes("wave", repairedWave, sizeof(repairedWave));
  }

  WiFi.onEvent([](arduino_event_id_t, arduino_event_info_t info) {
    const unsigned int reason = info.wifi_sta_disconnected.reason;
    if (reason != WIFI_REASON_ASSOC_LEAVE) wifiDisconnectReason.store(reason);
  }, ARDUINO_EVENT_WIFI_STA_DISCONNECTED);
  WiFi.mode(WIFI_STA);
  // Use one retry timer, including networks that were absent during boot.
  WiFi.setAutoReconnect(false);
  // Always connect using the hardcoded Wi-Fi credentials on boot
  wifiSsid = DEFAULT_WIFI_SSID;
  wifiPassword = DEFAULT_WIFI_PASS;
  attemptWiFi(millis());

  logSerial("ILMUplay Handheld booted -> " + studioBase);
  present();
}

void loop() {
  receive(Serial0, serialLine);
#if ARDUINO_USB_CDC_ON_BOOT
  static String usbLine;
  receive(Serial, usbLine);
#endif

  uint32_t now = millis();
  portENTER_CRITICAL(&buttonLock);
  if (!buttonTaskRunning) sampleButtons(now);
  const bool pa = a.take(), pb = b.take(), ps = stick.take();
  const bool heldA = a.held, heldB = b.held;
  portEXIT_CRITICAL(&buttonLock);

  const float rawX = direction(analogRead(4), centreX);
  const float rawY = direction(analogRead(5), centreY);
  const float sx = (swapAxes ? rawY : rawX) * signX;
  const float sy = (swapAxes ? rawX : rawY) * signY;

  static int lastHud = -1;
  const bool wifiNow = WiFi.status() == WL_CONNECTED;
  serviceWiFi(now, wifiNow);

  if (page == View::Cover) {
    if (pa) {
      startFlight(nextUnfixedMission());
    } else if (pb) {
      select(View::Pair);
    } else if (ps) {
      select(View::Guide);
    }
  } else if (page == View::Guide) {
    if (pa) {
      select(View::Cover);
    } else if (pb) {
      centre();
      status("Joystick re-centred!");
      select(View::Cover);
    } else if (ps) {
      if (confirmResetArmed) {
        applyLocalReset(true);
      } else {
        confirmResetArmed = true;
        dirtyAll = true;
      }
    }
  } else if (page == View::Pair) {
    if (pb) {
      select(pairReturn);
    } else if (pa) {
      doPair();
    } else if (ps) {
      digit = (digit + 1) % 6;
      dirtyAll = true;
    } else if (fabsf(sx) > .55f || fabsf(sy) > .55f) {
      if (!waitingInput) {
        waitingInput = true;
        if (fabsf(sx) > fabsf(sy)) {
          digit = (digit + (sx > 0 ? 1 : 5)) % 6;
        } else {
          int d = pairCode[digit] - '0';
          d = (d + (sy < 0 ? 1 : 9)) % 10;  // Up increments, Down decrements
          pairCode[digit] = char('0' + d);
        }
        dirtyAll = true;
      }
    } else {
      waitingInput = false;
    }
  } else if (page == View::Flight) {
    if (ps) {
      select(View::Pause);
    } else {
      uint32_t time = micros();
      int steps = 0;
      while (int32_t(time - nextTick) >= 0 && steps++ < 5) {
        game.tick(sx, sy, heldA, heldB);
        nextTick += 16667;  // Fixed 60 Hz simulation step (matches phone engine)
      }
      if (int32_t(time - nextTick) > 100000) nextTick = time;
      if (game.frame / 6 != lastHud) {
        lastHud = game.frame / 6;
        redrawHUD = true;
      }
      if (game.discovered) {
        currentMission = game.discovered;
        bugOpenedInStudio = false;
        networkStatus = deviceToken.length() ? "Sending mission to Studio..." : "Not paired yet - press A to pair.";
        nextSync = now;
        select(View::Bug);
      } else if (game.over || game.landed) {
        finishFlight();
      }
    }
  } else if (page == View::Bug) {
    if (pb) {
      select(View::Cover);
    } else if (pa) {
      select(View::Pair);
    } else {
      if (ps) nextSync = now;
      if (wifiNow && (deviceToken.length() || sessionToken.length()) &&
          int32_t(now - nextSync) >= 0) {
        syncMissionWithStudio();
        nextSync = millis() + (studioOnline ? 650 : 4000);
      }
    }
  } else if (page == View::Complete) {
    const int nextM = nextUnfixedMission();
    if (nextM > 0) {
      if (pa) startFlight(nextM);
      else if (pb) startFlight(0);  // Test the repaired game!
      else if (ps) select(View::Cover);
    } else {
      if (pa) startFlight(0);  // Free flight with all 5 mechanics fixed!
      else if (pb) select(View::Cover);
      else if (ps) {
        if (confirmResetArmed) applyLocalReset(true);
        else { confirmResetArmed = true; dirtyAll = true; }
      }
    }
  } else if (page == View::Pause) {
    if (pa) select(View::Flight);
    else if (pb) select(View::Cover);
    else if (ps) startFlight(currentMission);
  } else if (page == View::Finish) {
    if (pa) startFlight(currentMission);
    else if (pb) select(View::Cover);
  }

  if (dirtyAll || (page == View::Flight && now - lastDraw >= 33)) {
    lastDraw = now;
    present();
  }
  if (!pa && !pb && !ps && wifiNow &&
      (page == View::Cover || page == View::Pair || page == View::Guide) &&
      (deviceToken.length() || sessionToken.length()) &&
      int32_t(now - nextHeartbeat) >= 0) {
    heartbeatStudio();
    nextHeartbeat = millis() + 4000;
  }
  delay(1);
}
