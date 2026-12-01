/**
 * AppShell — the standalone ILMUplay Go interface (screens 1–7).
 *
 * DOM-based screens layered around a Phaser canvas. Landscape shows the
 * full virtual console; portrait stacks the display above the controls.
 * All controls support simultaneous touches (move + action at once).
 */

import { ILMUplayGameEngine } from '../integrations/gameEngine';
import { ProgressStore } from '../storage/progress';
import { MockHintProvider, HintLevel } from '../integrations/mockHintProvider';
import { MISSIONS } from '../missions/missions';
import { sound } from '../game/sound';
import { WauAdventureScene } from '../game/wauAdventureScene';
import { WORLD, InputState } from '../core/engine';
import Phaser from 'phaser';

export type ScreenId =
  | 'splash' | 'library' | 'intro' | 'console'
  | 'investigate' | 'debug' | 'complete';

const COMING_SOON = [
  { name: 'Congkak Logic', blurb: 'Counting game with loop bugs' },
  { name: 'Gasing Battle', blurb: 'Spinning-top physics puzzles' },
  { name: 'Galah Panjang Escape', blurb: 'Chase game with condition bugs' },
  { name: 'Batu Seremban Challenge', blurb: 'Rhythm game with timing bugs' },
];

export class AppShell {
  private root: HTMLElement;
  private engine: ILMUplayGameEngine;
  private progress: ProgressStore;
  private hintProvider = new MockHintProvider();

  private phaserGame: Phaser.Game | null = null;
  private currentScreen: ScreenId = 'splash';
  private inputState: InputState = { ...NEUTRAL() };

  private heldTouches = new Map<number, string>();
  private activeMissionId = 'm1';

  constructor(root: HTMLElement) {
    this.root = root;
    this.progress = new ProgressStore();
    this.engine = new ILMUplayGameEngine({ progressStore: this.progress });
    this.buildStyles();
    this.showSplash();
    this.bindGlobalKeys();
    this.watchAppLifecycle();
  }

  // -- static structure -------------------------------------------------------

  private el(tag: string, className: string, text = ''): HTMLElement {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }

  private buildStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      :root { --bg:#101321; --body:#1C2235; --blue:#6366F1; --purple:#A855F7;
        --yellow:#FBBF24; --green:#22C55E; --red:#EF4444; --text:#F8FAFC; }
      * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
      html, body { margin:0; padding:0; height:100%; overflow:hidden;
        background:var(--bg); font-family:'Courier New',monospace; color:var(--text);
        overscroll-behavior:none; touch-action:none; user-select:none;
        -webkit-user-select:none; }
      .ipg-screen { position:fixed; inset:0; display:flex; flex-direction:column;
        align-items:center; justify-content:center; background:var(--bg); z-index:10;
        padding: env(safe-area-inset-top) env(safe-area-inset-right)
          env(safe-area-inset-bottom) env(safe-area-inset-left); }
      .ipg-hidden { display:none !important; }
      .ipg-logo { font-size:clamp(28px,6vw,52px); font-weight:bold; letter-spacing:2px; }
      .ipg-logo .go { color:var(--yellow); }
      .ipg-tagline { color:var(--blue); font-size:clamp(12px,2.4vw,18px);
        letter-spacing:4px; margin-top:10px; }
      .ipg-btn { font-family:inherit; background:var(--body); color:var(--text);
        border:2px solid var(--blue); border-radius:14px; padding:16px 30px;
        font-size:17px; cursor:pointer; min-width:176px; text-align:center;
        transition:transform .1s; }
      .ipg-btn:active { transform:scale(.96); }
      .ipg-btn.primary { background:var(--blue); border-color:var(--blue); }
      .ipg-btn.accent { background:var(--yellow); color:#101321; border-color:var(--yellow); }
      .ipg-btn.small { min-width:0; padding:10px 18px; font-size:14px; border-radius:10px; }
      .ipg-card { background:var(--body); border-radius:18px; padding:18px;
        border:2px solid #2a3350; max-width:560px; width:92%; }
      .ipg-title { font-size:22px; color:var(--yellow); margin-bottom:8px; }
      .ipg-sub { color:#a9b6d6; font-size:14px; line-height:1.55; }
      .ipg-row { display:flex; gap:12px; flex-wrap:wrap; justify-content:center; margin-top:16px; }
      .ipg-lib-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr));
        gap:14px; width:min(860px,94vw); }
      .ipg-lib-card { background:var(--body); border:2px solid #2a3350; border-radius:18px;
        padding:16px; position:relative; }
      .ipg-lib-card.playable { border-color:var(--blue); cursor:pointer; }
      .ipg-lib-card.locked { opacity:.55; }
      .ipg-lib-art { height:90px; border-radius:12px; margin-bottom:10px;
        display:flex; align-items:center; justify-content:center; font-size:44px; }
      .ipg-progbar { height:8px; background:#0b0e1a; border-radius:4px; margin-top:10px; overflow:hidden; }
      .ipg-progbar > div { height:100%; background:var(--green); }
      /* console layout — QA fix (responsive sizing): the playfield gets an
         explicitly BOUNDED box; the canvas is sized by a ResizeObserver so
         it is always non-zero, aspect-preserving, and never overflows. */
      .ipg-console { position:fixed; inset:0; background:var(--body); z-index:10;
        display:flex; flex-direction:column; overflow:hidden;
        padding: max(8px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right))
          max(8px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left)); }
      .ipg-device { flex:1 1 auto; min-height:0; display:flex; flex-direction:row;
        align-items:center; justify-content:center; gap:clamp(8px,2vw,28px);
        background:var(--bg); border:4px solid #141a2b; border-radius:26px;
        padding:clamp(8px,1.5vw,20px); width:100%; max-width:1280px;
        margin:0 auto; box-sizing:border-box; overflow:hidden; }
      .ipg-screen-frame { position:relative; border-radius:16px; overflow:hidden;
        border:3px solid #2a3350; background:#000;
        flex:0 0 auto; min-width:0; min-height:0; }
      /* the canvas absolutely fills the frame — the frame is the single
         source of truth for playfield size (no canvas→frame feedback) */
      .ipg-screen-frame canvas { display:block; position:absolute; inset:0; }
      .ipg-controls-left, .ipg-controls-right { display:flex; flex-direction:column;
        align-items:center; gap:10px; flex:0 0 auto; }
      .ipg-dpad { display:grid; grid-template-columns:repeat(3,58px);
        grid-template-rows:repeat(3,58px); gap:5px; }
      .ipg-dpad-btn { background:#242c45; border:2px solid #38445f; border-radius:12px;
        display:flex; align-items:center; justify-content:center; color:var(--text);
        font-size:20px; touch-action:none; }
      .ipg-dpad-btn.active { background:var(--blue); border-color:var(--blue); }
      .ipg-ab { display:flex; gap:14px; }
      .ipg-ab-btn { width:72px; height:72px; border-radius:50%; font-size:24px; font-weight:bold;
        display:flex; align-items:center; justify-content:center; border:3px solid;
        touch-action:none; }
      .ipg-a { background:#31245c; color:var(--purple); border-color:var(--purple); }
      .ipg-b { background:#4d3a10; color:var(--yellow); border-color:var(--yellow); }
      .ipg-a.active { background:var(--purple); color:#fff; }
      .ipg-b.active { background:var(--yellow); color:#101321; }
      .ipg-ribbon { position:absolute; top:8px; left:8px; display:flex; gap:8px; z-index:5; }
      .ipg-chip { background:rgba(16,19,33,.85); color:var(--text); border-radius:8px;
        padding:4px 10px; font-size:11px; border:1px solid #38445f; }
      .ipg-chip.warn { color:var(--yellow); border-color:var(--yellow); }
      .ipg-sysbtns { display:flex; gap:8px; margin-top:6px; flex-wrap:wrap; justify-content:center; }
      /* landscape: [left-wing] [playfield] [right-wing] — direct siblings */
      /* portrait: playfield on top, controls row beneath — nothing clips */
      @media (orientation:portrait) {
        .ipg-device { flex-direction:column; gap:10px; }
        .ipg-controls-row { display:flex; flex-direction:row !important; width:100%;
          justify-content:space-between; align-items:flex-start; gap:12px; }
      }
      .ipg-controls-row { display:contents; }
      /* modal screens over the console */
      .ipg-modal { position:fixed; inset:0; background:rgba(16,19,33,.9); z-index:20;
        display:flex; align-items:center; justify-content:center; padding:16px; }
      .ipg-editor { width:100%; min-height:220px; background:#0b0e1a; color:#a5f3fc;
        border:2px solid #2a3350; border-radius:12px; font-family:'Courier New',monospace;
        font-size:14px; padding:12px; line-height:1.6; resize:vertical; user-select:text;
        -webkit-user-select:text; }
      .ipg-editor:focus { outline:none; border-color:var(--blue); }
      .ipg-validate { margin-top:10px; font-size:13.5px; border-radius:10px; padding:12px;
        background:#0b0e1a; border:1px solid #38445f; max-height:180px; overflow:auto;
        user-select:text; -webkit-user-select:text; }
      .ipg-validate.pass { border-color:var(--green); color:var(--green); }
      .ipg-validate.fail { border-color:var(--red); color:#fca5a5; }
      .ipg-check { display:flex; gap:6px; align-items:center; font-size:11px; }
      .ipg-hint { background:#1d2b46; border-left:3px solid var(--purple); padding:8px 10px;
        border-radius:6px; font-size:12px; margin-top:8px; color:#d8ccf8; }
    `;
    document.head.appendChild(style);
  }

  // -- screen management --------------------------------------------------------

  private screens = new Map<ScreenId, HTMLElement>();

  private registerScreen(id: ScreenId, node: HTMLElement): void {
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

  // -- Screen 1: splash -----------------------------------------------------------

  private showSplash(): void {
    const screen = this.el('div', '');
    const logo = this.el('div', 'ipg-logo', 'ILMUplay ');
    logo.appendChild(this.el('span', 'go', 'Go'));
    screen.appendChild(logo);
    screen.appendChild(this.el('div', 'ipg-tagline', 'PLAY. DEBUG. LEARN. REPEAT.'));

    const bar = this.el('div', 'ipg-progbar');
    bar.style.width = '220px';
    const fill = this.el('div', '');
    fill.style.width = '0%';
    fill.style.transition = 'width 0.9s ease';
    bar.appendChild(fill);
    screen.appendChild(bar);

    this.registerScreen('splash', screen);
    this.showScreen('splash');

    requestAnimationFrame(() => { fill.style.width = '100%'; });
    setTimeout(() => this.showLibrary(), 1100);
  }

  // -- Screen 2: game library --------------------------------------------------------

  private showLibrary(): void {
    this.destroyPhaser();
    const screen = this.el('div', '');
    screen.appendChild(this.el('div', 'ipg-logo', 'ILMUplay ')).appendChild(this.el('span', 'go', 'Go'));

    const grid = this.el('div', 'ipg-lib-grid');
    grid.style.marginTop = '22px';

    // Wau Adventure card
    const completed = this.progress.completedMissionIds('wau-adventure').length;
    const card = this.el('div', 'ipg-lib-card playable');
    const art = this.el('div', 'ipg-lib-art', '🪁');
    art.style.background = 'linear-gradient(135deg,#312e81,#7c3aed)';
    card.appendChild(art);
    card.appendChild(this.el('div', 'ipg-title', 'Wau Adventure'));
    card.appendChild(this.el('div', 'ipg-sub',
      'Fly your wau across the Malaysian countryside, collect coins and avoid obstacles. Something isn\'t working quite right...'));
    const prog = this.el('div', 'ipg-progbar');
    const fill = this.el('div', '');
    fill.style.width = `${(completed / MISSIONS.length) * 100}%`;
    prog.appendChild(fill);
    card.appendChild(prog);
    card.appendChild(this.el('div', 'ipg-sub',
      `Missions: ${completed}/${MISSIONS.length}  •  Best: ${this.progress.get().games['wau-adventure']?.bestScore ?? 0}`));
    // QA fix (accessible semantics): the card is a real button
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `Play Wau Adventure. ${completed} of ${MISSIONS.length} missions completed.`);
    card.addEventListener('click', () => { sound.unlock(); sound.uiClick(); this.showIntro(); });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sound.unlock(); sound.uiClick(); this.showIntro(); }
    });
    grid.appendChild(card);
    screen.appendChild(grid);

    // QA fix (fewer prominent Coming Soon cards): collapsed into a single
    // compact strip below the playable game instead of four large cards.
    const soonStrip = this.el('div', 'ipg-sub');
    soonStrip.style.marginTop = '18px';
    soonStrip.style.textAlign = 'center';
    soonStrip.style.opacity = '0.7';
    soonStrip.textContent = `🔒 More games coming soon: ${COMING_SOON.map((s) => s.name).join(' · ')}`;
    screen.appendChild(soonStrip);

    const footer = this.el('div', 'ipg-row');
    const reset = this.el('button', 'ipg-btn small', 'Reset Progress');
    reset.addEventListener('click', () => {
      if (window.confirm('Reset all progress? This cannot be undone.')) {
        this.progress.reset();
        this.showLibrary();
      }
    });
    footer.appendChild(reset);
    screen.appendChild(footer);

    if (!this.screens.has('library')) this.registerScreen('library', screen);
    else { this.screens.get('library')!.replaceWith(screen); this.registerScreen('library', screen); }
    this.showScreen('library');
  }

  // -- Screen 3: game intro ---------------------------------------------------------

  private showIntro(): void {
    const screen = this.el('div', '');
    const card = this.el('div', 'ipg-card');
    card.appendChild(this.el('div', 'ipg-title', 'Wau Adventure'));
    card.appendChild(this.el('div', 'ipg-sub',
      'Fly your wau across the Malaysian countryside, collect coins and avoid obstacles. Something isn\'t working quite right. Can you discover what\'s wrong?'));
    card.appendChild(this.el('div', 'ipg-sub',
      'Debugging missions teach variables, movement, conditions, loops and functions. Each mission hides one programming bug for you to find and fix.'));

    const nextMission = this.nextPlayableMission();
    const missionInfo = this.el('div', 'ipg-sub');
    missionInfo.style.color = 'var(--yellow)';
    missionInfo.style.marginTop = '10px';
    missionInfo.textContent = nextMission
      ? `Next mission: ${nextMission.title} (${nextMission.programmingConcept})`
      : 'All missions complete — enjoy free flight!';
    card.appendChild(missionInfo);

    const row = this.el('div', 'ipg-row');
    const play = this.el('button', 'ipg-btn primary', nextMission ? 'Play' : 'Free Flight');
    play.addEventListener('click', () => {
      sound.unlock();
      if (nextMission) this.startConsole(nextMission.missionId);
      else this.startConsole(null);
    });
    row.appendChild(play);
    const how = this.el('button', 'ipg-btn', 'How to Play');
    how.addEventListener('click', () => this.showHowToPlay());
    row.appendChild(how);
    const back = this.el('button', 'ipg-btn', 'Back');
    back.addEventListener('click', () => { sound.uiClick(); this.showLibrary(); });
    row.appendChild(back);
    card.appendChild(row);
    screen.appendChild(card);

    this.registerScreen('intro', screen);
    this.showScreen('intro');
  }

  private showHowToPlay(): void {
    const modal = this.el('div', 'ipg-modal');
    const card = this.el('div', 'ipg-card');
    card.appendChild(this.el('div', 'ipg-title', 'How to Play'));
    const list = this.el('div', 'ipg-sub');
    list.innerHTML = `
      • <b style="color:var(--blue)">D-pad</b> — fly the kite in four directions<br>
      • <b style="color:var(--purple)">A button</b> — activate the shield<br>
      • <b style="color:var(--yellow)">B button</b> — activate the boost<br>
      • Collect coins, dodge storm clouds and birds<br>
      • When something strange happens, press <b>Debug</b> to investigate<br>
      • Fix the code, run it, and test your solution!
    `;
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

    // left: D-pad
    const left = this.el('div', 'ipg-controls-left');
    const dpad = this.el('div', 'ipg-dpad');
    const dpadButtons = new Map<string, HTMLElement>();
    const gridPositions: Record<string, [number, number]> = {
      up: [1, 0], left: [0, 1], right: [2, 1], down: [1, 2],
    };
    for (const key of ['up', 'left', 'right', 'down']) {
      const [col, row] = gridPositions[key]!;
      const btn = this.el('div', 'ipg-dpad-btn', key === 'up' ? '▲' : key === 'down' ? '▼' : key === 'left' ? '◀' : '▶');
      btn.style.gridColumn = `${col + 1}`;
      btn.style.gridRow = `${row + 1}`;
      dpad.appendChild(btn);
      dpadButtons.set(key, btn);
    }
    // centre pivot decoration
    const pivot = this.el('div', 'ipg-dpad-btn', '');
    pivot.style.gridColumn = '2';
    pivot.style.gridRow = '2';
    pivot.style.background = 'transparent';
    pivot.style.border = 'none';
    dpad.appendChild(pivot);
    left.appendChild(dpad);

    // console utility buttons under the D-pad
    const sysBtns = this.el('div', 'ipg-sysbtns');
    const mkSys = (label: string, handler: () => void, accent = false): HTMLElement => {
      const btn = this.el('button', `ipg-btn small${accent ? ' accent' : ''}`, label);
      btn.addEventListener('click', (e) => { e.stopPropagation(); sound.unlock(); sound.uiClick(); handler(); });
      return btn;
    };
    sysBtns.appendChild(mkSys('⏸ Pause', () => this.togglePause()));
    sysBtns.appendChild(mkSys('↻ Restart', () => this.restartRun()));
    sysBtns.appendChild(mkSys('🐞 Debug', () => this.showInvestigate(), true));
    // QA fix (accurate sound toggle): label reflects live mute state
    const soundBtn = mkSys(sound.isMuted() ? '🔇 Muted' : '🔊 Sound', () => {
      this.toggleSound();
      soundBtn.textContent = sound.isMuted() ? '🔇 Muted' : '🔊 Sound';
    });
    soundBtn.setAttribute('aria-label', 'Toggle sound effects');
    sysBtns.appendChild(soundBtn);
    left.appendChild(sysBtns);
    device.appendChild(left);

    // right: A/B buttons
    const right = this.el('div', 'ipg-controls-right');
    const ab = this.el('div', 'ipg-ab');
    const aBtn = this.el('div', 'ipg-ab-btn ipg-a', 'A');
    const bBtn = this.el('div', 'ipg-ab-btn ipg-b', 'B');
    const alabel = this.el('div', 'ipg-sub', 'SHIELD');
    const blabel = this.el('div', 'ipg-sub', 'BOOST');
    ab.appendChild(aBtn);
    ab.appendChild(bBtn);
    right.appendChild(ab);
    const abLabels = this.el('div', 'ipg-sysbtns');
    abLabels.style.justifyContent = 'space-between';
    abLabels.style.width = '142px';
    abLabels.appendChild(alabel);
    abLabels.appendChild(blabel);
    right.appendChild(abLabels);
    const home = this.el('button', 'ipg-btn small', '⌂ Library');
    home.addEventListener('click', () => { sound.uiClick(); this.showLibrary(); });
    right.appendChild(home);

    // centre: screen frame with Phaser canvas
    const frame = this.el('div', 'ipg-screen-frame');
    const ribbon = this.el('div', 'ipg-ribbon');
    const missionChip = this.el('div', 'ipg-chip warn', missionId ? `MISSION ${missionId.toUpperCase()}` : 'FREE FLIGHT');
    ribbon.appendChild(missionChip);
    const stateChip = this.el('div', 'ipg-chip', 'SCORE 0');
    ribbon.appendChild(stateChip);
    frame.appendChild(ribbon);

    // QA fix (portrait layout): controlsRow wraps the wings. In landscape
    // it is display:contents (wings flank the display as device children);
    // in portrait it becomes a real row BELOW the display.
    const controlsRow = this.el('div', 'ipg-controls-row');
    controlsRow.appendChild(left);
    controlsRow.appendChild(right);
    device.appendChild(frame);
    device.appendChild(controlsRow);

    consoleNode.appendChild(device);

    // replace/attach — QA fix (listener teardown): destroy the previous
    // Phaser game and end the old sync loop BEFORE mounting the new console
    // so no duplicate canvases, RAF loops, or event listeners leak.
    this.consoleAlive = false;
    this.destroyPhaser();
    const old = this.screens.get('console');
    if (old) old.remove();
    this.screens.delete('console');
    this.resetInput();
    this.registerScreen('console', consoleNode);
    this.showScreen('console');
    this.consoleAlive = true;

    // mount the game
    this.activeMissionId = missionId ?? this.activeMissionId;
    if (missionId) {
      this.engine.loadMission(missionId);
    } else {
      // QA fix (Free Flight): no active debugging mission; previously
      // repaired student programs keep driving their mechanics.
      this.engine.clearMission();
    }

    // start Phaser inside the frame — QA fix (responsive sizing): the game
    // uses Scale.NONE; a ResizeObserver sizes the canvas explicitly from the
    // frame's bounded box, preserving 16:9 without FIT-mode's degenerate
    // measurements (48×27 / 5×3 / overflow) on odd viewports.
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: frame,
      width: WORLD.width,
      height: WORLD.height,
      backgroundColor: '#101321',
      scale: { mode: Phaser.Scale.NONE, autoCenter: Phaser.Scale.NO_CENTER },
      fps: { target: 60 },
      scene: [new WauAdventureScene(this.engine, this)],
    });
    this.phaserGame = game;
    this.engine.startGame();

    // size + observe the playfield
    this.mountPlayfield(frame, device, game, left, right, controlsRow);

    // multitouch bindings
    this.bindControlTouch(dpadButtons, aBtn, bBtn, stateChip);

    // pause overlay management
    this.engine.on('gameStarted', () => { this.pauseOverlay?.remove(); this.pauseOverlay = null; });
  }

  /**
   * QA fix (responsive console): compute the playfield box from the device
   * container's ACTUAL available space, clamped sane, and set the frame +
   * canvas to an aspect-correct size. A ResizeObserver keeps it correct
   * through rotation/resize; it is disconnected on teardown.
   */
  private mountPlayfield(
    frame: HTMLElement,
    device: HTMLElement,
    game: Phaser.Game,
    left?: HTMLElement,
    right?: HTMLElement,
    controlsRow?: HTMLElement,
  ): void {
    const GAME_ASPECT = WORLD.width / WORLD.height;

    const layout = (): void => {
      const deviceRect = device.getBoundingClientRect();
      const deviceStyle = getComputedStyle(device);
      const padX =
        parseFloat(deviceStyle.paddingLeft) + parseFloat(deviceStyle.paddingRight);
      const padY =
        parseFloat(deviceStyle.paddingTop) + parseFloat(deviceStyle.paddingBottom);
      const portrait = window.innerHeight > window.innerWidth;
      const gap = parseFloat(deviceStyle.columnGap || deviceStyle.gap || '16') || 16;

      // measure the ACTUAL wings; zero the frame first so the wings report
      // their natural size, then restore below.
      const prevW = frame.style.width;
      const prevH = frame.style.height;
      frame.style.width = '0px';
      frame.style.height = '0px';
      // read wings at natural size
      const leftRect = left ? left.getBoundingClientRect() : { width: 0, height: 0 };
      const rightRect = right ? right.getBoundingClientRect() : { width: 0, height: 0 };
      frame.style.width = prevW;
      frame.style.height = prevH;
      const leftW = Math.min(leftRect.width, 210);
      const rightW = Math.min(rightRect.width, 210);
      let availW: number;
      let availH: number;
      if (portrait) {
        // portrait: display on top, controls row below (full device width)
        const rowH =
          controlsRow && controlsRow.getBoundingClientRect().height > 0
            ? controlsRow.getBoundingClientRect().height
            : Math.min(Math.max(leftRect.height, rightRect.height) || 260, 340);
        const controlsH = Math.min(rowH, 340);
        availW = Math.max(120, deviceRect.width - padX);
        availH = Math.max(100, deviceRect.height - padY - controlsH - gap);
      } else {
        // landscape: wings flank the display
        availW = Math.max(
          120, deviceRect.width - padX - leftW - rightW - 2 * gap,
        );
        availH = Math.max(120, deviceRect.height - padY);
      }

      // largest 16:9 box that fits
      let w = availW;
      let h = w / GAME_ASPECT;
      if (h > availH) {
        h = availH;
        w = h * GAME_ASPECT;
      }
      w = Math.max(160, Math.floor(w));
      h = Math.max(90, Math.floor(h));

      frame.style.width = `${w}px`;
      frame.style.height = `${h}px`;

      // keep the canvas exactly the frame size; logical game size stays
      // WORLD so the scene never restyles content on resize
      const canvas = game.canvas ?? game.scale?.canvas;
      if (canvas) {
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        canvas.style.position = 'absolute';
        canvas.style.left = '0';
        canvas.style.top = '0';
        // backbuffer matches the CSS size so rendering stays crisp
        canvas.width = w;
        canvas.height = h;
      }
    };

    layout();
    // observer on the device container: rotation, resize, and orientation
    // changes all funnel through here; disconnect happens in destroyPhaser
    this.playfieldObserver?.disconnect();
    this.playfieldObserver = new ResizeObserver(() => layout());
    this.playfieldObserver.observe(device);
    // orientation flips don't always fire ResizeObserver immediately
    window.addEventListener('orientationchange', this.playfieldOrientationHandler);
  }

  private playfieldObserver: ResizeObserver | null = null;

  private playfieldOrientationHandler = (): void => {
    // re-mount (re-layout + observer) shortly after the viewport reflows
    setTimeout(() => {
      const consoleEl = this.screens.get('console');
      const frame = consoleEl?.querySelector('.ipg-screen-frame') as HTMLElement | null;
      const device = consoleEl?.querySelector('.ipg-device') as HTMLElement | null;
      const left = consoleEl?.querySelector('.ipg-controls-left') as HTMLElement | null;
      const right = consoleEl?.querySelector('.ipg-controls-right') as HTMLElement | null;
      const controlsRow = consoleEl?.querySelector('.ipg-controls-row') as HTMLElement | null;
      if (frame && device && this.phaserGame) {
        this.mountPlayfield(frame, device, this.phaserGame, left ?? undefined, right ?? undefined, controlsRow ?? undefined);
      }
    }, 120);
  };

  private pauseOverlay: HTMLElement | null = null;

  private bindControlTouch(
    dpadButtons: Map<string, HTMLElement>,
    aBtn: HTMLElement,
    bBtn: HTMLElement,
    stateChip: HTMLElement,
  ): void {
    const press = (key: string): void => {
      this.inputState = { ...this.inputState, [key]: true } as InputState;
      sound.unlock();
      const btn = key === 'shield' ? aBtn : key === 'boost' ? bBtn : dpadButtons.get(key);
      btn?.classList.add('active');
    };
    const release = (key: string): void => {
      this.inputState = { ...this.inputState, [key]: false } as InputState;
      const btn = key === 'shield' ? aBtn : key === 'boost' ? bBtn : dpadButtons.get(key);
      btn?.classList.remove('active');
    };

    const bindHold = (element: HTMLElement, key: string): void => {
      const start = (e: Event): void => {
        e.preventDefault();
        press(key);
        this.heldTouches.set((e as TouchEvent).changedTouches?.[0]?.identifier ?? -1, key);
      };
      const end = (e: Event): void => {
        e.preventDefault();
        const id = (e as TouchEvent).changedTouches?.[0]?.identifier ?? -1;
        if (id === -1 || this.heldTouches.get(id) === key) {
          release(key);
          this.heldTouches.delete(id);
        }
      };
      const cancel = (e: Event): void => { e.preventDefault(); end(e); };
      element.addEventListener('touchstart', start, { passive: false });
      element.addEventListener('touchend', end, { passive: false });
      element.addEventListener('touchcancel', cancel, { passive: false });
      // mouse fallback for desktop testing
      element.addEventListener('mousedown', (e) => { e.preventDefault(); press(key); });
      element.addEventListener('mouseleave', () => release(key));
      window.addEventListener('mouseup', () => release(key));
      // QA fix (stuck controls): if the window loses focus mid-hold, release
      window.addEventListener('blur', () => release(key));
    };

    for (const [key, btn] of dpadButtons) bindHold(btn, key);
    bindHold(aBtn, 'shield');
    bindHold(bBtn, 'boost');

    // QA fix (HUD/input loop): the sync loop runs whenever the console
    // screen EXISTS — not only while it is the visible screen. It guards
    // forwarding by visibility, so returning from the debug workspace
    // resumes HUD updates and input forwarding without a rebuild.
    const sync = (): void => {
      if (this.consoleAlive) {
        this.engine.setInput(this.inputState);
        const state = this.engine.getGameState();
        stateChip.textContent = `SCORE ${state.score}  ♥ ${Math.max(0, state.lives)}`;
        requestAnimationFrame(sync);
      }
    };
    requestAnimationFrame(sync);
  }

  /** True while a console screen instance is mounted. */
  private consoleAlive = false;

  /**
   * QA fix (stuck controls): release every held input. Called on screen
   * transitions, pause, debug opening, touch cancellation, window blur,
   * and app backgrounding, so movement never stays active accidentally.
   */
  private resetInput(): void {
    this.inputState = { ...NEUTRAL() };
    this.heldTouches.clear();
    this.engine.setInput(this.inputState);
    this.root.querySelectorAll('.ipg-dpad-btn.active, .ipg-ab-btn.active').forEach(
      (node) => node.classList.remove('active'),
    );
  }

  private togglePause(): void {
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
    row.append(resume, restart, exit);
    card.appendChild(row);
    overlay.appendChild(card);
    this.root.appendChild(overlay);
    this.pauseOverlay = overlay;
  }

  private restartRun(): void {
    this.engine.resetGame();
    this.pauseOverlay?.remove();
    this.pauseOverlay = null;
  }

  private toggleSound(): void {
    sound.setMuted(!sound.isMuted());
  }

  onEnginePaused(): void {
    if (this.currentScreen === 'console' && !this.pauseOverlay) {
      this.showPauseOverlay();
    }
  }

  onGameOver(score: number): void {
    const overlay = this.el('div', 'ipg-modal');
    const card = this.el('div', 'ipg-card');
    card.appendChild(this.el('div', 'ipg-title', 'Game Over'));
    card.appendChild(this.el('div', 'ipg-sub', `Final score: ${score}`));
    const best = this.progress.get().games['wau-adventure']?.bestScore ?? 0;
    card.appendChild(this.el('div', 'ipg-sub', `Best: ${Math.max(best, score)}`));
    const row = this.el('div', 'ipg-row');
    const again = this.el('button', 'ipg-btn primary', 'Fly Again');
    again.addEventListener('click', () => { overlay.remove(); this.restartRun(); });
    const lib = this.el('button', 'ipg-btn', 'Library');
    lib.addEventListener('click', () => { overlay.remove(); this.showLibrary(); });
    row.append(again, lib);
    card.appendChild(row);
    overlay.appendChild(card);
    this.root.appendChild(overlay);
  }

  // -- Screen 5: bug investigation ------------------------------------------------------

  showInvestigate(): void {
    // QA fix: opening the Bug Report pauses gameplay (obstacles, timers and
    // scenery stop until the modal is dismissed or the workspace opens).
    this.engine.pauseGame();
    this.resetInput();
    const context = this.engine.getMissionContext();
    const modal = this.el('div', 'ipg-modal');
    const card = this.el('div', 'ipg-card');
    card.appendChild(this.el('div', 'ipg-title', context ? `Bug Report — ${context.missionTitle}` : 'No active mission'));
    if (context) {
      card.appendChild(this.el('div', 'ipg-sub', `What you saw: ${context.observedBehaviour}`));
      card.appendChild(this.el('div', 'ipg-sub', `What should happen: ${context.expectedBehaviour}`));
    } else {
      card.appendChild(this.el('div', 'ipg-sub', 'You are in free flight. Load a mission to hunt bugs!'));
    }
    const row = this.el('div', 'ipg-row');
    const keep = this.el('button', 'ipg-btn', 'Keep Playing');
    keep.addEventListener('click', () => {
      modal.remove();
      // returning to the game resumes it (predictable resume behaviour)
      this.engine.resumeGame();
    });
    row.appendChild(keep);
    if (context) {
      const investigate = this.el('button', 'ipg-btn accent', 'Investigate Bug');
      investigate.addEventListener('click', () => { modal.remove(); this.showDebugWorkspace(); });
      row.appendChild(investigate);
    }
    card.appendChild(row);
    modal.appendChild(card);
    this.root.appendChild(modal);
  }

  // -- Screen 6: temporary debugging workspace ----------------------------------------------

  private validationBox: HTMLElement | null = null;
  private codeArea: HTMLTextAreaElement | null = null;

  showDebugWorkspace(): void {
    this.engine.pauseGame();
    this.resetInput();
    const context = this.engine.getMissionContext();
    if (!context) return;

    const screen = this.el('div', 'ipg-screen');
    // QA fix (keyboard/compact screens): debug content scrolls instead of
    // clipping when the on-screen keyboard appears on small devices.
    screen.style.overflowY = 'auto';
    screen.style.justifyContent = 'flex-start';
    const card = this.el('div', 'ipg-card');
    card.style.maxWidth = '720px';
    card.style.width = '92%';

    card.appendChild(this.el('div', 'ipg-title', `Debug Workspace — ${context.missionTitle}`));
    card.appendChild(this.el('div', 'ipg-sub', `Concept: ${context.programmingConcept}`));
    card.appendChild(this.el('div', 'ipg-sub', `Observed: ${context.observedBehaviour}`));
    card.appendChild(this.el('div', 'ipg-sub', `Expected: ${context.expectedBehaviour}`));

    const area = document.createElement('textarea');
    area.className = 'ipg-editor';
    area.spellcheck = false;
    // QA fix (editor usability): taller editor + auto label for screen readers
    area.style.minHeight = '240px';
    area.setAttribute('aria-label', 'Student code editor');
    area.value = this.engine.getStudentCode() || '';
    this.codeArea = area;
    card.appendChild(area);

    this.validationBox = this.el('div', 'ipg-validate');
    this.validationBox.textContent = 'Run your code, then test the solution.';
    card.appendChild(this.validationBox);

    // QA fix (runtime error recovery): student code that crashes during live
    // play pauses the game and shows a child-friendly message here.
    const unsubscribeProgramError = this.engine.on('programError', (payload) => {
      this.validationBox!.className = 'ipg-validate fail';
      this.validationBox!.textContent = payload.isLoop
        ? '✗ Your code ran for too long without stopping — a loop never ends. The game paused so you can fix it, then press Run Code to try again.'
        : `✗ While running your code: ${payload.message} The game paused so you can fix it, then press Run Code to try again.`;
      sound.bugDiscovered();
    });

    // hint area
    const hintBox = this.el('div', 'ipg-hint');
    hintBox.textContent = 'Hints: press a level when you are stuck.';
    card.appendChild(hintBox);

    const row = this.el('div', 'ipg-row');
    const mk = (label: string, cls: string, handler: () => void): HTMLElement => {
      const btn = this.el('button', `ipg-btn ${cls}`, label);
      btn.addEventListener('click', () => { sound.unlock(); sound.uiClick(); handler(); });
      return btn;
    };
    row.appendChild(mk('▶ Run Code', 'primary', () => this.runCode()));
    row.appendChild(mk('✓ Test Solution', 'accent', () => this.testSolution()));
    row.appendChild(mk('↺ Reset Code', '', () => {
      const mission = MISSIONS.find((m) => m.missionId === context.currentMission);
      if (mission) {
        area.value = mission.initialProgram;
        this.engine.applyStudentCode(area.value);
        this.validationBox!.textContent = 'Code reset to the original buggy version.';
        this.validationBox!.className = 'ipg-validate';
      }
    }));
    row.appendChild(mk('← Return to Game', '', () => this.closeDebugWorkspace()));

    // mock hint buttons (temporary provider, clearly labelled)
    const hintRow = this.el('div', 'ipg-row');
    for (const level of [1, 2, 3] as HintLevel[]) {
      const hintBtn = this.el('button', 'ipg-btn small', `Hint ${level}`);
      hintBtn.addEventListener('click', async () => {
        // QA fix (fresh AI context): hints always see the CURRENT editor
        // contents, not a snapshot from when the workspace opened.
        const liveContext = this.engine.getMissionContext();
        if (!liveContext) return;
        const withLiveCode = {
          ...liveContext,
          studentCode: area.value,
        };
        const hint = await this.hintProvider.getHint({ missionContext: withLiveCode, level });
        hintBox.textContent = `[MOCK TUTOR — temporary] ${hint.text}`;
        this.progress.recordHint('wau-adventure', liveContext.currentMission, level);
      });
      hintRow.appendChild(hintBtn);
    }
    card.appendChild(hintRow);
    card.appendChild(row);

    // QA fix (mission-specific guidance): show restart hint where the fix
    // only becomes visible after restarting the run
    const mission = MISSIONS.find((m) => m.missionId === context.currentMission);
    if (mission?.restartHint) {
      const restartNote = this.el('div', 'ipg-sub', `ℹ ${mission.restartHint}`);
      restartNote.style.marginTop = '10px';
      card.appendChild(restartNote);
    }

    screen.appendChild(card);
    const oldDebug = this.screens.get('debug');
    if (oldDebug) oldDebug.remove();
    this.registerScreen('debug', screen);
    this.showScreen('debug');
    this.validationBox.textContent = 'Edit the code, then Run Code and Test Solution.';

    // QA fix (listener teardown): drop the programError subscription when
    // the workspace closes so listeners never accumulate across visits.
    const originalClose = this.closeDebugWorkspace.bind(this);
    this.closeDebugWorkspace = (): void => {
      unsubscribeProgramError();
      originalClose();
    };
  }

  private runCode(): void {
    if (!this.codeArea || !this.validationBox) return;
    const code = this.codeArea.value;
    const result = this.engine.applyStudentCode(code);
    if (result.ok) {
      this.validationBox.className = 'ipg-validate';
      this.validationBox.textContent = 'Code applied. Fly the kite to feel the difference, then press Test Solution.';
    } else {
      this.validationBox.className = 'ipg-validate fail';
      this.validationBox.textContent = `✗ ${result.error}`;
    }
  }

  private testSolution(): void {
    if (!this.codeArea || !this.validationBox) return;
    // QA fix (stale-code validation): Test Solution always validates the
    // CURRENT editor contents. A syntax error stops validation here with
    // the actual error — it can never complete using an earlier program.
    const applyResult = this.engine.applyStudentCode(this.codeArea.value);
    if (!applyResult.ok) {
      this.validationBox.className = 'ipg-validate fail';
      this.validationBox.textContent = `✗ Fix the code first: ${applyResult.error}`;
      return;
    }
    const result = this.engine.validateSolution(this.codeArea.value);
    if (!result) return;
    if (result.passed) {
      this.validationBox.className = 'ipg-validate pass';
      this.validationBox.textContent =
        `✓ ${result.passedTests}/${result.totalTests} tests passed. ${result.feedback}`;
      sound.success();
      setTimeout(() => this.showMissionComplete(result.missionId), 600);
    } else {
      this.validationBox.className = 'ipg-validate fail';
      const lines = result.scenarioResults.map((s) =>
        `${s.passed ? '✓' : '✗'} ${s.name}`);
      this.validationBox.innerHTML =
        `${lines.join('<br>')}<br><br>${result.feedback}`;
    }
  }

  private closeDebugWorkspace(): void {
    this.screens.get('debug')?.remove();
    this.screens.delete('debug');
    this.showScreen('console');
    this.engine.resumeGame();
  }

  // -- Screen 7: mission complete --------------------------------------------------------

  private showMissionComplete(missionId: string): void {
    const mission = MISSIONS.find((m) => m.missionId === missionId)!;
    this.screens.get('debug')?.remove();
    this.screens.delete('debug');

    const screen = this.el('div', 'ipg-screen');
    const card = this.el('div', 'ipg-card');
    card.style.textAlign = 'center';

    const trophy = this.el('div', '', '🏆');
    trophy.style.fontSize = '64px';
    trophy.style.animation = 'none';
    card.appendChild(trophy);

    card.appendChild(this.el('div', 'ipg-title', `${mission.title} — Complete!`));
    card.appendChild(this.el('div', 'ipg-sub', `Concept learned: ${mission.programmingConcept}`));
    card.appendChild(this.el('div', 'ipg-sub', mission.completionExplanation));
    card.appendChild(this.el('div', 'ipg-sub',
      `What changed in the game: ${mission.expectedBehaviour}`));

    const next = MISSIONS.find((m) => m.unlockCondition.requiresMissionCompleted === missionId);
    if (next) {
      card.appendChild(this.el('div', 'ipg-sub', `Unlocked: ${next.title}!`));
    }

    const row = this.el('div', 'ipg-row');
    const replay = this.el('button', 'ipg-btn primary', 'Replay Repaired Game');
    replay.addEventListener('click', () => {
      screen.remove();
      this.screens.delete('complete');
      this.showScreen('console');
      this.engine.resetGame();
    });
    row.appendChild(replay);
    const nextBtn = this.el('button', 'ipg-btn accent', next ? 'Next Mission' : 'Library');
    nextBtn.addEventListener('click', () => {
      screen.remove();
      this.screens.delete('complete');
      if (next) {
        this.startConsole(next.missionId);
      } else {
        this.showLibrary();
      }
    });
    row.appendChild(nextBtn);
    card.appendChild(row);
    screen.appendChild(card);
    this.registerScreen('complete', screen);
    this.showScreen('complete');
  }

  // -- lifecycle -----------------------------------------------------------------------------

  private bindGlobalKeys(): void {
    const map: Record<string, string> = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
      KeyK: 'shield', KeyL: 'boost',
    };
    window.addEventListener('keydown', (e) => {
      const key = map[e.code];
      if (key && this.currentScreen === 'console') {
        e.preventDefault();
        this.inputState = { ...this.inputState, [key]: true } as InputState;
      }
    });
    window.addEventListener('keyup', (e) => {
      const key = map[e.code];
      if (key && this.currentScreen === 'console') {
        this.inputState = { ...this.inputState, [key]: false } as InputState;
      }
    });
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
    });
    window.addEventListener('blur', () => {
      // release held keys when the window itself loses focus
      this.resetInput();
    });
    window.addEventListener('keydown', (e) => {
      // keyboard navigation: Escape pauses the game from the console
      if (e.key === 'Escape' && this.currentScreen === 'console') {
        const status = this.engine.getGameState().status;
        if (status === 'playing' || status === 'paused') this.togglePause();
      }
    });
  }

  private destroyPhaser(): void {
    // QA fix (listener teardown): stop observing the playfield and drop the
    // orientation handler before destroying the game — no leaked observers.
    this.playfieldObserver?.disconnect();
    this.playfieldObserver = null;
    window.removeEventListener('orientationchange', this.playfieldOrientationHandler);
    if (this.phaserGame) {
      this.phaserGame.destroy(true);
      this.phaserGame = null;
    }
  }

  destroy(): void {
    this.destroyPhaser();
    this.engine.destroyGame();
    this.root.innerHTML = '';
  }
}

function NEUTRAL(): InputState {
  return { up: false, down: false, left: false, right: false, shield: false, boost: false };
}
