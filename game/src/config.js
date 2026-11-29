// Every tuning number, colour and fighter definition in one place. The arena is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 600, floorTop: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds on the round clock, and rounds needed to take the match. */
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

export const FIGHTER = {
  width: 64,
  height: 150,
  walkSpeed: 300,
  jumpSpeed: 780,
  gravity: 2100,
  maxHp: 100,
  maxMeter: 100,
};

/**
 * Every move: how long it winds up (startup), stays dangerous (active) and recovers, how far
 * it reaches from the attacker's centre, and what it does on a clean hit. All times in seconds.
 */
export const MOVES = {
  punch: { startup: 0.08, active: 0.08, recovery: 0.14, range: 84, damage: 5, knock: 140, hitstun: 0.30, meterGain: 9, hitstop: 0.06 },
  kick: { startup: 0.15, active: 0.10, recovery: 0.26, range: 116, damage: 9, knock: 260, hitstun: 0.42, meterGain: 13, hitstop: 0.09 },
  special: { startup: 0.18, active: 0.10, recovery: 0.32, range: 96, damage: 12, knock: 340, hitstun: 0.5, meterGain: 0, meterCost: 35, hitstop: 0.12 },
};

export const PROJECTILE = { speed: 620, width: 34, height: 26, damage: 8, hitstun: 0.34, knock: 200 };

/** Chip damage and pushback when a blow lands on a blocking fighter. */
export const BLOCK = { chip: 1, knock: 90 };

/** Seconds of hitstop (both fighters freeze) and shake on a clean hit. */
export const HITSTOP = { punch: 0.06, kick: 0.09, special: 0.12 };

/** The two fighters. Original names, silhouettes and colours; no commercial character. */
export const FIGHTERS = [
  {
    name: 'KIRA',
    title: 'Ember Fist',
    body: '#ff7a2f',
    dark: '#c94f16',
    trim: '#ffd23e',
    hair: '#8c1d12',
    accent: '#ff9d5c',
    speed: 330,
    special: 'bolt', // a fireball that travels across the arena
    specialName: 'Ember Bolt',
    blurb: 'Fast fists, faster fire.',
  },
  {
    name: 'BRAM',
    title: 'Stone Guard',
    body: '#7d9bb5',
    dark: '#4c6578',
    trim: '#d8e2ea',
    hair: '#2e3a44',
    accent: '#a8c4d8',
    speed: 260,
    special: 'rush', // a shoulder-first dash that carries him through the foe
    specialName: 'Stone Rush',
    blurb: 'Slow feet, heavy hands.',
  },
];

export const PALETTE = {
  skyTop: '#2b1d4e',
  skyMid: '#7a2e4d',
  skyLow: '#e2633a',
  mountainFar: '#4a2b57',
  mountainNear: '#33203f',
  floor: '#3a2f2b',
  floorLine: '#57433a',
  torch: '#ffb347',
  panel: '#1c1626',
  text: '#f5efe6',
  muted: '#b8a89c',
  hpBack: '#3d2530',
  hpLow: '#e5534b',
  hpHigh: '#f2c94c',
  meter: '#58c4dc',
  ko: '#ff3b30',
  banner: '#ffd23e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the match record is kept between visits (this browser only). */
export const RECORD_KEY = 'ember-clash.record';
