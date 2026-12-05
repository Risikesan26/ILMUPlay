/**
 * Minimal 2D-context stub for running real Phaser CANVAS renderer under jsdom.
 * Phaser only needs these calls to boot; we don't render pixels.
 */

type Ctx2D = Record<string, unknown> & {
  canvas: HTMLCanvasElement;
  getImageData: (x: number, y: number, w: number, h: number) => { data: Uint8ClampedArray };
};

export function installCanvasStub(): void {
  const proto = HTMLCanvasElement.prototype as unknown as Record<string, unknown>;
  proto.getContext = function getContext(this: HTMLCanvasElement, type: string): Ctx2D | null {
    if (type !== '2d') return null;
    const ctx: Ctx2D = {
      canvas: this,
      fillStyle: null,
      strokeStyle: null,
      globalAlpha: 1,
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      miterLimit: 10,
      font: '10px sans-serif',
      textAlign: 'start',
      textBaseline: 'alphabetic',
      imageSmoothingEnabled: true,
      shadowBlur: 0, shadowColor: 'rgba(0,0,0,0)',
      shadowOffsetX: 0, shadowOffsetY: 0,
      globalCompositeOperation: 'source-over',
      beginPath: () => undefined,
      closePath: () => undefined,
      moveTo: () => undefined,
      lineTo: () => undefined,
      quadraticCurveTo: () => undefined,
      bezierCurveTo: () => undefined,
      arc: () => undefined,
      arcTo: () => undefined,
      rect: () => undefined,
      ellipse: () => undefined,
      fill: () => undefined,
      stroke: () => undefined,
      clip: () => undefined,
      fillRect: () => undefined,
      strokeRect: () => undefined,
      clearRect: () => undefined,
      save: () => undefined,
      restore: () => undefined,
      translate: () => undefined,
      scale: () => undefined,
      rotate: () => undefined,
      setTransform: () => undefined,
      transform: () => undefined,
      resetTransform: () => undefined,
      fillText: () => undefined,
      strokeText: () => undefined,
      measureText: (text: string) => ({ width: String(text).length * 7, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
      createLinearGradient: () => ({ addColorStop: () => undefined }),
      createRadialGradient: () => ({ addColorStop: () => undefined }),
      createPattern: () => null,
      setLineDash: () => undefined,
      getLineDash: () => [],
      drawImage: () => undefined,
      putImageData: () => undefined,
      getImageData: () => ({ data: new Uint8ClampedArray(4) }),
      isPointInPath: () => false,
      isPointInStroke: () => false,
    };
    return ctx;
  };
}
