#!/usr/bin/env python3
"""Generates the ILMUplay Go app icon set (controller + code brackets).

Original artwork: a minimalist game controller silhouette inside code
brackets < >, on the ILMUplay navy background. No third-party assets.
Outputs PNGs for all iOS slot sizes into Assets.xcassets/AppIcon.appiconset.
"""

import struct
import zlib
import os

BG = (16, 19, 33)        # #101321
BLUE = (99, 102, 241)    # #6366F1
YELLOW = (251, 191, 36)  # #FBBF24
PURPLE = (168, 85, 247)  # #A855F7
WHITE = (248, 250, 252)  # #F8FAFC


def write_png(path, pixels, w, h):
    raw = b''.join(b'\x00' + b''.join(bytes(p) for p in row) for row in pixels)
    def chunk(tag, data):
        c = tag + data
        return struct.pack('>I', len(data)) + c + struct.pack('>I', zlib.crc32(c))
    png = (b'\x89PNG\r\n\x1a\n'
           + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
           + chunk(b'IDAT', zlib.compress(raw))
           + chunk(b'IEND', b''))
    with open(path, 'wb') as f:
        f.write(png)


def draw_icon(size):
    px = [[BG] * size for _ in range(size)]
    s = size / 1024.0  # design at 1024, scale down

    def fill(x0, y0, x1, y1, color):
        for y in range(max(0, int(y0)), min(size, int(y1))):
            for x in range(max(0, int(x0)), min(size, int(x1))):
                px[y][x] = color

    def rect(x, y, w, h, color, radius=0):
        x, y, w, h = x * s, y * s, w * s, h * s
        if radius:
            r = radius * s
            for yy in range(max(0, int(y)), min(size, int(y + h))):
                for xx in range(max(0, int(x)), min(size, int(x + w))):
                    dx = max(x + r - xx, xx - (x + w - r), 0)
                    dy = max(y + r - yy, yy - (y + h - r), 0)
                    if dx * dx + dy * dy <= r * r:
                        px[yy][xx] = color
        else:
            fill(x, y, x + w, y + h, color)

    # rounded console body (controller silhouette)
    rect(192, 320, 640, 320, BLUE, radius=140)

    # grips (bottom curves of controller)
    rect(192, 480, 180, 160, BLUE, radius=90)
    rect(652, 480, 180, 160, BLUE, radius=90)

    # d-pad (left)
    rect(300, 428, 110, 34, WHITE, radius=10)
    rect(338, 390, 34, 110, WHITE, radius=10)

    # action buttons (right)
    rect(640, 396, 70, 70, YELLOW, radius=35)
    rect(640, 500, 70, 70, PURPLE, radius=35)

    # screen visor (dark centre band with a "code" caret)
    rect(430, 430, 180, 90, BG, radius=30)
    # caret >
    for i in range(14):
        fill((470 + i * 3) * s, (452 - i * 2) * s, (473 + i * 3) * s, (456 - i * 2) * s, WHITE)
        fill((470 + i * 3) * s, (496 + i * 2) * s, (473 + i * 3) * s, (500 + i * 2) * s, WHITE)

    # code brackets < > around the controller
    # left bracket <
    for i in range(60):
        fill((150 + i) * s, (512 - i * 3) * s, (156 + i) * s, (522 - i * 3) * s, YELLOW)
        fill((150 + i) * s, (512 + i * 3) * s, (156 + i) * s, (522 + i * 3) * s, YELLOW)
    # right bracket >
    for i in range(60):
        fill((874 - i) * s, (512 - i * 3) * s, (880 - i) * s, (522 - i * 3) * s, YELLOW)
        fill((874 - i) * s, (512 + i * 3) * s, (880 - i) * s, (522 + i * 3) * s, YELLOW)

    return px


def main():
    out_dir = 'ios/App/App/Assets.xcassets/AppIcon.appiconset'
    os.makedirs(out_dir, exist_ok=True)
    # generate the 1024 master and the required sizes
    master = draw_icon(1024)
    sizes = [40, 58, 60, 76, 80, 87, 120, 152, 167, 180, 292, 1024]
    entries = []
    for size in sizes:
        icon = draw_icon(size)
        write_png(f'{out_dir}/icon-{size}.png', icon, size, size)
        entries.append({
            'filename': f'icon-{size}.png',
            'idiom': 'universal',
            'platform': 'ios',
            'size': f'{size}x{size}',
        })
    # Contents.json for the modern single-size Xcode asset format
    import json
    with open(f'{out_dir}/Contents.json', 'w') as f:
        json.dump({'images': entries, 'info': {'author': 'xcode', 'version': 1}}, f, indent=2)
    print('icons written to', out_dir)


if __name__ == '__main__':
    main()
