// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh match for a fixed script of inputs, so the frame is what a short game really
// looks like and the same seed always gives the same frame.
//   start: the title screen, both fighters standing ready in the arena.
//   play:  the fighters close in and trade blows; the frame is taken just after a hit lands,
//          while the spark is still in the air.
//   end:   Kira's autopilot beats a passive Bram twice, and the frame is the winner screen.
import { FIGHTER, STEP } from './config.js';
import { EVENT_HIT, PHASE_MATCH_END, resetMatch, stepWorld } from './combat.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const IDLE = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false };
const WALK_RIGHT = { ...IDLE, right: true };
const WALK_LEFT = { ...IDLE, left: true };

function clone(input) {
  return { ...input };
}

/** The play scene's script, by step count: close in, then trade blows on a fixed rhythm. */
function playInputs(world, step) {
  const [a, b] = world.fighters;
  const gap = Math.abs(b.x - a.x);
  if (world.phase !== 'fight') return [clone(IDLE), clone(IDLE)];
  if (gap > 100) return [clone(WALK_RIGHT), clone(WALK_LEFT)];
  const inputA = clone(IDLE);
  const inputB = clone(IDLE);
  if (step % 42 === 0) inputA.light = true;
  if (step % 42 === 21) inputA.heavy = true;
  if (step % 54 === 27) inputB.heavy = true;
  if (step % 54 === 40) inputB.light = true;
  return [inputA, inputB];
}

/** The end scene's autopilot: Kira walks in and keeps attacking until Bram falls, twice. */
function endInputs(world, step) {
  const [a, b] = world.fighters;
  const inputA = clone(IDLE);
  if (world.phase === 'fight') {
    const gap = Math.abs(b.x - a.x);
    const toward = b.x > a.x ? 'right' : 'left';
    if (gap > 116) {
      inputA[toward] = true;
      if (a.meter >= 35 && step % 60 === 0) inputA.special = true;
    } else if (a.meter >= 35 && step % 30 === 15) {
      inputA.special = true;
    } else if (step % 30 === 0) {
      inputA.heavy = true;
    } else if (step % 30 === 10) {
      inputA.light = true;
    }
  }
  return [inputA, clone(IDLE)];
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it.
 */
export function stageShot(name, world) {
  resetMatch(world);
  if (name !== 'play' && name !== 'end') {
    // Let the intro run a little so the fighters stand ready under the ROUND 1 banner.
    for (let index = 0; index < 50; index += 1) stepWorld(world, IDLE, IDLE);
    // The title's fighter cards cover the middle of the arena, so stand the fighters at
    // the edges where they stay visible beside the cards.
    world.fighters[0].x = 150;
    world.fighters[1].x = 1130;
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    let afterHit = -1;
    for (let step = 0; step < 60 * 20; step += 1) {
      const [inputA, inputB] = playInputs(world, step);
      const events = stepWorld(world, inputA, inputB);
      if (events & EVENT_HIT && afterHit < 0) afterHit = 3;
      if (afterHit > 0) {
        afterHit -= 1;
        if (afterHit === 0) break;
      }
    }
    return { screen: SCREEN_PLAY };
  }
  // end: run the autopilot until the match is decided.
  for (let step = 0; step < 60 * 120; step += 1) {
    const [inputA, inputB] = endInputs(world, step);
    stepWorld(world, inputA, inputB);
    if (world.phase === PHASE_MATCH_END) break;
  }
  // Let the winner's pose settle for half a second.
  for (let index = 0; index < 30; index += 1) stepWorld(world, IDLE, IDLE);
  return { screen: SCREEN_OVER };
}
