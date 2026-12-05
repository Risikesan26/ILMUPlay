/**
 * AppShell — the standalone ILMUplay Go interface (screens 1–7).
 *
 * DOM-based screens layered around a Phaser canvas. Landscape shows the
 * full virtual console; portrait stacks the display above the controls.
 * All controls support simultaneous touches (move + action at once).
 */

import { ILMUplayGameEngine } from '../integrations/gameEngine';
import { ProgressStore } from '../storage/progress';
import {
  StudioConnection, StudioConnectionError, StudioLink, discoverStudio, studioDefault,
  type ConnectionPhase, type StudioBug, type StudioResult, type StudioLearningEvent,
} from '../integrations/studioConnection';
import { MISSIONS } from '../missions/missions';
import { sound } from '../game/sound';
import { WauAdventureScene } from '../game/wauAdventureScene';
import { WORLD, InputState } from '../core/engine';
import Phaser from 'phaser';
import './flight.css';

export type ScreenId =
  | 'library' | 'console'
  | 'complete';

const FLIGHT_LENGTH = 1200;
const objectives: Record<string, string> = {
  m1: 'Climb above the coin trail',
  m2: 'Collect a gold coin',
  m3: 'Brush an obstacle without a shield',
  m4: 'Count the opening obstacles',
  m5: 'Shield before you touch an obstacle',
};

export class AppShell {
  private root: HTMLElement;
  private engine: ILMUplayGameEngine;
  private progress: ProgressStore;
  private studio = StudioConnection.restore();
  private studioLink: StudioLink | null = null;
  private connectionPhase: ConnectionPhase = this.studio ? 'connected' : 'disconnected';
  private studioModal: HTMLElement | null = null;
  private pairingCleanup: (() => void) | null = null;
  private bugOverlay: HTMLElement | null = null;
  private bugStatus: HTMLElement | null = null;
  private bugConnect: HTMLElement | null = null;
  private bug: StudioBug | null = null;
  private bugPoll: ReturnType<typeof setTimeout> | null = null;

  private phaserGame: Phaser.Game | null = null;
  private scene: WauAdventureScene | null = null;
  private consoleControls: AbortController | null = null;
  private readonly lifetime = new window.AbortController();
  private gameOverOverlay: HTMLElement | null = null;
  private currentScreen: ScreenId = 'library';
  private consoleInput = NEUTRAL();
  private resetConsoleControls: (() => void) | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.progress = new ProgressStore();
    this.engine = new ILMUplayGameEngine({ progressStore: this.progress });
    this.showLibrary();
    this.bindGlobalKeys();
    this.watchAppLifecycle();
    this.startHeartbeat();
  }

  /**
   * The link supervisor keeps the Studio connection alive: transient network
   * failures retry with backoff, stale sessions recover via the trusted
   * device credential, and only a revoked pairing is terminal. This replaces
   * a plain heartbeat and stops the "connected" indicator from flapping.
   */
  private startHeartbeat(): void {
    this.studioLink?.stop();
    this.studioLink = null;
    const trusted = StudioConnection.restoreTrusted();
    if (!this.studio || !trusted) return;
    this.studioLink = new StudioLink(
      this.studio,
      trusted,
      (phase, connection) => {
        this.connectionPhase = phase;
        this.studio = connection;
        this.updateConnectionStatus();
        if (phase === 'unpaired') this.forgetStudio();
      },
      (state) => this.drainLearningEvents(state.learningEvents ?? []),
    );
  }

  /** Reflect the connection phase in the library header button. */
  private updateConnectionStatus(): void {
    const link = this.root.querySelector('.flight-link');
    if (link instanceof HTMLElement) {
      const labels: Record<ConnectionPhase, string> = {
        connected: 'Studio connection',
        reconnecting: 'Reconnecting…',
        disconnected: 'Studio offline',
        unpaired: 'Connect Studio',
      };
      link.textContent = labels[this.connectionPhase];
    }
  }

  /**
   * Learning events reported by Studio (LEARN/PREDICT stages). The only one
   * that changes Go's persistent progress is a passed concept check, which
   * awards the UNDERSTAND stage of the learning cycle.
   */
  private drainLearningEvents(events: StudioLearningEvent[]): void {
    for (const event of events) {
      if (event.type === 'conceptCheck' && event.correct) {
        this.engine.markUnderstood(event.mission);
      } else if (event.type === 'resetProgress') {
        this.resetAllTasks(false, false);
      }
    }
  }

  /** Reset all mission progress on Go and optionally sync the reset back to Studio. */
  private resetAllTasks(notifyStudio: boolean, startMissionOne: boolean): void {
    this.progress.reset();
    localStorage.removeItem('ilmuplay-go-unfixed-bug');
    this.clearBugOverlay();
    this.screens.get('complete')?.remove();
    this.screens.delete('complete');
    this.engine.loadMission('m1');
    if (notifyStudio && this.studio) {
      void this.studio.resetProgress().catch(() => undefined);
    }
    if (startMissionOne) {
      this.startConsole('m1');
    } else {
      this.showLibrary();
    }
  }

  // -- static structure -------------------------------------------------------

  private el(tag: string, className: string, text = ''): HTMLElement {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }

  // -- screen management --------------------------------------------------------

  private screens = new Map<ScreenId, HTMLElement>();

  private registerScreen(id: ScreenId, node: HTMLElement): void {
    this.screens.get(id)?.remove();
    node.classList.add('ipg-screen');
    this.root.appendChild(node);
    this.screens.set(id, node);
  }

  showScreen(id: ScreenId): void {
    for (const [key, node] of this.screens) {
      node.classList.toggle('ipg-hidden', key !== id);
    }
    const leavingConsole = this.currentScreen === 'console' && id !== 'console';
    this.currentScreen = id;
    if (id !== 'console' && this.phaserGame) {
      this.engine.pauseGame();
    }
    // QA fix (stuck controls): leaving the console (debug, complete, modals
    // via screen switches) must release held inputs.
    if (leavingConsole) this.resetInput();
  }

  private showLibrary(): void {
    this.destroyPhaser();
    const screen = this.el('div', 'flight-home');
    const header = this.el('header', 'flight-header');
    const brand = this.el('div', 'flight-brand', 'ILMUplay');
    brand.appendChild(this.el('span', '', 'GO'));
    const studio = this.el('button', 'flight-link', this.studio ? 'Studio connection' : 'Connect Studio');
    studio.addEventListener('click', () => this.showStudioPairing());
    header.append(brand, studio);
    const hero = this.el('section', 'flight-hero');
    const kite = document.createElement('img');
    kite.src = 'assets/wau-bulan.png';
    kite.alt = '';
    kite.className = 'cover-kite';
    const copy = this.el('div', 'flight-copy');
    const title = this.el('h1', 'hero-title', 'Wau');
    title.appendChild(this.el('em', '', 'Adventure'));
    const next = this.nextPlayableMission();
    const play = this.el('button', 'take-flight', next ? 'Take flight' : 'Free flight');
    play.appendChild(this.el('span', '', '→'));
    play.addEventListener('click', () => { sound.unlock(); sound.uiClick(); this.startConsole(next?.missionId ?? null); });
    const guide = this.el('button', 'guide-link', 'Flight guide');
    guide.addEventListener('click', () => this.showHowToPlay());
    const actions = this.el('div', 'cover-actions');
    actions.append(play, guide);
    copy.append(this.el('div', 'flight-location', 'Kelantan, Malaysia'), title,
      this.el('p', 'cover-description', 'Fly a traditional wau bulan over the rice fields. Follow the gold, ride the breeze, and mend your kite’s code.'), actions);
    hero.append(kite, copy);
    const footer = this.el('footer', 'flight-log');
    const completed = this.progress.completedMissionIds('wau-adventure').length;
    const log = this.el('div', 'log-entry');
    log.append(this.el('small', '', 'Flight log'), this.el('strong', '', next?.title ?? 'Free flight unlocked'));
    const progress = this.el('div', 'log-entry');
    progress.append(this.el('small', '', 'Missions repaired'), this.el('strong', '', `${completed} / ${MISSIONS.length}`));
    const best = this.el('div', 'log-entry');
    best.append(this.el('small', '', 'Best score'), this.el('strong', '', String(this.progress.get().games['wau-adventure']?.bestScore ?? 0)));
    const reset = this.el('button', 'reset-link', 'Reset progress');
    reset.addEventListener('click', () => {
      if (!window.confirm('Reset all progress? This cannot be undone.')) return;
      this.progress.reset();
      localStorage.removeItem('ilmuplay-go-unfixed-bug');
      this.showLibrary();
    });
    footer.append(log, progress, best, reset);
    screen.append(header, hero, footer);
    this.registerScreen('library', screen);
    this.showScreen('library');
  }

  private showHowToPlay(): void {
    const modal = this.el('div', 'ipg-modal');
    const card = this.el('div', 'ipg-card');
    card.appendChild(this.el('div', 'ipg-title', 'How to Play'));
    const list = this.el('div', 'ipg-sub guide-list');
    for (const [name, detail] of [
      ['Steer', 'Slide the thumbstick gently to trim your flight, or push it to the edge for a sharper turn.'],
      ['Shield · A', 'Raise your shield as you approach a bird or storm cloud. The ring shows when it is ready again.'],
      ['Boost · B', 'Catch the wind to cover ground faster. Collect three coins in a row to recharge both abilities.'],
      ['Repair', 'A discovered bug pauses your flight. Edit the code in Connected Studio and choose Run Code.'],
    ] as const) {
      const item = this.el('p', '');
      item.append(this.el('strong', '', name), document.createTextNode(detail));
      list.appendChild(item);
    }
    card.appendChild(list);
    const close = this.el('button', 'ipg-btn', 'Got it');
    close.addEventListener('click', () => modal.remove());
    card.appendChild(this.el('div', 'ipg-row')).appendChild(close);
    modal.appendChild(card);
    this.root.appendChild(modal);
  }

  private nextPlayableMission() {
    for (const mission of MISSIONS) {
      if (!this.progress.isCompleted('wau-adventure', mission.missionId)) {
        // only offer it if unlocked
        const required = mission.unlockCondition.requiresMissionCompleted;
        if (!required || this.progress.isCompleted('wau-adventure', required)) {
          return mission;
        }
      }
    }
    return null;
  }

  // -- Screen 4: virtual console -----------------------------------------------------

  private startConsole(missionId: string | null): void {
    const consoleNode = this.el('div', 'ipg-console');

    const device = this.el('div', 'ipg-device');

    const left = this.el('div', 'ipg-controls-left');
    const stick = this.el('div', 'ipg-joystick');
    stick.setAttribute('aria-label', 'Steer the kite with the joystick');
    stick.appendChild(this.el('span', 'ipg-joystick-knob'));
    left.append(stick, this.el('span', 'ipg-control-caption', 'Steer'));

    const sysBtns = this.el('div', 'ipg-toolbar');
    const mkSys = (label: string, handler: () => void, accent = false): HTMLElement => {
      const btn = this.el('button', `ipg-btn small${accent ? ' accent' : ''}`, label);
      btn.addEventListener('click', (e) => { e.stopPropagation(); sound.unlock(); sound.uiClick(); handler(); });
      return btn;
    };
    const menu = mkSys('Ⅱ', () => this.togglePause());
    menu.setAttribute('aria-label', 'Pause flight');
    sysBtns.appendChild(menu);
    device.appendChild(left);

    // right: A/B buttons
    const right = this.el('div', 'ipg-controls-right');
    const ab = this.el('div', 'ipg-ab');
    const aBtn = this.el('button', 'ipg-ab-btn ipg-a', 'A');
    const bBtn = this.el('button', 'ipg-ab-btn ipg-b', 'B');
    for (const [button, action] of [[aBtn, 'Shield'], [bBtn, 'Boost']] as const) {
      button.setAttribute('aria-label', action + ' (' + button.textContent + ')');
      const group = this.el('div', 'ipg-action');
      group.append(button, this.el('span', 'ipg-control-caption', action));
      ab.appendChild(group);
    }
    right.appendChild(ab);
    // centre: screen frame with Phaser canvas
    const frame = this.el('div', 'ipg-screen-frame');
    const bezel = this.el('div', 'ipg-screen-bezel');
    const ribbon = this.el('div', 'ipg-ribbon');
    const missionChip = this.el('div', 'ipg-chip warn', missionId ? objectives[missionId] : 'Fly the 1,200 m route');
    ribbon.appendChild(missionChip);
    const stateChip = this.el('div', 'ipg-chip', 'SCORE 0');
    ribbon.appendChild(stateChip);
    const tailwind = this.el('div', 'flight-tailwind');
    tailwind.setAttribute('role', 'status');
    device.appendChild(tailwind);
    const route = this.el('div', 'route-meter');
    const line = this.el('span', 'route-fill');
    route.appendChild(line);
    ribbon.appendChild(route);
    device.appendChild(ribbon);
    frame.appendChild(bezel);

    device.append(frame, right, sysBtns);
    consoleNode.appendChild(device);

    this.destroyPhaser();
    this.resetInput();
    this.registerScreen('console', consoleNode);
    this.showScreen('console');
    const controls = new window.AbortController();
    this.consoleControls = controls;

    // mount the game
    if (missionId) {
      this.engine.loadMission(missionId);
    } else {
      // QA fix (Free Flight): no active debugging mission; previously
      // repaired student programs keep driving their mechanics.
      this.engine.clearMission();
    }

    const stopDiscoveries = this.engine.on('bugDiscovered', ({ missionId: found }) => this.onBugDiscovered(found));
    controls.signal.addEventListener('abort', stopDiscoveries, { once: true });
    this.engine.startGame();

    const scene = new WauAdventureScene(this.engine, this);
    this.scene = scene;
    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: bezel,
      width: WORLD.width,
      height: WORLD.height,
      transparent: true,
      scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.NO_CENTER },
      fps: { target: 60 },
      scene: [scene],
    });
    this.bindConsoleControls(stick, aBtn, bBtn, stateChip, line, missionChip, tailwind, controls.signal);
    if (missionId && localStorage.getItem('ilmuplay-go-unfixed-bug') === missionId) {
      this.onBugDiscovered(missionId);
    }
  }

  private pauseOverlay: HTMLElement | null = null;

  private bindConsoleControls(
    stick: HTMLElement,
    aBtn: HTMLElement,
    bBtn: HTMLElement,
    stateChip: HTMLElement,
    line: HTMLElement,
    missionChip: HTMLElement,
    tailwind: HTMLElement,
    signal: AbortSignal,
  ): void {
    let stickPointer: number | null = null;
    const held = new Map<number, 'shield' | 'boost'>();
    const options = { signal };
    const centerStick = () => {
      stickPointer = null;
      Object.assign(this.consoleInput, { up:false, down:false, left:false, right:false, stickX:0, stickY:0 });
      stick.classList.remove('active');
      stick.style.removeProperty('--joy-x');
      stick.style.removeProperty('--joy-y');
    };
    const moveStick = (event: PointerEvent) => {
      if (event.pointerId !== stickPointer) return;
      const rect = stick.getBoundingClientRect();
      const travel = Math.max(1, rect.width * .25);
      const x = event.clientX - (rect.left + rect.width / 2);
      const y = event.clientY - (rect.top + rect.height / 2);
      const distance = Math.hypot(x, y);
      const scale = Math.min(1, travel / Math.max(1, distance));
      stick.style.setProperty('--joy-x', `${x * scale}px`);
      stick.style.setProperty('--joy-y', `${y * scale}px`);
      const deadZone = travel * .30;
      Object.assign(this.consoleInput, {
        stickX: Math.abs(x) > deadZone ? x * scale / travel : 0,
        stickY: Math.abs(y) > deadZone ? y * scale / travel : 0,
        up: y < -deadZone, down: y > deadZone,
        left: x < -deadZone, right: x > deadZone,
      });
    };
    stick.addEventListener('pointerdown', (event) => {
      if (stickPointer !== null || event.button !== 0) return;
      stickPointer = event.pointerId;
      stick.setPointerCapture(event.pointerId);
      stick.classList.add('active');
      sound.unlock();
      moveStick(event);
    }, options);
    stick.addEventListener('pointermove', moveStick, options);
    const releaseStick = (event: PointerEvent) => {
      if (event.pointerId === stickPointer) centerStick();
    };
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      stick.addEventListener(end, releaseStick, options);
    }
    const bindAction = (button: HTMLElement, action: 'shield' | 'boost') => {
      button.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        held.set(event.pointerId, action);
        button.setPointerCapture(event.pointerId);
        this.consoleInput[action] = true;
        button.classList.add('active');
        sound.unlock();
      }, options);
      const release = (event: PointerEvent) => {
        held.delete(event.pointerId);
        const active = Array.from(held.values()).includes(action);
        this.consoleInput[action] = active;
        button.classList.toggle('active', active);
      };
      for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
        button.addEventListener(end, release, options);
      }
    };
    bindAction(aBtn, 'shield');
    bindAction(bBtn, 'boost');
    this.resetConsoleControls = () => {
      centerStick();
      held.clear();
      aBtn.classList.remove('active');
      bBtn.classList.remove('active');
    };

    const landscape = stick.closest<HTMLElement>('.ipg-console');
    const missionId = this.engine.getMissionContext()?.currentMission;
    let previousDistance = -1;
    const sync = (): void => {
      if (signal.aborted) return;
      const touch = this.consoleInput;
      this.engine.setInput({
        up: touch.up, down: touch.down,
        left: touch.left, right: touch.right,
        shield: touch.shield, boost: touch.boost,
        stickX: touch.stickX,
        stickY: touch.stickY,
      });
      const state = this.engine.getGameState();
      if (previousDistance !== state.distance && landscape) {
        const drift = Math.sin(state.distance / 5600);
        landscape.style.setProperty('--horizon', `${50 + drift * 28}%`);
        landscape.style.setProperty('--fields', `${50 + drift * 43}%`);
        previousDistance = state.distance;
      }
      const metres = Math.floor(state.distance / 12);
      const bonus = state.frame - state.lastTailwindFrame < 130 ? 'Tailwind · Powers recharged' : '';
      if (tailwind.textContent !== bonus) tailwind.textContent = bonus;
      const summary = `${metres.toLocaleString()} m　·　${state.score} coins　·　${Math.max(0, state.lives)} ♥`;
      if (stateChip.textContent !== summary) stateChip.textContent = summary;
      line.style.transform = `scaleX(${Math.min(1, metres / FLIGHT_LENGTH)})`;
      aBtn.style.setProperty('--charge', `${(1 - state.kite.shieldRecharge / WORLD.shieldRechargeFrames) * 100}%`);
      bBtn.style.setProperty('--charge', `${(1 - state.kite.boostRecharge / WORLD.boostRechargeFrames) * 100}%`);
      aBtn.classList.toggle('engaged', state.kite.shieldFramesLeft > 0);
      bBtn.classList.toggle('engaged', state.kite.boostFramesLeft > 0);
      if (state.status === 'playing' && this.currentScreen === 'console') {
        if (!missionId || this.progress.isCompleted('wau-adventure', missionId)) {
          if (missionChip.textContent !== 'Fly the 1,200 m route') missionChip.textContent = 'Fly the 1,200 m route';
          if (metres >= FLIGHT_LENGTH && !this.gameOverOverlay) {
            this.engine.pauseGame();
            this.progress.recordBestScore('wau-adventure', state.score);
            this.showFlightResult(state.score, true);
          }
        }
      }
      requestAnimationFrame(sync);
    };
    requestAnimationFrame(sync);
  }

  private resetInput(): void {
    this.consoleInput = NEUTRAL();
    this.resetConsoleControls?.();
    this.engine.setInput(this.consoleInput);
  }

  private togglePause(): void {
    if (this.bug || this.studioModal || this.gameOverOverlay) return;
    const state = this.engine.getGameState();
    if (state.status === 'playing') {
      this.engine.pauseGame();
      this.showPauseOverlay();
    } else if (state.status === 'paused') {
      this.engine.resumeGame();
      this.pauseOverlay?.remove();
      this.pauseOverlay = null;
    }
  }

  private showPauseOverlay(): void {
    this.pauseOverlay?.remove();
    const overlay = this.el('div', 'ipg-modal');
    const card = this.el('div', 'ipg-card');
    card.appendChild(this.el('div', 'ipg-title', 'Paused'));
    const row = this.el('div', 'ipg-row');
    const resume = this.el('button', 'ipg-btn primary', 'Resume');
    resume.addEventListener('click', () => { this.togglePause(); });
    const restart = this.el('button', 'ipg-btn', 'Restart');
    restart.addEventListener('click', () => { this.restartRun(); });
    const exit = this.el('button', 'ipg-btn', 'Library');
    exit.addEventListener('click', () => { this.pauseOverlay?.remove(); this.pauseOverlay = null; this.showLibrary(); });
    const pair = this.el('button', 'ipg-btn', 'Studio connection');
    pair.addEventListener('click', () => this.showStudioPairing());
    const mute = this.el('button', 'ipg-btn', sound.isMuted() ? 'Sound off' : 'Sound on');
    mute.addEventListener('click', () => {
      this.toggleSound();
      mute.textContent = sound.isMuted() ? 'Sound off' : 'Sound on';
    });
    row.append(resume, restart, pair, mute, exit);
    card.appendChild(row);
    overlay.appendChild(card);
    this.root.appendChild(overlay);
    this.pauseOverlay = overlay;
  }

  private restartRun(): void {
    if (this.bug || this.studioModal) return;
    this.gameOverOverlay?.remove();
    this.gameOverOverlay = null;
    this.resetInput();
    this.engine.resetGame();
    this.pauseOverlay?.remove();
    this.pauseOverlay = null;
  }

  private toggleSound(): void {
    sound.setMuted(!sound.isMuted());
  }

  onEnginePaused(): void {
    if (this.currentScreen === 'console' && !this.bug && !this.gameOverOverlay && !this.studioModal && !this.pauseOverlay && this.engine.getGameState().status === 'paused') {
      this.showPauseOverlay();
    }
  }

  onGameOver(score: number): void {
    this.showFlightResult(score, false);
  }

  private showFlightResult(score: number, landed: boolean): void {
    if (this.currentScreen !== 'console' || this.bug || this.gameOverOverlay) return;
    this.pauseOverlay?.remove();
    this.pauseOverlay = null;
    this.resetInput();
    const overlay = this.el('div', 'ipg-modal');
    const card = this.el('div', 'ipg-card');
    card.appendChild(this.el('div', 'flight-location', 'Flight log'));
    card.appendChild(this.el('div', 'ipg-title', landed ? 'Back on the ground' : 'Flight ended'));
    card.appendChild(this.el('div', 'ipg-sub', `${Math.floor(this.engine.getGameState().distance / 12).toLocaleString()} m flown over Kelantan`));
    card.appendChild(this.el('div', 'ipg-sub', `Final score: ${score}`));
    const best = this.progress.get().games['wau-adventure']?.bestScore ?? 0;
    card.appendChild(this.el('div', 'ipg-sub', `Best: ${Math.max(best, score)}`));
    const row = this.el('div', 'ipg-row');
    const again = this.el('button', 'ipg-btn primary', 'Fly Again');
    again.addEventListener('click', () => this.restartRun());
    const lib = this.el('button', 'ipg-btn', 'Library');
    lib.addEventListener('click', () => this.showLibrary());
    row.append(again, lib);
    card.appendChild(row);
    overlay.appendChild(card);
    this.root.appendChild(overlay);
    this.gameOverOverlay = overlay;
  }

  private onBugDiscovered(missionId: string): void {
    const context = this.engine.getMissionContext();
    if (this.currentScreen !== 'console' || this.bug || context?.currentMission !== missionId ||
        this.progress.isCompleted('wau-adventure', missionId)) return;
    localStorage.setItem('ilmuplay-go-unfixed-bug', missionId);
    // Deterministic id: a reconnected Go re-opens the SAME bug so Studio keeps
    // the student's saved draft (drafts are keyed by this id) instead of
    // treating the mission as brand new.
    this.bug = {
      id: `wau-adventure:${missionId}`,
      mission: missionId,
      title: context.missionTitle,
      concept: context.programmingConcept,
      objective: context.learningObjective,
      observed: context.observedBehaviour,
      expected: context.expectedBehaviour,
      starter: context.studentCode,
    };
    this.engine.pauseGame();
    this.resetInput();
    this.pauseOverlay?.remove();
    this.pauseOverlay = null;
    sound.bugDiscovered();

    const modal = this.el('div', 'ipg-modal ipg-bug');
    modal.setAttribute('role', 'alertdialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'ipg-found-title');
    modal.setAttribute('aria-describedby', 'ipg-found-instruction');
    const card = this.el('div', 'ipg-card ipg-bug-card');
    const title = this.el('h1', 'ipg-bug-title', context.missionTitle);
    title.id = 'ipg-found-title';
    const instruction = this.el('p', 'ipg-bug-instruction',
      'Your game is paused. Open Connected Studio on a computer, fix the code, then choose Test on Go.');
    instruction.id = 'ipg-found-instruction';
    const notes = this.el('div', 'ipg-bug-grid');
    for (const [label, detail, css] of [
      ['What happened', context.observedBehaviour, ''],
      ['What should happen', context.expectedBehaviour, 'expected'],
    ] as const) {
      const note = this.el('p', `ipg-bug-note ${css}`);
      note.append(this.el('strong', '', label), document.createTextNode(detail));
      notes.appendChild(note);
    }
    const status = this.el('p', 'ipg-bug-status');
    status.setAttribute('role', 'status');
    const connect = this.el('button', 'ipg-btn accent', 'Connect Studio');
    connect.addEventListener('click', () => this.showStudioPairing());
    card.append(this.el('div', 'ipg-bug-label', 'BUG FOUND  ·  FLIGHT PAUSED'), title, notes, instruction, status, connect);
    modal.appendChild(card);
    this.bugStatus = status;
    this.bugConnect = connect;
    this.bugOverlay = modal;
    this.screens.get('console')?.setAttribute('inert', '');
    this.root.appendChild(modal);
    connect.focus();
    this.startStudioPolling();
  }

  private showStudioPairing(): void {
    if (this.studioModal) return;
    const fromConsole = this.currentScreen === 'console';
    if (fromConsole) {
      this.engine.pauseGame();
      this.resetInput();
    }
    const modal = this.el('div', 'ipg-modal ipg-studio-modal');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Connect Studio');
    const card = this.el('div', 'ipg-card');
    modal.appendChild(card);
    this.studioModal = modal;
    this.screens.get(this.currentScreen)?.setAttribute('inert', '');
    this.bugOverlay?.setAttribute('inert', '');
    this.root.appendChild(modal);

    const trusted = StudioConnection.restoreTrusted();
    if (trusted) {
      this.showReconnecting(card, trusted, fromConsole);
    } else {
      this.showCodeEntry(card, fromConsole);
    }
  }

  /** Try the saved trusted credential first — this is the normal startup path. */
  private showReconnecting(card: HTMLElement, trusted: NonNullable<ReturnType<typeof StudioConnection.restoreTrusted>>, fromConsole: boolean): void {
    card.appendChild(this.el('div', 'ipg-title', 'Reconnecting to Studio…'));
    const status = this.el('div', 'ipg-bug-status', 'Looking for your Studio.');
    status.setAttribute('role', 'status');
    card.appendChild(status);
    const spinner = this.el('div', 'ipg-pair-spinner');
    card.appendChild(spinner);

    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    const stopRetrying = () => {
      cancelled = true;
      if (retryTimer !== null) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
    };
    this.pairingCleanup = stopRetrying;

    const newCode = this.el('button', 'ipg-btn accent', 'Enter new code');
    newCode.addEventListener('click', () => {
      stopRetrying();
      this.forgetStudio();
      this.showCodeEntry(card, fromConsole);
    });
    const back = this.el('button', 'ipg-btn', 'Back');
    back.addEventListener('click', () => {
      stopRetrying();
      this.closeStudioPairing();
    });
    const row = this.el('div', 'ipg-row');
    row.append(newCode, back);
    card.appendChild(row);

    let tries = 0;
    const attempt = () => {
      if (cancelled || this.studioModal !== modal()) return;
      void StudioConnection.reconnect(trusted).then((connection) => {
        if (cancelled || this.studioModal !== modal()) return;
        this.studio = connection;
        this.startHeartbeat();
        this.closeStudioPairing();
        if (this.bug) this.startStudioPolling();
        else if (!fromConsole) this.showLibrary();
      }).catch((error: unknown) => {
        if (cancelled || this.studioModal !== modal()) return;
        if (error instanceof StudioConnectionError && error.status === 403) {
          // Pairing revoked or unknown: clear stale device and fall back to the six-digit screen.
          stopRetrying();
          this.forgetStudio();
          this.showCodeEntry(card, fromConsole);
          return;
        }
        tries += 1;
        status.textContent = 'Can’t reach Studio yet. Trying again…';
        // Exponential backoff, capped at 10 seconds.
        retryTimer = setTimeout(attempt, Math.min(1000 * 2 ** Math.min(tries, 4), 10_000));
      });
    };
    attempt();
    function modal(): HTMLElement | null {
      return card.closest('.ipg-modal');
    }
  }

  /** Six-digit code entry: the only screen a student sees on first use. */
  private showCodeEntry(card: HTMLElement, fromConsole: boolean): void {
    card.innerHTML = '';
    card.appendChild(this.el('div', 'ipg-title', 'Connect to ILMUplay Studio'));
    card.appendChild(this.el('div', 'ipg-sub', 'Enter the 6-digit code shown on your laptop.'));

    const digitsRow = this.el('div', 'ipg-code-row');
    const boxes: HTMLElement[] = [];
    for (let i = 0; i < 6; i += 1) {
      const box = this.el('span', 'ipg-code-digit', '·');
      box.setAttribute('aria-hidden', 'true');
      digitsRow.appendChild(box);
      boxes.push(box);
    }
    digitsRow.setAttribute('role', 'group');
    digitsRow.setAttribute('aria-label', 'Six digit connection code');
    card.appendChild(digitsRow);

    const status = this.el('div', 'ipg-bug-status');
    status.setAttribute('role', 'status');
    card.appendChild(status);

    // Optional Studio address: lets a student reach a deployed Studio (e.g.
    // https://ilmuplay.vercel.app) instead of only the LAN-discovered laptop.
    // Pre-filled from the trusted pairing or the build-time default.
    const addressForm = document.createElement('form');
    const addressLabel = this.el('label', 'ipg-studio-label', 'Studio address');
    const addressInput = document.createElement('input');
    addressInput.className = 'ipg-studio-input';
    addressInput.autocapitalize = 'off';
    addressInput.autocomplete = 'off';
    addressInput.spellcheck = false;
    addressInput.placeholder = 'auto-discover on this Wi-Fi';
    addressInput.value = StudioConnection.restoreTrusted()?.baseUrl ?? studioDefault ?? '';
    addressLabel.appendChild(addressInput);
    addressForm.appendChild(addressLabel);
    addressForm.addEventListener('submit', (event) => event.preventDefault());
    card.appendChild(addressForm);

    const entered: string[] = [];
    const submit = this.el('button', 'ipg-btn accent', 'Connect') as HTMLButtonElement;
    submit.setAttribute('disabled', '');
    const back = this.el('button', 'ipg-btn', 'Back');
    back.addEventListener('click', () => this.closeStudioPairing());

    const render = () => {
      boxes.forEach((box, i) => {
        box.textContent = entered[i] ?? '·';
        box.classList.toggle('filled', i < entered.length);
      });
      submit.toggleAttribute('disabled', entered.length !== 6);
    };
    const press = (digit: string) => {
      if (entered.length >= 6) return;
      sound.uiClick();
      entered.push(digit);
      render();
    };
    const backspace = () => {
      entered.pop();
      render();
    };
    const clear = () => {
      entered.length = 0;
      render();
    };

    const keypad = this.el('div', 'ipg-keypad');
    for (const digit of ['1', '2', '3', '4', '5', '6', '7', '8', '9']) {
      const key = this.el('button', 'ipg-key', digit);
      key.addEventListener('click', () => press(digit));
      keypad.appendChild(key);
    }
    const del = this.el('button', 'ipg-key', '⌫');
    del.setAttribute('aria-label', 'Delete last digit');
    del.addEventListener('click', backspace);
    const zero = this.el('button', 'ipg-key', '0');
    zero.addEventListener('click', () => press('0'));
    const clr = this.el('button', 'ipg-key', 'C');
    clr.setAttribute('aria-label', 'Clear all digits');
    clr.addEventListener('click', clear);
    keypad.append(del, zero, clr);
    card.appendChild(keypad);

    const submitCode = () => {
      if (entered.length !== 6) return;
      submit.disabled = true;
      keypad.setAttribute('inert', '');
      status.textContent = 'Connecting…';
      const typed = addressInput.value.trim();
      const trustedBase = StudioConnection.restoreTrusted()?.baseUrl;
      const findStudio = typed
        ? Promise.resolve(typed)
        : trustedBase
          ? Promise.resolve(trustedBase)
          : discoverStudio((searched, total) => {
            status.textContent = `Looking for Studio on this Wi-Fi… (${searched}/${total})`;
          }).catch(() => null);
      void Promise.resolve(findStudio).then((origin) => {
        if (!origin) throw new StudioConnectionError('Can’t find Studio on this Wi-Fi. Enter the Studio address (e.g. https://ilmuplay.vercel.app) or make sure Connected Studio is open on your laptop.', 0);
        status.textContent = 'Connecting…';
        return StudioConnection.pair(origin, entered.join(''));
      }).then((connection) => {
        this.studio = connection;
        this.startHeartbeat();
        this.closeStudioPairing();
        if (this.bug) this.startStudioPolling();
        else if (!fromConsole) this.showLibrary();
      }).catch((error: unknown) => {
        keypad.removeAttribute('inert');
        submit.disabled = false;
        status.textContent = error instanceof Error ? error.message : 'Could not connect.';
      });
    };
    submit.addEventListener('click', submitCode);
    const keyHandler = (event: KeyboardEvent) => {
      if (/^[0-9]$/.test(event.key)) { press(event.key); event.preventDefault(); }
      else if (event.key === 'Backspace') { backspace(); event.preventDefault(); }
      else if (event.key === 'Delete' || event.key === 'Escape') { clear(); event.preventDefault(); }
      else if (event.key === 'Enter') { submitCode(); event.preventDefault(); }
    };
    window.addEventListener('keydown', keyHandler, { signal: this.lifetime.signal });
    this.pairingCleanup = () => window.removeEventListener('keydown', keyHandler);

    const row = this.el('div', 'ipg-row');
    row.append(submit, back);
    card.appendChild(row);
    render();
    submit.focus();
  }

  private closeStudioPairing(resume = true): void {
    this.studioModal?.remove();
    this.studioModal = null;
    this.pairingCleanup?.();
    this.pairingCleanup = null;
    this.bugOverlay?.removeAttribute('inert');
    if (this.bug) {
      this.bugConnect?.focus();
      return;
    }
    this.screens.get(this.currentScreen)?.removeAttribute('inert');
    if (resume && this.currentScreen === 'console' && !this.pauseOverlay && !document.hidden) this.engine.resumeGame();
  }

  private forgetStudio(): void {
    this.studioLink?.stop();
    this.studioLink = null;
    this.studio = null;
    StudioConnection.forget();
    if (this.bug) this.startStudioPolling();
    else if (this.currentScreen === 'library' && !this.studioModal) this.showLibrary();
  }

  private startStudioPolling(): void {
    if (this.bugPoll !== null) clearTimeout(this.bugPoll);
    const bug = this.bug;
    const status = this.bugStatus;
    if (!bug || !status || !this.bugConnect) return;
    this.bugConnect.textContent = this.studio ? 'Studio Connection' : 'Connect Studio';
    if (!this.studio) {
      status.textContent = 'Connect Go to Studio to unlock this flight.';
      return;
    }
    let publishedWith: StudioConnection | null = null;
    let checked: { id: string; result: StudioResult } | undefined;
    // The poll reads this.studio live each cycle: the link supervisor may
    // rotate the connection (token refresh) mid-mission, and a captured
    // stale object would 401 forever and stall the mission.
    const active = () => this.bug === bug && this.studio !== null;
    const poll = async () => {
      const studio = this.studio;
      if (!studio) return;
      try {
        if (publishedWith !== studio) {
          // First contact, or the session was re-established after a drop:
          // the (new) server session needs the bug brief again.
          status.textContent = 'Sending this mission to Studio…';
          await studio.open(bug);
          publishedWith = studio;
          if (!active()) return;
        }
        const state = await studio.state();
        if (!active()) return;
        if (state.draft) {
          if (checked?.id !== state.draft.id) {
            const result = this.engine.validateSolution(state.draft.source);
            if (!result) return;
            if (result.passed) this.engine.applyStudentCode(state.draft.source);
            checked = { id: state.draft.id, result: {
              passed: result.passed, passedTests: result.passedTests, totalTests: result.totalTests,
              feedback: (result.passed ? result.feedback : `${result.actualBehaviour} ${result.feedback}`).slice(0, 2000),
            } };
          }
          await studio.report(bug.id, checked.id, checked.result);
          if (!active()) return;
          if (checked.result.passed) {
            this.finishStudioMission(bug.mission);
            return;
          }
          status.textContent = 'The bug is still there. Check the feedback in Studio and try again.';
        } else if (state.result?.passed && checked?.result.passed) {
          this.finishStudioMission(bug.mission);
          return;
        } else {
          status.textContent = state.result
            ? 'The bug is still there. Check the feedback in Studio and try again.'
            : 'Mission open in Studio. Waiting for a tested fix…';
        }
      } catch (error) {
        if (!active()) return;
        if (checked?.result.passed) {
          // The phone has already verified, applied and persisted this exact repair.
          this.finishStudioMission(bug.mission);
          return;
        }
        if (error instanceof StudioConnectionError && error.status === 401) {
          // The session token went stale (e.g. Studio restarted). The link
          // supervisor re-authenticates with the saved device credential;
          // keep the mission open and keep polling until it recovers.
          status.textContent = 'Reconnecting to Studio…';
          this.studioLink?.requestRecovery();
          await this.waitForLinkRecovery();
          if (!active()) return;
        } else {
          // Transient Wi-Fi hiccups: keep the mission open and retry. The
          // pairing is never dropped for a network failure.
          status.textContent = 'Studio connection interrupted. Retrying…';
        }
      }
      if (active()) this.bugPoll = setTimeout(() => { void poll(); }, 350);
    };
    void poll();
  }

  /**
   * The bug poll asks the link supervisor to re-authenticate (it may already
   * be doing so) and waits until the connection is usable again or the
   * pairing turns out to be revoked.
   */
  private async waitForLinkRecovery(): Promise<void> {
    const link = this.studioLink;
    if (!link) return;
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline && this.studioLink === link) {
      link.requestRecovery();
      if (this.connectionPhase === 'connected' || this.connectionPhase === 'unpaired') return;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  private clearBugOverlay(): void {
    if (this.bugPoll !== null) clearTimeout(this.bugPoll);
    this.bugPoll = null;
    this.bug = null;
    this.bugOverlay?.remove();
    this.bugOverlay = null;
    this.bugStatus = null;
    this.bugConnect = null;
    this.screens.get('console')?.removeAttribute('inert');
  }

  private finishStudioMission(missionId: string): void {
    localStorage.removeItem('ilmuplay-go-unfixed-bug');
    this.closeStudioPairing(false);
    this.clearBugOverlay();
    sound.success();
    this.showMissionComplete(missionId);
  }

  // -- Screen 7: mission complete --------------------------------------------------------

  private showMissionComplete(missionId: string): void {
    const mission = MISSIONS.find((m) => m.missionId === missionId)!;

    const screen = this.el('div', 'ipg-screen');
    const card = this.el('div', 'ipg-card');
    card.style.textAlign = 'center';

    const next = MISSIONS.find((m) => m.unlockCondition.requiresMissionCompleted === missionId);

    card.appendChild(this.el('div', 'flight-location', next ? 'Flight log · Repaired' : 'All 5 Missions Complete!'));

    card.appendChild(this.el('div', 'ipg-title', next ? `${mission.title} — Complete!` : 'You’ve Completed All of Wau Adventure!'));
    card.appendChild(this.el('div', 'ipg-sub', `Concept learned: ${mission.programmingConcept}`));
    card.appendChild(this.el('div', 'ipg-sub', mission.completionExplanation));
    card.appendChild(this.el('div', 'ipg-sub',
      next
        ? `What changed in the game: ${mission.expectedBehaviour}`
        : 'Every bug is fixed and synced with Studio! Continue to the next game, play free flight, or redo all tasks from Mission 1.'));

    if (next) {
      card.appendChild(this.el('div', 'ipg-sub', `Unlocked: ${next.title}!`));
    }

    const row = this.el('div', 'ipg-row');
    if (next) {
      // Forward-first order: next mission leads, testing the repaired game is second.
      const nextBtn = this.el('button', 'ipg-btn primary', 'Next Mission');
      nextBtn.addEventListener('click', () => {
        screen.remove();
        this.screens.delete('complete');
        this.startConsole(next.missionId);
      });
      const testBtn = this.el('button', 'ipg-btn', 'Test the Game');
      testBtn.addEventListener('click', () => {
        screen.remove();
        this.screens.delete('complete');
        this.showScreen('console');
        this.engine.resetGame();
      });
      row.append(nextBtn, testBtn);
    } else {
      // All missions completed: continue to next game, play free flight, or redo all tasks (synced with Studio).
      const nextGameBtn = this.el('button', 'ipg-btn primary', 'Continue to Next Game');
      nextGameBtn.addEventListener('click', () => {
        screen.remove();
        this.screens.delete('complete');
        this.showLibrary();
      });
      const playAll = this.el('button', 'ipg-btn', 'Play Completed Game');
      playAll.addEventListener('click', () => {
        screen.remove();
        this.screens.delete('complete');
        this.startConsole(null);
      });
      const redoBtn = this.el('button', 'ipg-btn accent', 'Redo All Tasks');
      redoBtn.addEventListener('click', () => {
        this.resetAllTasks(true, true);
      });
      row.append(nextGameBtn, playAll, redoBtn);
    }
    card.appendChild(row);
    screen.appendChild(card);
    this.registerScreen('complete', screen);
    this.showScreen('complete');
  }

  // -- lifecycle -----------------------------------------------------------------------------

  private bindGlobalKeys(): void {
    // ILMUplay Go is a touch console: gameplay input comes only from the
    // on-screen joystick and A/B buttons. The keyboard is kept solely for
    // accessibility (Escape pauses, Space/Enter activate focused buttons).
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.currentScreen === 'console') {
        const status = this.engine.getGameState().status;
        if (status === 'playing' || status === 'paused') this.togglePause();
      }
    }, { signal: this.lifetime.signal });
  }

  private watchAppLifecycle(): void {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        // QA fix (stuck controls / backgrounding): pause AND release held
        // input so returning to the app never resumes phantom movement.
        this.engine.pauseGame();
        this.resetInput();
        this.onEnginePaused();
      }
    }, { signal: this.lifetime.signal });
    window.addEventListener('blur', () => {
      // release held touches when the window itself loses focus
      this.resetInput();
    }, { signal: this.lifetime.signal });
  }

  private destroyPhaser(): void {
    this.closeStudioPairing(false);
    this.clearBugOverlay();
    this.resetInput();
    this.resetConsoleControls = null;
    this.consoleControls?.abort();
    this.consoleControls = null;
    this.scene?.disconnectEngine();
    this.scene = null;
    this.pauseOverlay?.remove();
    this.pauseOverlay = null;
    this.gameOverOverlay?.remove();
    this.gameOverOverlay = null;
    if (this.phaserGame) {
      this.phaserGame.destroy(true);
      this.phaserGame = null;
    }
  }

  destroy(): void {
    this.lifetime.abort();
    this.studioLink?.stop();
    this.studioLink = null;
    this.destroyPhaser();
    this.engine.destroyGame();
    this.root.innerHTML = '';
  }
}

function NEUTRAL(): InputState {
  return { up: false, down: false, left: false, right: false, shield: false, boost: false };
}
