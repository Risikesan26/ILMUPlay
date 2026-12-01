/**
 * Regression tests for the Phaser sprite lifecycle defect (QA retest P0).
 *
 * Defect: collected coins started a tween whose onComplete destroyed the
 * sprite, but the sprite STAYED in coinSprites and the coin stayed in the
 * engine state — so update() called setTexture on the destroyed sprite:
 *   TypeError: Cannot read properties of undefined (reading 'sys')
 *
 * These tests drive the real WauAdventureScene in a headless Phaser game
 * (CANVAS, hidden) through the crash patterns: collect, miss, restart during
 * animation, and long runs — capturing uncaught errors the way the browser
 * did.
 */

import { describe, it, expect, afterEach, afterAll } from 'vitest';
import Phaser from 'phaser';
import { WauAdventureScene } from '../src/game/wauAdventureScene';
import { ILMUplayGameEngine } from '../src/integrations/gameEngine';
import { ProgressStore, MemoryBackend } from '../src/storage/progress';
import { WORLD, InputState, NEUTRAL_INPUT } from '../src/core/engine';

/**
 * ONE Phaser.Game is shared across the whole suite: a second Game in the
 * same jsdom window does not boot (leftover global device listeners), so
 * each test recreates only the WauAdventureScene inside the shared game.
 */
let sharedGame: Phaser.Game | null = null;

/**
 * A 1x1 transparent PNG as a data URI. Phaser's TextureManager counts
 * three pending default textures (__DEFAULT/__MISSING/__WHITE); under
 * HEADLESS jsdom nothing else fires those LOAD events, so supplying them
 * lets the boot chain reach READY → scenes start.
 */
const ONE_PIXEL_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

function ensureSharedGame(): Phaser.Game {
  if (sharedGame) return sharedGame;
  sharedGame = new Phaser.Game({
    type: Phaser.HEADLESS,
    width: WORLD.width,
    height: WORLD.height,
    banner: false,
    audio: { noAudio: true },
    parent: undefined,
    defaultImage: ONE_PIXEL_PNG,
    missingImage: ONE_PIXEL_PNG,
    whiteImage: ONE_PIXEL_PNG,
  } as Phaser.Types.Core.GameConfig);
  // NOTE: do NOT call loop.start() manually here — the game's own start()
  // (fired from texturesReady) binds the HEADLESS-safe headlessStep callback.
  // A manual loop.start() would bind the rendering step and crash on the
  // null renderer. Boot proceeds via the patched Image onload → READY →
  // start() → headlessStep.
  return sharedGame;
}


/** Drives the real WauAdventureScene inside the shared Phaser game. */
class SceneHarness {
  scene: WauAdventureScene;
  engine: ILMUplayGameEngine;
  errors: string[] = [];
  private errorListener: (event: ErrorEvent) => void;

  /** Create harness; call `mount()` before stepping (awaits game READY). */
  constructor() {
    this.engine = new ILMUplayGameEngine({
      progressStore: new ProgressStore(new MemoryBackend()),
    });
    const shellStub = {
      onGameOver: () => undefined,
      onEnginePaused: () => undefined,
    } as unknown as ConstructorParameters<typeof WauAdventureScene>[1];
    this.scene = new WauAdventureScene(this.engine, shellStub);

    this.errorListener = (event: ErrorEvent) => {
      this.errors.push(event.message);
    };
    window.addEventListener('error', this.errorListener);
  }

  async mount(): Promise<void> {
    const game = ensureSharedGame();
    // wait for the game's own start(): loop.running means headlessStep is
    // bound (textures booted, scenes can be added)
    for (let i = 0; i < 400 && !game.loop.running; i++) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    if (!game.loop.running) {
      throw new Error('shared game did not reach running state');
    }
    // drop any previous scene instance, then mount this one fresh
    if (game.scene.getScene('WauAdventure')) {
      game.scene.remove('WauAdventure');
    }
    game.scene.add('WauAdventure', this.scene, true);
  }

  /** Advance the scene by n update() invocations (waits for create first). */
  async frames(n: number): Promise<void> {
    await this.ready();
    for (let i = 0; i < n; i++) {
      this.scene.update();
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  /** Mount (once) and wait until the scene's create() completed. */
  async ready(): Promise<void> {
    if (!this.mounted) {
      this.mounted = true;
      await this.mount();
    }
    for (let i = 0; i < 400; i++) {
      const sceneAny = this.scene as unknown as Record<string, unknown>;
      if (sceneAny.farLayer && sceneAny.paddyLayer && sceneAny.kite) {
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    throw new Error('scene did not finish create() within 2s');
  }

  private mounted = false;

  coinMap(): Map<number, Phaser.GameObjects.Image> {
    return (this.scene as unknown as { coinSprites: Map<number, Phaser.GameObjects.Image> }).coinSprites;
  }
  retiredSet(): Set<Phaser.GameObjects.Image> {
    return (this.scene as unknown as { retiredCoinSprites: Set<Phaser.GameObjects.Image> }).retiredCoinSprites;
  }
  obstacleMap(): Map<number, Phaser.GameObjects.Image> {
    return (this.scene as unknown as { obstacleSprites: Map<number, Phaser.GameObjects.Image> }).obstacleSprites;
  }
  invokeClear(): void {
    (this.scene as unknown as { clearEntitySprites: () => void }).clearEntitySprites();
  }

  dispose(): void {
    window.removeEventListener('error', this.errorListener);
    const game = sharedGame;
    if (game && game.scene.getScene('WauAdventure')) {
      game.scene.remove('WauAdventure');
    }
  }
}

const harnesses: SceneHarness[] = [];

function makeHarness(): SceneHarness {
  const harness = new SceneHarness();
  harnesses.push(harness);
  return harness;
}

afterEach(() => {
  while (harnesses.length) harnesses.pop()!.dispose();
});

afterAll(() => {
  sharedGame?.destroy(true);
  sharedGame = null;
});

describe('P0 sprite lifecycle: coins', () => {
  it('a collected coin leaves the live map immediately (no setTexture on destroyed sprite)', async () => {
    const harness = makeHarness();
    harness.engine.loadMission('m1');
    harness.engine.startGame();
    await harness.ready();
    await harness.frames(3);

    // inject a coin and collect it
    const state = harness.engine.getGameState();
    state.coins.push({
      id: 4001, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });
    harness.engine.step();
    const coin = state.coins.find((c) => c.id === 4001);
    expect(coin?.collected).toBe(true);

    // run many frames AFTER collection — the old code crashed here because
    // the collected coin stayed in the map while its tween destroyed it
    await harness.frames(30);
    expect(harness.coinMap().has(4001)).toBe(false);
    expect(harness.errors).toEqual([]);
  });

  it('repeated collections across a long run produce zero uncaught errors', async () => {
    const harness = makeHarness();
    harness.engine.loadMission('m1');
    harness.engine.startGame();
    // reference-repaired scoring so coins actually collect during play
    harness.engine.applyStudentCode(
      'function onCoinCollected(score) { score += 1; return score; }',
    );
    await harness.frames(5);
    for (let round = 0; round < 25; round++) {
      const state = harness.engine.getGameState();
      state.coins.push({
        id: 5000 + round, x: state.kite.x, y: state.kite.y,
        collected: false, spin: 0,
      });
      await harness.frames(4); // collection + animation + culling
    }
    expect(harness.errors).toEqual([]);
    // every tracked coin sprite must be active (no destroyed sprite kept)
    for (const sprite of harness.coinMap().values()) {
      expect(sprite.active).toBe(true);
    }
    expect(harness.retiredSet().size).toBe(0);
  });

  it('missed coins (scrolled off-screen) retire without errors', async () => {
    const harness = makeHarness();
    harness.engine.loadMission('m1');
    harness.engine.startGame();
    await harness.ready();
    await harness.frames(3);
    const state = harness.engine.getGameState();
    state.coins.push({ id: 6001, x: -WORLD.coinSize - 10, y: 100, collected: false, spin: 0 });
    // the engine marks off-screen coins collected (missed) on the next tick
    harness.engine.step();
    await harness.frames(10);
    expect(harness.errors).toEqual([]);
  });

  it('restart during collect animation: full cleanup, no errors, maps empty', async () => {
    const harness = makeHarness();
    harness.engine.loadMission('m1');
    harness.engine.startGame();
    await harness.ready();
    await harness.frames(3);
    const state = harness.engine.getGameState();
    state.coins.push({
      id: 7001, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });
    harness.engine.step();          // coin collected, tween starts
    await harness.frames(1);        // animation in flight
    harness.invokeClear();          // restart path: cleanup mid-animation
    await harness.frames(20);
    // cleanup must leave no retirement debris; new coins spawned by the
    // engine during those frames are fresh, active sprites
    expect(harness.retiredSet().size).toBe(0);
    for (const sprite of harness.coinMap().values()) {
      expect(sprite.active).toBe(true);
    }
    expect(harness.errors).toEqual([]);
  });

  it('clearEntitySprites is safe to call repeatedly', async () => {
    const harness = makeHarness();
    harness.engine.loadMission('m1');
    harness.engine.startGame();
    await harness.ready();
    const state = harness.engine.getGameState();
    state.coins.push({ id: 8001, x: state.kite.x, y: state.kite.y, collected: false, spin: 0 });
    harness.engine.step();
    harness.invokeClear();
    expect(() => {
      harness.invokeClear();
      harness.invokeClear();
    }).not.toThrow();
    expect(harness.errors).toEqual([]);
  });
});

describe('P0 sprite lifecycle: obstacles and transitions', () => {
  it('obstacles culled by the engine are removed from the map', async () => {
    const harness = makeHarness();
    harness.engine.loadMission('m1');
    harness.engine.startGame();
    await harness.ready();
    await harness.frames(3);
    const state = harness.engine.getGameState();
    expect(state.obstacles.length).toBe(WORLD.startingObstacleCount);
    // force-cull everything
    for (const obstacle of state.obstacles) obstacle.x = -1000;
    harness.engine.step();
    await harness.frames(5);
    expect(harness.obstacleMap().size).toBe(0);
    expect(harness.errors).toEqual([]);
  });

  it('collect → scene shutdown → new run: no destroyed sprite reuse', async () => {
    const harness = makeHarness();
    harness.engine.loadMission('m1');
    harness.engine.startGame();
    await harness.ready();
    await harness.frames(3);
    const state = harness.engine.getGameState();
    state.coins.push({
      id: 9001, x: state.kite.x, y: state.kite.y, collected: false, spin: 0,
    });
    harness.engine.step();
    // simulate the SHUTDOWN event the AppShell triggers when leaving console
    harness.scene.events.emit(Phaser.Scenes.Events.SHUTDOWN);
    await harness.frames(10);
    expect(harness.retiredSet().size).toBe(0);
    for (const sprite of harness.coinMap().values()) {
      expect(sprite.active).toBe(true);
    }
    expect(harness.errors).toEqual([]);
  });

  it('sustained five-minute-equivalent play: no uncaught rendering errors', async () => {
    // 5 minutes at 60fps = 18,000 frames; compress to a dense loop with
    // frequent collections and forced spawns each round
    const harness = makeHarness();
    harness.engine.loadMission('m1');
    harness.engine.startGame();
    harness.engine.applyStudentCode(
      'function onCoinCollected(score) { score += 1; return score; }',
    );
    const move: InputState = { ...NEUTRAL_INPUT, up: true };
    let id = 10_000;
    for (let round = 0; round < 60; round++) {
      harness.engine.setInput(round % 2 === 0 ? move : NEUTRAL_INPUT);
      const state = harness.engine.getGameState();
      state.coins.push({
        id: id++, x: state.kite.x + Phaser.Math.Between(-8, 8),
        y: state.kite.y + Phaser.Math.Between(-8, 8), collected: false, spin: 0,
      });
      await harness.frames(30); // ~1.8k total update() calls with spawns
      if (harness.errors.length > 0) break;
    }
    expect(harness.errors).toEqual([]);
  });
});
