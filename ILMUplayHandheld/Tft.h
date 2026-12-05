#pragma once
#include <Arduino.h>
#include <SPI.h>
#include <initializer_list>

// ---------------------------------------------------------------------------
// ILI9341 320x240 SPI TFT Driver (ESP32-S3 handheld wiring).
// Preserves exact board pins (CS=10, RST=9, DC=8, SCK=12, MISO=13, MOSI=11)
// and landscape RGB565 orientation (MADCTL 0xE8), with bounds-safe GRAM
// windowing, clean boot clear, and smooth 16 MHz SPI throughput.
// ---------------------------------------------------------------------------

namespace TFT {
constexpr int width = 320, height = 240;
constexpr int cs = 10, reset = 9, dc = 8, touchCs = 15, touchIrq = 17;

#ifndef TFT_SPI_HZ
#define TFT_SPI_HZ 16000000
#endif

const SPISettings displayBus(TFT_SPI_HZ, MSBFIRST, SPI_MODE0);

inline void raw(uint8_t opcode, const uint8_t* data = nullptr, size_t length = 0) {
  digitalWrite(dc, LOW);
  SPI.transfer(opcode);
  digitalWrite(dc, HIGH);
  for (size_t i = 0; i < length; ++i) SPI.transfer(data[i]);
}

inline void command(uint8_t opcode, std::initializer_list<uint8_t> bytes = {}) {
  SPI.beginTransaction(displayBus);
  digitalWrite(cs, LOW);
  raw(opcode, bytes.begin(), bytes.size());
  digitalWrite(cs, HIGH);
  SPI.endTransaction();
}

inline void image(int x, int y, int w, int h, const uint8_t* bytes) {
  if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > width || y + h > height) return;
  const int right = x + w - 1;
  const int bottom = y + h - 1;
  const uint8_t columns[] = {uint8_t(x >> 8), uint8_t(x), uint8_t(right >> 8), uint8_t(right)};
  const uint8_t rows[] = {uint8_t(y >> 8), uint8_t(y), uint8_t(bottom >> 8), uint8_t(bottom)};
  SPI.beginTransaction(displayBus);
  digitalWrite(cs, LOW);
  raw(0x2A, columns, 4);
  raw(0x2B, rows, 4);
  raw(0x2C);
  SPI.writeBytes(bytes, size_t(w) * size_t(h) * 2);
  digitalWrite(cs, HIGH);
  SPI.endTransaction();
}

inline void clear(uint16_t color = 0x0926) {
  uint8_t line[width * 2];
  const uint8_t hi = uint8_t(color >> 8), lo = uint8_t(color & 0xFF);
  for (int i = 0; i < width; ++i) {
    line[i * 2] = hi;
    line[i * 2 + 1] = lo;
  }
  const uint8_t columns[] = {0, 0, uint8_t((width - 1) >> 8), uint8_t(width - 1)};
  const uint8_t rows[] = {0, 0, uint8_t((height - 1) >> 8), uint8_t(height - 1)};
  SPI.beginTransaction(displayBus);
  digitalWrite(cs, LOW);
  raw(0x2A, columns, 4);
  raw(0x2B, rows, 4);
  raw(0x2C);
  for (int y = 0; y < height; ++y) {
    SPI.writeBytes(line, sizeof(line));
  }
  digitalWrite(cs, HIGH);
  SPI.endTransaction();
}

inline void init() {
  pinMode(cs, OUTPUT);
  digitalWrite(cs, HIGH);
  pinMode(touchCs, OUTPUT);
  digitalWrite(touchCs, HIGH);
  pinMode(touchIrq, INPUT_PULLUP);
  pinMode(dc, OUTPUT);
  pinMode(reset, OUTPUT);
  SPI.begin(12, 13, 11);

  digitalWrite(reset, LOW);
  delay(20);
  digitalWrite(reset, HIGH);
  delay(150);

  command(0x01);  // Software reset
  delay(150);
  command(0x28);  // Display OFF during init
  command(0xEF, {0x03, 0x80, 0x02});
  command(0xCF, {0x00, 0xC1, 0x30});
  command(0xED, {0x64, 0x03, 0x12, 0x81});
  command(0xE8, {0x85, 0x00, 0x78});
  command(0xCB, {0x39, 0x2C, 0x00, 0x34, 0x02});
  command(0xF7, {0x20});
  command(0xEA, {0x00, 0x00});
  command(0xC0, {0x23});        // Power control 1
  command(0xC1, {0x10});        // Power control 2
  command(0xC5, {0x3E, 0x28});  // VCM control 1
  command(0xC7, {0x86});        // VCM control 2
  command(0x36, {0xE8});        // Landscape 320x240, BGR
  command(0x3A, {0x55});        // 16-bit RGB565
  command(0xB1, {0x00, 0x18});  // Frame rate control
  command(0xB6, {0x08, 0x82, 0x27});
  command(0x11);                // Exit sleep
  delay(150);
  clear(0x0926);                // Avoid random GRAM snow on boot
  command(0x29);                // Display ON
}
}  // namespace TFT
