/**
 * WauAdventureScene — the Phaser rendering of the core game state.
 *
 * This scene owns NO game logic: every rule (scoring, collisions, lives)
 * lives in src/core/engine.ts and is stepped through the ILMUplayGameEngine
 * facade. The scene only renders state and forwards input.
 */

import Phaser from 'phaser';
import { WORLD } from '../core/engine';
import { ILMUplayGameEngine } from '../integrations/gameEngine';
import { sound } from './sound';
import { AppShell } from '../ui/appShell';
import { createTextures } from './textures';

export class WauAdventureScene extends Phaser.Scene {
  private engine: ILMUplayGameEngine;
  private appShell: AppShell;

  private kite!: Phaser.GameObjects.Image;
  private tether!: Phaser.GameObjects.Graphics;
  private bank = 0;
  private frameDebt = 0;
  private shieldWasOn = false;
  private boostWasOn = false;
  private shieldSprite!: Phaser.GameObjects.Image;
  /**
   * Sprite ownership model (QA fix for setTexture-on-destroyed crash):
   * a sprite's ONLY owner while active is its entry in this map. The moment
   * a coin is retired (collected animation or culled), it is moved to
   * `retiredCoinSprites` and removed from the live map — so update() can
   * never touch a destroyed or pending-destruction sprite again.
   */
  private coinSprites = new Map<number, Phaser.GameObjects.Image>();
  private retiredCoinSprites = new Set<Phaser.GameObjects.Image>();
  private obstacleSprites = new Map<number, Phaser.GameObjects.Image>();

  private farLayer!: Phaser.GameObjects.TileSprite;
  private paddyLayer!: Phaser.GameObjects.TileSprite;
  private disposeSubscriptions: (() => void) | null = null;

  constructor(
    engine: ILMUplayGameEngine,
    appShell: AppShell,
  ) {
    super({ key: 'WauAdventure' });
    this.engine = engine;
    this.appShell = appShell;
  }

  preload(): void {
    if (this.game.config.renderType !== Phaser.HEADLESS) this.load.image('silk-wau', 'assets/wau-bulan.png');
  }

  create(): void {
    createTextures(this);
    const { width, height } = WORLD;
    this.farLayer = this.add.tileSprite(0, 0, width, height, 'breeze').setOrigin(0);
    this.paddyLayer = this.add.tileSprite(0, height - 70, width, 70, 'field-motes').setOrigin(0);
    this.tether = this.add.graphics();
    const texture = this.textures.exists('silk-wau') ? 'silk-wau' : 'kite';
    this.kite = this.add.image(WORLD.kiteStartX, WORLD.kiteStartY, texture).setDepth(3);
    this.shieldSprite = this.add.image(0, 0, 'shield').setVisible(false).setDepth(4);

    const blur = () => {
      this.engine.pauseGame();
      this.appShell.onEnginePaused();
    };
    const unsubscribe = [
      this.engine.on('scoreChanged', () => sound.coin()),
      this.engine.on('lifeLost', () => sound.hit()),
      this.engine.on('gameOver', ({ finalScore }) => {
        sound.gameOver();
        this.appShell.onGameOver(finalScore);
      }),
    ];
    const gameEvents = this.game.events;
    gameEvents.on(Phaser.Core.Events.BLUR, blur);
    this.disposeSubscriptions = () => {
      for (const remove of unsubscribe) remove();
      gameEvents.off(Phaser.Core.Events.BLUR, blur);
    };

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.disconnectEngine();
      // full entity cleanup: cancels tweens, destroys tracked sprites once,
      // empties the maps — no destroyed sprite survives into a re-mounted scene
      this.clearEntitySprites();
    });
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.disconnectEngine();
      this.clearEntitySprites();
    });
  }

  disconnectEngine(): void {
    this.disposeSubscriptions?.();
    this.disposeSubscriptions = null;
  }

  update(_time?: number, delta = 1000 / 60): void {
    const state = this.engine.getGameState();
    if (state.status === 'playing') {
      this.frameDebt += Math.min(delta, 80);
      while (this.frameDebt >= 1000 / 60 && state.status === 'playing') {
        this.engine.step();
        this.frameDebt -= 1000 / 60;
      }
    } else {
      this.frameDebt = 0;
    }

    const kite = state.kite;
    const boost = kite.boostFramesLeft > 0;
    const shield = kite.shieldFramesLeft > 0;
    if (shield && !this.shieldWasOn) sound.shield();
    if (boost && !this.boostWasOn) sound.boost();
    this.shieldWasOn = shield;
    this.boostWasOn = boost;
    this.farLayer.tilePositionX = state.distance * .16;
    this.paddyLayer.tilePositionX = state.distance * .72;
    this.farLayer.setAlpha(boost ? .85 : .42);
    const bob = Math.sin(kite.bobPhase) * 2.5;
    const ky = kite.y + bob;
    if (state.status === 'playing') {
      this.bank += ((kite.vx * 2 + kite.vy * 3) - this.bank) * .12;
    }
    this.kite.setPosition(kite.x, ky);
    this.kite.setAngle(10 + this.bank + Math.sin(kite.bobPhase * .7) * 3);
    const size = boost ? 66 : 60;
    this.kite.setDisplaySize(size, size * this.kite.height / this.kite.width);
    const flash = kite.invincibleFramesLeft > 0 && Math.floor(kite.invincibleFramesLeft / 7) % 2 === 0;
    this.kite.setAlpha(flash ? .5 : 1);
    this.tether.clear().lineStyle(1.25, 0xfff2c7, .78).beginPath().moveTo(kite.x, ky + 6);
    for (let i = 1; i <= 20; i++) {
      const t = i / 20;
      this.tether.lineTo(kite.x - (kite.x + 12) * t, ky + 96 * t + 47 * t * t
        + Math.sin(kite.bobPhase - t * 6) * t * 8);
    }
    this.tether.strokePath();
    this.shieldSprite.setVisible(kite.shieldFramesLeft > 0).setPosition(kite.x, ky);
    this.shieldSprite.setAlpha(.85 + Math.sin(kite.bobPhase * 2) * .12);

    // ---- coins ---------------------------------------------------------------
    // Lifecycle: live coins own their map entry. On collection the sprite is
    // retired (moved out of the map, tracked in retiredCoinSprites) and a
    // tween owns its destruction. Culling retires sprites the same way.
    const seenCoins = new Set<number>();
    for (const coin of state.coins) {
      seenCoins.add(coin.id);
      if (coin.collected) {
        // retire on first observation of the collected flag
        this.retireCoin(coin.id, (sprite) => {
          if (sprite.alpha === 1) {
            // collect animation; the tween is the sole owner of destruction
            this.tweens.add({
              targets: sprite,
              scale: 1.6,
              alpha: 0,
              y: sprite.y - 20,
              duration: 250,
              onComplete: () => this.destroySprite(sprite),
            });
            const burst = this.add.particles(coin.x, coin.y, 'spark', {
              speed: { min: 40, max: 120 },
              lifespan: 400,
              quantity: 6,
              scale: { start: 1, end: 0 },
            });
            this.time.delayedCall(500, () => burst.destroy());
          } else {
            // already animated once (missed-then-collected edge); retire fully
            this.destroySprite(sprite);
          }
        });
        continue;
      }
      let sprite = this.coinSprites.get(coin.id);
      if (!sprite) {
        sprite = this.add.image(coin.x, coin.y, 'coin-0');
        this.coinSprites.set(coin.id, sprite);
      }
      const frame = Math.floor(coin.spin) % 3;
      sprite.setTexture(`coin-${frame}`);
      sprite.setPosition(coin.x, coin.y + Math.sin(coin.spin * 0.5) * 2);
    }
    for (const id of this.coinSprites.keys()) {
      if (!seenCoins.has(id)) {
        // engine culled the coin (scrolled off-screen): retire immediately
        this.retireCoin(id, (sprite) => this.destroySprite(sprite));
      }
    }

    // ---- obstacles -----------------------------------------------------------
    const seenObstacles = new Set<number>();
    for (const obstacle of state.obstacles) {
      seenObstacles.add(obstacle.id);
      let sprite = this.obstacleSprites.get(obstacle.id);
      if (!sprite) {
        const kind = obstacle.id % 2 === 0 ? 'obstacle' : 'bird-0';
        sprite = this.add.image(obstacle.x, obstacle.y, kind);
        this.obstacleSprites.set(obstacle.id, sprite);
      }
      if (obstacle.id % 2) sprite.setTexture(`bird-${Math.floor(state.frame / 9 + obstacle.id) % 3}`);
      sprite.setPosition(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2);
      sprite.setAngle(Math.sin(state.frame / 28 + obstacle.id) * 4);
    }
    for (const [id, sprite] of this.obstacleSprites) {
      if (!seenObstacles.has(id)) {
        this.obstacleSprites.delete(id);
        this.destroySprite(sprite);
      }
    }

  }

  /**
   * Move a live coin sprite into retirement, removing it from the live map
   * FIRST so no later update can touch it. `onRetire` runs exactly once per
   * sprite; it may start the collect animation (which owns destruction) or
   * destroy the sprite outright.
   */
  private retireCoin(id: number, onRetire: (sprite: Phaser.GameObjects.Image) => void): void {
    const sprite = this.coinSprites.get(id);
    if (!sprite) return; // already retired or never existed
    this.coinSprites.delete(id);
    this.retiredCoinSprites.add(sprite);
    onRetire(sprite);
  }

  /**
   * Destroy a sprite idempotently and forget it in every tracking structure.
   * Kills any tweens still targeting it first, so tween-vs-destroy races and
   * double-destroy are both impossible.
   */
  private destroySprite(sprite: Phaser.GameObjects.Image): void {
    if (!sprite.active) {
      // already destroyed: just drop the bookkeeping
      this.retiredCoinSprites.delete(sprite);
      return;
    }
    this.tweens.killTweensOf(sprite);
    this.retiredCoinSprites.delete(sprite);
    sprite.destroy();
  }

  /**
   * Full entity cleanup — used on scene shutdown and before restarts.
   * Cancels all coin tweens, destroys every tracked sprite exactly once,
   * and leaves the maps empty. Safe to call multiple times.
   */
  private clearEntitySprites(): void {
    for (const sprite of this.retiredCoinSprites) {
      this.destroySprite(sprite);
    }
    this.retiredCoinSprites.clear();
    for (const sprite of this.coinSprites.values()) {
      this.destroySprite(sprite);
    }
    this.coinSprites.clear();
    for (const sprite of this.obstacleSprites.values()) {
      this.tweens.killTweensOf(sprite);
      sprite.destroy();
    }
    this.obstacleSprites.clear();
  }
}
