/** jsdom environment setup for Phaser-based test suites. */

import { installCanvasStub } from './tests/canvas-stub';

// 1) Phaser probes canvas 2D features at IMPORT time; jsdom has no 2D
//    context, so install the stub before any test imports Phaser.
installCanvasStub();

if (typeof window !== 'undefined') {
  // 2) Phaser's game loop boots via requestAnimationFrame. jsdom's RAF can
  //    starve under vitest; rebind it to an eager setTimeout(0).
  window.requestAnimationFrame = ((callback: FrameRequestCallback): number => {
    return setTimeout(() => callback(Date.now()), 0) as unknown as number;
  }) as typeof requestAnimationFrame;
  window.cancelAnimationFrame = ((handle: number): void => {
    clearTimeout(handle as unknown as ReturnType<typeof setTimeout>);
  }) as typeof cancelAnimationFrame;

  // 3) jsdom's Image never decodes data URIs, so Phaser's addBase64 default
  //    textures never fire onload and game READY never emits. Wrap Image:
  //    when a data: URI is assigned, dispatch 'load' on the next microtask
  //    (dimensions are irrelevant in HEADLESS).
  const OriginalImage = window.Image;
  function PatchedImage(width?: number, height?: number): HTMLImageElement {
    const img = new OriginalImage(width, height) as HTMLImageElement;
    let currentSrc = '';
    Object.defineProperty(img, 'src', {
      get: (): string => currentSrc,
      set: (value: string): void => {
        currentSrc = value;
        Reflect.set(OriginalImage.prototype, 'src', value, img);
        if (typeof value === 'string' && value.startsWith('data:')) {
          // jsdom cannot decode images; Phaser's create() measures the
          // image, so present a minimal 1x1 surface for data URIs.
          Object.defineProperty(img, 'width', { get: () => 1, configurable: true });
          Object.defineProperty(img, 'height', { get: () => 1, configurable: true });
          Object.defineProperty(img, 'naturalWidth', { get: () => 1, configurable: true });
          Object.defineProperty(img, 'naturalHeight', { get: () => 1, configurable: true });
          Object.defineProperty(img, 'complete', { get: () => true, configurable: true });
          queueMicrotask(() => {
            img.dispatchEvent(new Event('load'));
          });
        }
      },
      configurable: true,
    });
    return img;
  }
  PatchedImage.prototype = OriginalImage.prototype;
  window.Image = PatchedImage as unknown as typeof Image;

  // 4) jsdom does not implement window.focus; Phaser's game.start() calls
  //    it (config autoFocus) and the throw aborts headlessStep binding.
  window.focus = (): void => undefined;
  window.blur = (): void => undefined;
}
