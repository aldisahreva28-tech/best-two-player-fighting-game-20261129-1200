// Boot and the one loop: input is read every frame, the match advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and match over.
//
// ?seed=N fixes the cosmetic randomness. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { RECORD_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BLOCK, EVENT_HIT, EVENT_KO, EVENT_MATCH, EVENT_ROUND, EVENT_SPECIAL, PHASE_INTRO, PHASE_MATCH_END, resetMatch, stepWorld } from './combat.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readRecord() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(RECORD_KEY) ?? '{}');
    return { kira: raw.kira | 0, bram: raw.bram | 0 };
  } catch {
    return { kira: 0, bram: 0 };
  }
}

function saveRecord(record) {
  try {
    window.localStorage.setItem(RECORD_KEY, JSON.stringify(record));
  } catch {
    // Storage can be off (private windows): the record then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, readRecord());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let screen = SCREEN_TITLE;
  let record = readRecord();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and the blows.
  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    resetMatch(world);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Round 1. Kira versus Bram. Fight!');
  }

  function endMatch() {
    screen = SCREEN_OVER;
    const winner = world.fighters[world.winner];
    if (world.winner === 0) record.kira += 1;
    else if (world.winner === 1) record.bram += 1;
    saveRecord(record);
    announce(`${winner.def.name} wins the match ${world.fighters[0].roundsWon} rounds to ${world.fighters[1].roundsWon}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) audio.unlock();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startMatch();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER)) {
      startMatch();
      announce('Match restarted.');
    }
  }

  function playSounds(events) {
    if (events & EVENT_KO) audio.ko();
    else if (events & EVENT_HIT) audio.punch();
    if (events & EVENT_BLOCK) audio.block();
    if (events & EVENT_SPECIAL) audio.special();
    if (events & EVENT_ROUND) audio.bell();
    if (events & EVENT_MATCH) audio.win();
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title screen idles the arena behind the menu: keep the intro looping so the
      // fighters stand ready instead of fighting the clock out behind the title.
      if (world.phase !== PHASE_INTRO) resetMatch(world);
      stepWorld(world, { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false }, { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false });
      return;
    }
    const [inputA, inputB] = input.readFighters();
    const events = stepWorld(world, inputA, inputB);
    playSounds(events);
    if (world.phase === PHASE_MATCH_END && screen === SCREEN_PLAY) endMatch();
    else if (events & EVENT_KO) announce('K.O.!');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, record);
  }

  // Leaving the tab pauses a running match rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Clash. Two players, one keyboard. Press Enter to fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
