#pragma once
#include <Arduino.h>
#include <algorithm>
#include <string.h>
#include "Art.h"

using std::max;
using std::min;

// ---------------------------------------------------------------------------
// 16x16 RGB565 Tile Rasterizer for 320x240 ILI9341 TFT display.
// Kept in a header so Arduino's .ino auto-prototype generator always sees
// `struct Tile` before any function prototypes!
// ---------------------------------------------------------------------------

inline uint16_t blend50(uint16_t bg, uint16_t fg) {
  return uint16_t(((bg & 0xF7DE) >> 1) + ((fg & 0xF7DE) >> 1));
}

inline uint16_t darken50(uint16_t c) {
  return uint16_t((c & 0xF7DE) >> 1);
}

struct Tile {
  int x, y;
  uint16_t pix[256];

  static int charAdvance(char ch, int zoom) {
    // Wide 7-column glyphs (M/W) get 1 extra column of breathing room so they
    // never touch adjacent characters on the TFT.
    const int base = (ch == 'W' || ch == 'M' || ch == 'w' || ch == 'm') ? 8 : 7;
    return base * zoom;
  }

  static int textWidth(const char* str, int zoom = 1) {
    if (!str) return 0;
    int w = 0;
    for (const char* p = str; *p; ++p) w += charAdvance(*p, zoom);
    return w;
  }

  void dot(int px, int py, uint16_t c) {
    if (unsigned(px - x) < 16 && unsigned(py - y) < 16)
      pix[(py - y) * 16 + (px - x)] = c;
  }

  void blendDot(int px, int py, uint16_t c) {
    if (unsigned(px - x) < 16 && unsigned(py - y) < 16) {
      int idx = (py - y) * 16 + (px - x);
      pix[idx] = blend50(pix[idx], c);
    }
  }

  void box(int px, int py, int w, int h, uint16_t c) {
    const int y0 = max(y, py), y1 = min(y + 16, py + h);
    const int x0 = max(x, px), x1 = min(x + 16, px + w);
    for (int j = y0; j < y1; ++j)
      for (int i = x0; i < x1; ++i)
        pix[(j - y) * 16 + (i - x)] = c;
  }

  void tintBox(int px, int py, int w, int h, uint16_t c) {
    const int y0 = max(y, py), y1 = min(y + 16, py + h);
    const int x0 = max(x, px), x1 = min(x + 16, px + w);
    for (int j = y0; j < y1; ++j)
      for (int i = x0; i < x1; ++i) {
        int idx = (j - y) * 16 + (i - x);
        pix[idx] = blend50(pix[idx], c);
      }
  }

  void roundBox(int px, int py, int w, int h, uint16_t c) {
    if (w < 4 || h < 4) { box(px, py, w, h, c); return; }
    box(px + 2, py, w - 4, h, c);
    box(px, py + 2, w, h - 4, c);
    dot(px + 1, py + 1, c);
    dot(px + w - 2, py + 1, c);
    dot(px + 1, py + h - 2, c);
    dot(px + w - 2, py + h - 2, c);
  }

  void frameRect(int px, int py, int w, int h, uint16_t c) {
    box(px, py, w, 1, c);
    box(px, py + h - 1, w, 1, c);
    box(px, py, 1, h, c);
    box(px + w - 1, py, 1, h, c);
  }

  void circle(int px, int py, int r, uint16_t c, bool ring = false) {
    const int j0 = max(y, py - r), j1 = min(y + 15, py + r);
    const int i0 = max(x, px - r), i1 = min(x + 15, px + r);
    const int r2 = r * r, in2 = max(0, (r - 2) * (r - 2));
    for (int j = j0; j <= j1; ++j)
      for (int i = i0; i <= i1; ++i) {
        int q = (i - px) * (i - px) + (j - py) * (j - py);
        if (q <= r2 && (!ring || q >= in2)) dot(i, j, c);
      }
  }

  void ellipse(int cx, int cy, int rx, int ry, uint16_t c) {
    if (rx <= 0 || ry <= 0) return;
    const int j0 = max(y, cy - ry), j1 = min(y + 15, cy + ry);
    const int i0 = max(x, cx - rx), i1 = min(x + 15, cx + rx);
    const int rx2 = rx * rx, ry2 = ry * ry, lim = rx2 * ry2;
    for (int j = j0; j <= j1; ++j)
      for (int i = i0; i <= i1; ++i) {
        int dx = i - cx, dy = j - cy;
        if (dx * dx * ry2 + dy * dy * rx2 <= lim) dot(i, j, c);
      }
  }

  void image(int px, int py, int w, int h, const uint16_t* img) {
    const int y0 = max(y, py), y1 = min(y + 16, py + h);
    const int x0 = max(x, px), x1 = min(x + 16, px + w);
    for (int j = y0; j < y1; ++j)
      for (int i = x0; i < x1; ++i) {
        uint16_t v = img[(j - py) * w + (i - px)];
        if (v) dot(i, j, v);
      }
  }

  void label(int px, int py, const char* str, uint16_t c = 0xFF7A, int zoom = 1) {
    if (!str || py + 11 * zoom <= y || py >= y + 16) return;
    for (const char* p = str; *p; ++p) {
      const int adv = charAdvance(*p, zoom);
      if (px >= x + 16) break;
      if (px + adv > x) {
        const int code = uint8_t(*p);
        if (code >= 32 && code <= 126) {
          const uint8_t* glyph = Art::glyphs + (code - 32) * 11;
          for (int j = 0; j < 11; ++j)
            for (int i = 0; i < 7; ++i)
              if (glyph[j] & (1 << i))
                box(px + i * zoom, py + j * zoom, zoom, zoom, c);
        }
      }
      px += adv;
    }
  }

  void centerLabel(int cx, int py, const char* str, uint16_t c = 0xFF7A, int zoom = 1) {
    if (!str) return;
    label(cx - textWidth(str, zoom) / 2, py, str, c, zoom);
  }

  // Automatic word-wrapped label using exact proportional widths so text NEVER clips!
  int wrapLabel(int px, int py, int maxW, const char* str, uint16_t c = 0xFF7A, int lineH = 13, int maxLines = 3) {
    if (!str || maxW < 14) return py;
    const char* p = str;
    int lines = 0;
    while (*p && lines < maxLines) {
      while (*p == ' ') ++p;
      if (!*p) break;
      int len = 0, w = 0, lastSpace = -1;
      while (p[len] && p[len] != '\n') {
        int cw = charAdvance(p[len], 1);
        if (w + cw > maxW && len > 0) break;
        if (p[len] == ' ') lastSpace = len;
        w += cw;
        ++len;
      }
      if (p[len] && p[len] != '\n' && p[len] != ' ' && lastSpace > 0) {
        len = lastSpace;
      }
      char buf[48];
      int copyLen = min(len, 45);
      memcpy(buf, p, copyLen);
      buf[copyLen] = '\0';
      if (lines == maxLines - 1 && p[len] && p[len] != '\n' && copyLen >= 3) {
        buf[copyLen - 2] = '.';
        buf[copyLen - 1] = '.';
      }
      label(px, py + lines * lineH, buf, c, 1);
      p += len;
      if (*p == '\n') ++p;
      ++lines;
    }
    return py + lines * lineH;
  }

  void line(int ax, int ay, int bx, int by, uint16_t color) {
    int dx = abs(bx - ax), dy = -abs(by - ay);
    int sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1, e = dx + dy;
    for (;;) {
      dot(ax, ay, color);
      if (ax == bx && ay == by) break;
      int q = 2 * e;
      if (q >= dy) { e += dy; ax += sx; }
      if (q <= dx) { e += dx; ay += sy; }
    }
  }

  void heart(int hx, int hy, bool filled, uint16_t fullColor = 0xE2AA) {
    static constexpr uint16_t mask[7] = {
      0b011001100,
      0b111111110,
      0b111111110,
      0b111111110,
      0b011111100,
      0b001111000,
      0b000110000,
    };
    const uint16_t col = filled ? fullColor : 0x31A7;
    for (int r = 0; r < 7; ++r)
      for (int c = 0; c < 9; ++c)
        if (mask[r] & (1 << (8 - c)))
          dot(hx + c, hy + r, col);
  }
};
