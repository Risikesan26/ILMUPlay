/**
 * WauAdventureScene — the Phaser rendering of the core game state.
 *
 * This scene owns NO game logic: every rule (scoring, collisions, lives)
 * lives in src/core/engine.ts and is stepped through the ILMUplayGameEngine
 * facade. The scene only renders state and forwards input.
 */

import Phaser from 'phaser';
import { WORLD } from '../core/engine';
import { ILMUplayGameEngine, type GameEventPayload } from '../integrations/gameEngine';
import { sound } from './sound';
import { AppShell } from '../ui/appShell';
import { createTextures } from './textures';

export class WauAdventureScene extends Phaser.Scene {
  private engine: ILMUplayGameEngine;
  private appShell: AppShell;

  private kite!: Phaser.GameObjects.Image;
  private kiteTail: Phaser.GameObjects.Image[] = [];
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

  private skyGradient!: Phaser.GameObjects.Graphics;
  private farLayer!: Phaser.GameObjects.TileSprite;
  private nearLayer!: Phaser.GameObjects.TileSprite;
  private paddyLayer!: Phaser.GameObjects.TileSprite;
  private clouds: { sprite: Phaser.GameObjects.Image; speed: number }[] = [];
  private props: { sprite: Phaser.GameObjects.Image; layer: number }[] = [];

  private scoreText!: Phaser.GameObjects.Text;
  private livesIcons: Phaser.GameObjects.Image[] = [];
  private missionBanner!: Phaser.GameObjects.Text;

  private bugToast: Phaser.GameObjects.Container | null = null;

  private disposeSubscriptions: (() => void) | null = null;

  constructor(
    engine: ILMUplayGameEngine,
    appShell: AppShell,
    private openingDiscovery?: GameEventPayload['bugDiscovered'],
  ) {
    super({ key: 'WauAdventure' });
    this.engine = engine;
    this.appShell = appShell;
  }

  create(): void {
    createTextures(this);
    const W = WORLD.width;
    const H = WORLD.height;

    // sky
    this.skyGradient = this.add.graphics();
    this.skyGradient.fillGradientStyle(0x7dd3fc, 0x7dd3fc, 0xbfdbfe, 0x93c5fd, 1);
    this.skyGradient.fillRect(0, 0, W, H);

    // parallax: far mountains, near hills, paddy
    this.farLayer = this.add.tileSprite(0, H - 190, W, 160, 'mountains-far').setOrigin(0, 0);
    this.nearLayer = this.add.tileSprite(0, H - 140, W, 120, 'hills-near').setOrigin(0, 0);

    // paddy field strip (canvas texture from textures.ts — HEADLESS-safe)
    this.paddyLayer = this.add.tileSprite(0, H - 60, W, 60, 'paddy').setOrigin(0, 0);

    // clouds
    for (let i = 0; i < 5; i++) {
      const sprite = this.add.image(
        Phaser.Math.Between(0, W),
        Phaser.Math.Between(30, 130),
        'cloud',
      ).setAlpha(0.85);
      this.clouds.push({ sprite, speed: 0.15 + Math.random() * 0.2 });
    }

    // kampung houses and trees on the near hill line
    for (let i = 0; i < 3; i++) {
      const house = this.add.image(140 + i * 320, H - 78, 'house');
      this.props.push({ sprite: house, layer: 1.2 });
    }
    for (let i = 0; i < 4; i++) {
      const tree = this.add.image(70 + i * 250, H - 72, 'tree');
      this.props.push({ sprite: tree, layer: 1.6 });
    }

    // player
    this.kite = this.add.image(WORLD.kiteStartX, WORLD.kiteStartY, 'kite');
    this.kiteTail = [0, 1, 2].map((i) =>
      this.add.image(WORLD.kiteStartX - 10, WORLD.kiteStartY + 24 + i * 10, `tail-${i}`),
    );
    this.shieldSprite = this.add.image(0, 0, 'shield').setVisible(false);

    // HUD
    this.scoreText = this.add.text(16, 12, 'SCORE 0', {
      fontFamily: '"Courier New", monospace',
      fontSize: '20px',
      color: '#F8FAFC',
      stroke: '#101321',
      strokeThickness: 4,
    });
    this.missionBanner = this.add.text(16, 38, '', {
      fontFamily: '"Courier New", monospace',
      fontSize: '13px',
      color: '#FBBF24',
      stroke: '#101321',
      strokeThickness: 3,
    });
    this.rebuildLives();

    const blur = () => {
      this.engine.pauseGame();
      this.appShell.onEnginePaused();
    };
    const discovery = ({ missionId, reason }: GameEventPayload['bugDiscovered']) => {
      sound.bugDiscovered();
      this.showBugToast(missionId, reason);
    };
    const unsubscribe = [
      this.engine.on('scoreChanged', () => sound.coin()),
      this.engine.on('lifeLost', () => sound.hit()),
      this.engine.on('gameOver', ({ finalScore }) => {
        sound.gameOver();
        this.appShell.onGameOver(finalScore);
      }),
      this.engine.on('bugDiscovered', discovery),
    ];
    const gameEvents = this.game.events;
    gameEvents.on(Phaser.Core.Events.BLUR, blur);
    this.disposeSubscriptions = () => {
      for (const remove of unsubscribe) remove();
      gameEvents.off(Phaser.Core.Events.BLUR, blur);
    };
    if (this.openingDiscovery) {
      discovery(this.openingDiscovery);
      this.openingDiscovery = undefined;
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.disconnectEngine();
      this.bugToast?.destroy();
      this.bugToast = null;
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

  private rebuildLives(): void {
    for (const icon of this.livesIcons) icon.destroy();
    this.livesIcons = [];
    const lives = this.engine.getGameState().lives;
    for (let i = 0; i < lives; i++) {
      const heart = this.add.image(WORLD.width - 20 - i * 26, 20, 'spark');
      heart.setScale(1.6).setTint(0xef4444);
      this.livesIcons.push(heart);
    }
  }

  private showBugToast(missionId: string, reason: string): void {
    if (this.bugToast) return; // one at a time
    const W = WORLD.width;
    const bg = this.add.rectangle(0, 0, 420, 74, 0x1C2235, 0.96).setStrokeStyle(2, 0xfbbf24);
    const title = this.add.text(-196, -28, 'SOMETHING IS WRONG', {
      fontFamily: '"Courier New", monospace', fontSize: '12px', color: '#FBBF24',
    });
    const body = this.add.text(-196, -8, this.wrap(reason, 46), {
      fontFamily: '"Courier New", monospace', fontSize: '12px', color: '#F8FAFC',
      wordWrap: { width: 392 },
    });
    const hint = this.add.text(-196, 44, 'Debug button (left of screen) to investigate', {
      fontFamily: '"Courier New", monospace', fontSize: '10px', color: '#6366F1',
    });
    const container = this.add.container(W / 2, 70, [bg, title, body, hint]);
    this.bugToast = container;
    this.tweens.add({ targets: container, y: 88, duration: 300, ease: 'Back.out' });
    this.time.delayedCall(4200, () => {
      this.tweens.add({
        targets: container,
        alpha: 0,
        duration: 400,
        onComplete: () => {
          container.destroy();
          this.bugToast = null;
        },
      });
    });
    void missionId;
  }

  private wrap(text: string, width: number): string {
    if (text.length <= width) return text;
    return text.slice(0, width - 3) + '...';
  }

  update(): void {
    const state = this.engine.getGameState();

    if (state.status === 'playing') {
      this.engine.step();
    }

    // ---- parallax scrolling ------------------------------------------------
    const worldSpeed = state.scrollSpeed *
      (state.kite.boostFramesLeft > 0 ? WORLD.boostMultiplier : 1);
    this.farLayer.tilePositionX += worldSpeed * 0.25;
    this.nearLayer.tilePositionX += worldSpeed * 0.5;
    this.paddyLayer.tilePositionX += worldSpeed * 1.1;
    for (const cloud of this.clouds) {
      cloud.sprite.x -= cloud.speed * (0.5 + worldSpeed * 0.05);
      if (cloud.sprite.x < -100) {
        cloud.sprite.x = WORLD.width + 100;
        cloud.sprite.y = Phaser.Math.Between(30, 130);
      }
    }
    for (const prop of this.props) {
      prop.sprite.x -= worldSpeed * (prop.layer * 0.4);
      if (prop.sprite.x < -80) prop.sprite.x = WORLD.width + Phaser.Math.Between(40, 260);
    }

    // ---- kite ---------------------------------------------------------------
    const bob = Math.sin(state.kite.bobPhase) * 3;
    this.kite.setPosition(state.kite.x, state.kite.y + bob);
    const flash = state.kite.invincibleFramesLeft > 0 &&
      Math.floor(state.kite.invincibleFramesLeft / 4) % 2 === 0;
    this.kite.setAlpha(flash ? 0.4 : 1);
    this.kite.setAngle(Math.sin(state.kite.bobPhase * 0.7) * 4);

    // tail follows with a wave
    this.kiteTail.forEach((piece, i) => {
      const trail = (i + 1) * 11;
      piece.setPosition(
        state.kite.x - trail,
        state.kite.y + bob + 22 + Math.sin(state.kite.bobPhase * 1.6 - i * 0.9) * (4 + i * 2),
      );
      piece.setAngle(Math.sin(state.kite.bobPhase * 1.6 - i * 0.9) * 18);
    });

    // shield / boost auras
    const shieldOn = state.kite.shieldFramesLeft > 0;
    this.shieldSprite.setVisible(shieldOn);
    if (shieldOn) {
      this.shieldSprite.setPosition(state.kite.x, state.kite.y + bob);
      this.shieldSprite.setScale(1 + Math.sin(this.time.now / 150) * 0.06);
      this.shieldSprite.setAlpha(0.6 + Math.sin(this.time.now / 200) * 0.2);
    }
    this.kite.setScale(
      state.kite.boostFramesLeft > 0 ? 1.12 : 1,
    );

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
        const kind = obstacle.id % 2 === 0 ? 'obstacle' : 'obstacle-bird';
        sprite = this.add.image(obstacle.x, obstacle.y, kind);
        this.obstacleSprites.set(obstacle.id, sprite);
      }
      sprite.setPosition(obstacle.x, obstacle.y);
      sprite.setAngle(Math.sin(this.time.now / 300 + obstacle.id) * 6);
    }
    for (const [id, sprite] of this.obstacleSprites) {
      if (!seenObstacles.has(id)) {
        this.obstacleSprites.delete(id);
        this.destroySprite(sprite);
      }
    }

    // ---- HUD -------------------------------------------------------------------
    this.scoreText.setText(`SCORE ${state.score}`);
    if (this.livesIcons.length !== state.lives) this.rebuildLives();
    const mission = this.engine.getMissionContext();
    if (mission) {
      this.missionBanner.setText(`MISSION: ${mission.missionTitle.toUpperCase()}`);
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
