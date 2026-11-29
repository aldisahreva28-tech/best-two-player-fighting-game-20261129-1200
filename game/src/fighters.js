// One fighter: its body, its state machine and the small helpers the combat step uses.
// A fighter is always in exactly one state; stateT counts seconds spent in that state.
// States: idle, walk, jump, crouch, block, punch, kick, special, hit, ko, win.
import { FIGHTER, FIGHTERS, MOVES } from './config.js';

/** A fresh fighter for `index` (0 = left, Kira; 1 = right, Bram) standing at `x`. */
export function createFighter(index, x, groundY) {
  const def = FIGHTERS[index];
  return {
    index,
    def,
    x,
    y: groundY,
    vx: 0,
    vy: 0,
    facing: index === 0 ? 1 : -1,
    hp: FIGHTER.maxHp,
    meter: 0,
    roundsWon: 0,
    state: 'idle',
    stateT: 0,
    attackHasHit: false,
    attackId: 0,
    onGround: true,
    specialUsed: false,
    ko: false,
  };
}

/** The move table entry for an attack state, or null for a non-attack state. */
export function moveOf(state) {
  if (state === 'punch') return MOVES.punch;
  if (state === 'kick') return MOVES.kick;
  if (state === 'special') return MOVES.special;
  return null;
}

/** True while the fighter is mid-attack (startup, active or recovery). */
export function isAttacking(f) {
  return f.state === 'punch' || f.state === 'kick' || f.state === 'special';
}

/** True while the fighter cannot be steered (hit, KO, attacking, celebrating). */
export function isBusy(f) {
  return isAttacking(f) || f.state === 'hit' || f.state === 'ko' || f.state === 'win';
}

/** True while the fighter is in the active frames of an attack: the blow can land now. */
export function isAttackActive(f) {
  const move = moveOf(f.state);
  if (!move) return false;
  return f.stateT >= move.startup && f.stateT < move.startup + move.active;
}

/** True while the fighter is holding a guard that faces the other fighter. */
export function isBlocking(f) {
  return f.state === 'block' || f.state === 'crouch';
}

/** Start an attack; returns false when the fighter cannot attack right now. */
export function startAttack(f, kind) {
  if (isBusy(f) || !f.onGround) return false;
  if (kind === 'special' && f.meter < MOVES.special.meterCost) return false;
  if (kind === 'special') f.meter -= MOVES.special.meterCost;
  f.state = kind;
  f.stateT = 0;
  f.attackHasHit = false;
  f.specialUsed = false;
  f.attackId += 1;
  return true;
}

/** Put the fighter into hitstun after a clean hit. */
export function takeHit(f, hitstun, knock, direction) {
  f.state = 'hit';
  f.stateT = 0;
  f.vx = knock * direction;
  f.hitstun = hitstun;
}

/** Knock the fighter out: the round is over for them. */
export function knockOut(f, direction) {
  f.state = 'ko';
  f.stateT = 0;
  f.ko = true;
  f.vx = 320 * direction;
  f.vy = -260;
  f.onGround = false;
}

/** Stand the fighter back up for a new round, keeping the rounds they have won. */
export function resetForRound(f, x, groundY) {
  f.x = x;
  f.y = groundY;
  f.vx = 0;
  f.vy = 0;
  f.facing = f.index === 0 ? 1 : -1;
  f.hp = FIGHTER.maxHp;
  f.meter = Math.min(f.meter, 50);
  f.state = 'idle';
  f.stateT = 0;
  f.attackHasHit = false;
  f.specialUsed = false;
  f.onGround = true;
  f.ko = false;
}
