// Keyboard input for both fighters on one keyboard, plus the menu actions.
// Player 1 (left): A/D move, W jump, S block, F light punch, G heavy kick, H special.
// Player 2 (right): arrows move/jump/block, Comma light punch, Period heavy kick, Slash special.
// Enter or Space confirms and starts; P pauses; R restarts a finished match.
// Attack keys are edge-triggered: holding one down does not repeat the blow.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  light: 'KeyF',
  heavy: 'KeyG',
  special: 'KeyH',
};

const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  light: 'Comma',
  heavy: 'Period',
  special: 'Slash',
};

function emptyInput() {
  return { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false };
}

/** Start listening on the window; call `takeActions()` and `readFighters()` each frame. */
export function createInput() {
  const down = new Set();
  const pressed = new Set();
  let actions = 0;

  function onKeyDown(event) {
    if (event.repeat) return;
    down.add(event.code);
    pressed.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyP') {
      actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyR') {
      actions |= ACTION_RESTART;
    }
    // The arrow keys and space would scroll the page; the game owns them.
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  }

  function onKeyUp(event) {
    down.delete(event.code);
  }

  function onBlur() {
    down.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  function read(keys) {
    const input = emptyInput();
    input.left = down.has(keys.left);
    input.right = down.has(keys.right);
    input.jump = down.has(keys.jump);
    input.block = down.has(keys.block);
    // Attacks fire once, on the press; the set is cleared after each frame's read.
    input.light = pressed.has(keys.light);
    input.heavy = pressed.has(keys.heavy);
    input.special = pressed.has(keys.special);
    return input;
  }

  return {
    /** The two fighters' inputs for this frame; clears the edge-triggered presses. */
    readFighters() {
      const a = read(P1_KEYS);
      const b = read(P2_KEYS);
      pressed.clear();
      return [a, b];
    },
    /** Menu actions pressed since the last call (confirm, pause, restart). */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}

/** The controls as shown on the title screen and the help line. */
export const CONTROLS = [
  { player: 'PLAYER 1 — KIRA', keys: 'A / D move · W jump · S block · F punch · G kick · H Ember Bolt' },
  { player: 'PLAYER 2 — BRAM', keys: '← / → move · ↑ jump · ↓ block · , punch · . kick · / Stone Rush' },
  { player: 'MATCH', keys: 'Enter start · P pause · R restart' },
];
