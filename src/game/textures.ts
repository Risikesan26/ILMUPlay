/**
 * Procedural pixel-art texture generation.
 *
 * All game artwork is drawn at runtime into Phaser textures — original,
 * copyright-free, and bundled nowhere (works fully offline). The palette
 * follows the ILMUplay Go design system.
 */

import Phaser from 'phaser';

export const PALETTE = {
  background: 0x101321,
  consoleBody: 0x1C2235,
  primaryBlue: 0x6366F1,
  secondaryPurple: 0xA855F7,
  accentYellow: 0xFBBF24,
  successGreen: 0x22C55E,
  errorRed: 0xEF4444,
  primaryText: 0xF8FAFC,
};

type RGBA = [number, number, number, number];

const rgb = (hex: number, alpha = 255): RGBA => [
  (hex >> 16) & 0xff,
  (hex >> 8) & 0xff,
  hex & 0xff,
  alpha,
];

/** Small canvas helper for pixel-level art. */
class PixelCanvas {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  constructor(width: number, height: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
  }
  px(x: number, y: number, color: RGBA): void {
    this.ctx.fillStyle = `rgba(${color[0]},${color[1]},${color[2]},${color[3] / 255})`;
    this.ctx.fillRect(x, y, 1, 1);
  }
  rect(x: number, y: number, w: number, h: number, color: RGBA): void {
    this.ctx.fillStyle = `rgba(${color[0]},${color[1]},${color[2]},${color[3] / 255})`;
    this.ctx.fillRect(x, y, w, h);
  }
  circle(cx: number, cy: number, r: number, color: RGBA): void {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r) this.px(cx + x, cy + y, color);
      }
    }
  }
  ring(cx: number, cy: number, rOuter: number, rInner: number, color: RGBA): void {
    for (let y = -rOuter; y <= rOuter; y++) {
      for (let x = -rOuter; x <= rOuter; x++) {
        const d2 = x * x + y * y;
        if (d2 <= rOuter * rOuter && d2 >= rInner * rInner) this.px(cx + x, cy + y, color);
      }
    }
  }
}

/** Register all game textures on a scene. Call once at boot. */
export function createTextures(scene: Phaser.Scene): void {
  createKiteTexture(scene);
  createKiteTailTextures(scene);
  createCoinTextures(scene);
  createObstacleTextures(scene);
  createCloudTexture(scene);
  createMountainTextures(scene);
  createHouseTexture(scene);
  createTreeTextures(scene);
  createPaddyTexture(scene);
  createShieldTexture(scene);
  createParticleTextures(scene);
  createButtonTexture(scene, 'btn-blue', PALETTE.primaryBlue);
  createButtonTexture(scene, 'btn-purple', PALETTE.secondaryPurple);
  createButtonTexture(scene, 'btn-yellow', PALETTE.accentYellow);
}

// -- kite -------------------------------------------------------------------

function createKiteTexture(scene: Phaser.Scene): void {
  // 34x34 wau bulan-inspired kite: diamond body, coloured panels
  const pc = new PixelCanvas(34, 34);
  const body = [
    [17, 1],
    [16, 2], [18, 2],
    [15, 3], [17, 3], [19, 3],
    [14, 4], [16, 4], [18, 4], [20, 4],
    [13, 5], [15, 5], [17, 5], [19, 5], [21, 5],
  ];
  // full diamond fill
  for (let y = 0; y < 16; y++) {
    const half = Math.floor((y + 1) * 15 / 16) + 4;
    for (let x = 17 - half; x <= 17 + half; x++) {
      pc.px(x, y + 2, rgb(PALETTE.primaryBlue));
    }
  }
  // centre stripe (wau style)
  for (let y = 2; y < 18; y++) pc.px(17, y, rgb(PALETTE.accentYellow));
  // side panels
  for (let y = 2; y < 18; y++) {
    pc.px(17 - Math.floor((y) / 2) - 3, y, rgb(PALETTE.secondaryPurple));
    pc.px(17 + Math.floor((y) / 2) + 3, y, rgb(PALETTE.secondaryPurple));
  }
  // white highlight edge
  pc.px(17, 1, rgb(0xffffff));
  for (const point of body) pc.px(point[0]!, point[1]!, rgb(PALETTE.primaryText));
  // bow at the bottom
  pc.rect(14, 20, 7, 2, rgb(PALETTE.accentYellow));
  pc.px(13, 21, rgb(PALETTE.accentYellow));
  pc.px(21, 21, rgb(PALETTE.accentYellow));
  scene.textures.addCanvas('kite', pc.canvas);
}

function createKiteTailTextures(scene: Phaser.Scene): void {
  // tail ribbons: small coloured diamonds
  const colors = [PALETTE.accentYellow, PALETTE.secondaryPurple, PALETTE.primaryBlue];
  colors.forEach((color, index) => {
    const pc = new PixelCanvas(8, 8);
    pc.px(3, 0, rgb(color));
    pc.rect(2, 1, 4, 2, rgb(color));
    pc.rect(1, 3, 6, 2, rgb(color));
    pc.rect(2, 5, 4, 2, rgb(color));
    pc.px(3, 7, rgb(color));
    scene.textures.addCanvas(`tail-${index}`, pc.canvas);
  });
}

// -- coins ------------------------------------------------------------------

function createCoinTextures(scene: Phaser.Scene): void {
  // 22x22 spinning coin: 4 frames
  for (let frame = 0; frame < 4; frame++) {
    const pc = new PixelCanvas(22, 22);
    const width = [10, 7, 3, 7][frame] ?? 10;
    const cx = 11;
    pc.ring(cx, 11, 10, 8, rgb(PALETTE.accentYellow));
    pc.rect(cx - Math.floor(width / 2), 3, width, 16, rgb(0xf59e0b));
    pc.rect(cx - Math.floor(width / 2), 4, width, 14, rgb(PALETTE.accentYellow));
    if (frame === 0) {
      pc.rect(cx - 2, 7, 4, 8, rgb(0xf59e0b)); // coin marking
    }
    if (frame < 3) {
      scene.textures.addCanvas(`coin-${frame}`, pc.canvas);
    }
  }
}

// -- obstacles ---------------------------------------------------------------

function createObstacleTextures(scene: Phaser.Scene): void {
  // 46x46 storm cloud with lightning
  const pc = new PixelCanvas(46, 46);
  pc.circle(16, 20, 9, rgb(0x475569));
  pc.circle(26, 16, 11, rgb(0x3f4a5f));
  pc.circle(34, 24, 8, rgb(0x475569));
  pc.rect(10, 22, 30, 10, rgb(0x3f4a5f));
  pc.rect(8, 30, 34, 4, rgb(0x334155));
  // lightning bolt
  const bolt = [
    [22, 34], [22, 35], [21, 36], [21, 37], [20, 38], [20, 39],
    [23, 36], [23, 37], [22, 38], [22, 39], [23, 40],
  ];
  for (const point of bolt) pc.px(point[0]!, point[1]!, rgb(PALETTE.accentYellow));
  scene.textures.addCanvas('obstacle', pc.canvas);

  // 46x46 bird obstacle
  const bird = new PixelCanvas(46, 46);
  bird.rect(8, 20, 30, 6, rgb(0x1e293b));
  bird.circle(14, 20, 6, rgb(0x1e293b));
  bird.circle(32, 20, 6, rgb(0x1e293b));
  bird.px(10, 18, rgb(PALETTE.errorRed));
  bird.px(9, 18, rgb(PALETTE.errorRed));
  bird.rect(14, 16, 16, 3, rgb(0x0f172a)); // wing
  scene.textures.addCanvas('obstacle-bird', bird.canvas);
}

// -- environment --------------------------------------------------------------

function createCloudTexture(scene: Phaser.Scene): void {
  const pc = new PixelCanvas(96, 36);
  pc.circle(24, 22, 12, rgb(0xf8fafc, 235));
  pc.circle(44, 16, 15, rgb(0xf8fafc, 235));
  pc.circle(64, 20, 12, rgb(0xf8fafc, 235));
  pc.rect(16, 22, 60, 12, rgb(0xf8fafc, 235));
  pc.rect(20, 30, 52, 4, rgb(0xe2e8f0, 220));
  scene.textures.addCanvas('cloud', pc.canvas);
}

function createMountainTextures(scene: Phaser.Scene): void {
  // far mountains 480x160
  const far = new PixelCanvas(480, 160);
  for (let x = 0; x < 480; x++) {
    const h = 60 + Math.round(45 * Math.abs(Math.sin(x * 0.02)) + 30 * Math.abs(Math.sin(x * 0.05 + 1)));
    far.rect(x, 160 - h, 1, h, rgb(0x3b4a6b));
    far.px(x, 160 - h, rgb(0x51608a));
  }
  scene.textures.addCanvas('mountains-far', far.canvas);

  // near hills 480x120
  const near = new PixelCanvas(480, 120);
  for (let x = 0; x < 480; x++) {
    const h = 40 + Math.round(30 * Math.abs(Math.sin(x * 0.013 + 2)) + 20 * Math.abs(Math.sin(x * 0.03)));
    near.rect(x, 120 - h, 1, h, rgb(0x2f7d4f));
    near.px(x, 120 - h, rgb(0x47a06b));
  }
  scene.textures.addCanvas('hills-near', near.canvas);
}

function createHouseTexture(scene: Phaser.Scene): void {
  // kampung house 64x52: stilts, stairs, zinc roof
  const pc = new PixelCanvas(64, 52);
  // roof
  for (let y = 0; y < 14; y++) {
    const inset = Math.floor(y * 1.5);
    pc.rect(inset, y, 64 - 2 * inset, 1, rgb(0x9aa7b8));
  }
  pc.rect(4, 13, 56, 2, rgb(0x64748b));
  // walls
  pc.rect(10, 15, 44, 20, rgb(0xc9a875));
  pc.rect(12, 17, 40, 16, rgb(0xe0bd88));
  // windows
  pc.rect(16, 20, 8, 8, rgb(0x1C2235));
  pc.rect(40, 20, 8, 8, rgb(0x1C2235));
  // door
  pc.rect(28, 22, 8, 13, rgb(0x8b5e34));
  // stilts
  pc.rect(12, 35, 4, 14, rgb(0x8b5e34));
  pc.rect(28, 35, 4, 14, rgb(0x8b5e34));
  pc.rect(44, 35, 4, 14, rgb(0x8b5e34));
  pc.rect(10, 35, 44, 3, rgb(0xa0713f));
  scene.textures.addCanvas('house', pc.canvas);
}

function createTreeTextures(scene: Phaser.Scene): void {
  // coconut tree 48x80
  const pc = new PixelCanvas(48, 80);
  // trunk
  for (let y = 30; y < 80; y++) {
    const bend = Math.floor(Math.sin(y * 0.02) * 4);
    pc.rect(24 + bend, y, 4, 1, rgb(0x8b5e34));
  }
  // fronds
  const fronds: [number, number, number, number][] = [
    [10, 26, 14, 4], [24, 22, 16, 4], [8, 32, 12, 3], [28, 30, 14, 3],
  ];
  for (const [x, y, w, h] of fronds) {
    pc.rect(x, y, w, h, rgb(0x2f8f4e));
  }
  pc.rect(14, 24, 20, 5, rgb(0x3aa25c));
  // coconuts
  pc.circle(21, 28, 2, rgb(0x6b4423));
  pc.circle(26, 29, 2, rgb(0x6b4423));
  scene.textures.addCanvas('tree', pc.canvas);
}

// -- paddy field -----------------------------------------------------------------

function createPaddyTexture(scene: Phaser.Scene): void {
  // W-wide field strip with subtle grid rows — canvas-based so it also
  // works under Phaser HEADLESS (Graphics.generateTexture needs a renderer)
  const pc = new PixelCanvas(960, 60);
  pc.rect(0, 0, 960, 60, rgb(0x2f7d4f));
  for (let y = 0; y < 60; y += 12) pc.rect(0, y, 960, 5, rgb(0x3c9462));
  scene.textures.addCanvas('paddy', pc.canvas);
}

// -- effects -------------------------------------------------------------------

function createShieldTexture(scene: Phaser.Scene): void {
  const pc = new PixelCanvas(64, 64);
  pc.ring(32, 32, 30, 25, rgb(PALETTE.secondaryPurple, 160));
  pc.ring(32, 32, 25, 22, rgb(PALETTE.primaryBlue, 120));
  scene.textures.addCanvas('shield', pc.canvas);
}

function createParticleTextures(scene: Phaser.Scene): void {
  const spark = new PixelCanvas(8, 8);
  spark.circle(4, 4, 3, rgb(PALETTE.accentYellow));
  scene.textures.addCanvas('spark', spark.canvas);

  const star = new PixelCanvas(12, 12);
  star.rect(5, 0, 2, 12, rgb(PALETTE.accentYellow));
  star.rect(0, 5, 12, 2, rgb(PALETTE.accentYellow));
  star.px(4, 4, rgb(0xfde68a));
  star.px(7, 7, rgb(0xfde68a));
  scene.textures.addCanvas('star', star.canvas);
}

// -- UI helpers -----------------------------------------------------------------

function createButtonTexture(scene: Phaser.Scene, key: string, color: number): void {
  const pc = new PixelCanvas(120, 48);
  // rounded pixel button
  pc.rect(6, 4, 108, 40, rgb(color));
  pc.rect(4, 8, 112, 32, rgb(color));
  pc.rect(10, 2, 100, 44, rgb(color));
  // top highlight
  pc.rect(8, 4, 104, 3, rgb(0xffffff, 60));
  // bottom shade
  pc.rect(8, 41, 104, 4, rgb(0x000000, 60));
  scene.textures.addCanvas(key, pc.canvas);
}
