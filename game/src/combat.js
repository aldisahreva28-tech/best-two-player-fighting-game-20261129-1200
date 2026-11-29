// The match itself: two fighters, projectiles, sparks, the round clock and the phases of a
// best-of-three match. Everything advances in fixed STEP slices and nothing here touches
// the screen, so the same code runs a live match and the staged screenshot scenes.
//
// Phases: intro (fighters walk in, "ROUND n" then "FIGHT!"), fight, roundEnd (the KO banner
// and slow-mo), matchEnd (the winner stands while the loser stays down).
import { BLOCK, FIELD, FIGHTER, MOVES, PROJECTILE, ROUND_TIME, ROUNDS_TO_WIN, STEP } from './config.js';
import { createFighter, isAttackActive, isAttacking, isBlocking, knockOut, moveOf, resetForRound, startAttack, takeHit } from './fighters.js';
import { range } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;
export const EVENT_SPECIAL = 16;
export const EVENT_MATCH = 32;

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const INTRO_SECONDS = 1.6;
const ROUND_END_SECONDS = 2.6;
const MATCH_END_SECONDS = 6;

const INTRO_X = [FIELD.width * 0.28, FIELD.width * 0.72];

/** A fresh match: round 1, both fighters at full health, intro phase. */
export function createWorld(random) {
  const world = {
    random,
    fighters: [createFighter(0, INTRO_X[0], FIELD.groundY), createFighter(1, INTRO_X[1], FIELD.groundY)],
    projectiles: [],
    particles: [],
    floaters: [],
    round: 1,
    timer: ROUND_TIME,
    phase: PHASE_INTRO,
    phaseT: 0,
    winner: -1,
    roundWinner: -1,
    message: '',
    messageT: 0,
    hitstop: 0,
    shake: 0,
    slowmo: 0,
    time: 0,
    hits: 0,
  };
  return world;
}

/** Back to round 1, both fighters fresh. */
export function resetMatch(world) {
  world.fighters[0].roundsWon = 0;
  world.fighters[1].roundsWon = 0;
  world.round = 1;
  startRound(world);
}

/** Place both fighters for a new round and show its banner. */
function startRound(world) {
  const [a, b] = world.fighters;
  resetForRound(a, INTRO_X[0], FIELD.groundY);
  resetForRound(b, INTRO_X[1], FIELD.groundY);
  world.projectiles.length = 0;
  world.particles.length = 0;
  world.floaters.length = 0;
  world.timer = ROUND_TIME;
  world.phase = PHASE_INTRO;
  world.phaseT = 0;
  world.roundWinner = -1;
  world.hitstop = 0;
  world.shake = 0;
  world.slowmo = 0;
  showMessage(world, `ROUND ${world.round}`, 1.1);
}

function showMessage(world, text, seconds) {
  world.message = text;
  world.messageT = seconds;
}

/** A burst of hit sparks at (x, y) in the attacker's accent colour. */
function sparks(world, x, y, colour, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.random() * Math.PI * 2;
    const speed = range(world.random, 120, 520);
    world.particles.push({
      kind: 'spark',
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 80,
      life: range(world.random, 0.18, 0.42),
      maxLife: 0.42,
      size: range(world.random, 3, 7),
      colour,
    });
  }
}

/** A puff of dust where feet land or a dash begins. */
function dust(world, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      kind: 'dust',
      x: x + range(world.random, -14, 14),
      y: y - range(world.random, 0, 6),
      vx: range(world.random, -70, 70),
      vy: range(world.random, -90, -10),
      life: range(world.random, 0.25, 0.5),
      maxLife: 0.5,
      size: range(world.random, 5, 10),
      colour: '#cbb59a',
    });
  }
}

/** Floating damage text that rises and fades. */
function floater(world, x, y, text, colour) {
  world.floaters.push({ x, y, text, colour, life: 0.8, maxLife: 0.8 });
}

/** Deal damage to `defender` from `attacker`; returns an event bit. */
function dealDamage(world, attacker, defender, damage, knock, hitstun, hitstop, colour) {
  const dir = attacker.facing;
  const blocked = isBlocking(defender) && defender.facing === -attacker.facing;
  if (blocked) {
    defender.hp = Math.max(1, defender.hp - BLOCK.chip);
    defender.vx = BLOCK.knock * dir;
    attacker.meter = Math.min(FIGHTER.maxMeter, attacker.meter + 3);
    sparks(world, defender.x - dir * 34, defender.y - 95, '#cfe6ff', 6);
    floater(world, defender.x, defender.y - 175, 'BLOCK', '#cfe6ff');
    return EVENT_BLOCK;
  }
  defender.hp = Math.max(0, defender.hp - damage);
  attacker.meter = Math.min(FIGHTER.maxMeter, attacker.meter + 6);
  defender.meter = Math.min(FIGHTER.maxMeter, defender.meter + 4);
  world.hits += 1;
  world.hitstop = hitstop;
  world.shake = Math.max(world.shake, damage >= 9 ? 10 : 6);
  const hx = defender.x - dir * 30;
  const hy = defender.y - 100;
  sparks(world, hx, hy, colour, damage >= 9 ? 16 : 10);
  floater(world, defender.x, defender.y - 180, `-${damage}`, '#ffd23e');
  if (defender.hp <= 0) {
    knockOut(defender, dir);
    return EVENT_HIT | EVENT_KO;
  }
  takeHit(defender, hitstun, knock, dir);
  return EVENT_HIT;
}

/** Fire Kira's Ember Bolt, or launch Bram's Stone Rush. */
function fireSpecial(world, f) {
  const move = MOVES.special;
  if (f.def.special === 'bolt') {
    world.projectiles.push({
      owner: f.index,
      x: f.x + f.facing * 52,
      y: f.y - 102,
      vx: PROJECTILE.speed * f.facing,
      life: 1.4,
      colour: f.def.accent,
    });
    sparks(world, f.x + f.facing * 52, f.y - 102, f.def.accent, 8);
  } else {
    // Stone Rush: Bram hurls himself forward, dangerous the whole dash.
    f.vx = 640 * f.facing;
    f.rush = true;
    dust(world, f.x, f.y, 10);
  }
  return EVENT_SPECIAL;
}

/** One fighter's steering for this step. Input: {left,right,jump,block,light,heavy,special}. */
function updateFighter(world, f, foe, input, dt) {
  f.stateT += dt;
  const move = moveOf(f.state);

  if (f.state === 'ko') {
    // A knocked-out fighter tumbles to the floor and stays there.
    f.vy += 2100 * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.y >= FIELD.groundY) {
      f.y = FIELD.groundY;
      f.vy = 0;
      f.vx *= 0.8;
    }
    return;
  }
  if (f.state === 'hit') {
    f.x += f.vx * dt;
    f.vx *= 0.86;
    if (f.stateT >= (f.hitstun ?? 0.3)) {
      f.state = 'idle';
      f.stateT = 0;
      f.vx = 0;
    }
    return;
  }
  if (f.state === 'win') return;

  // Attack states run their course; the blow lands in the active window.
  if (isAttacking(f)) {
    if (move && f.stateT >= move.startup && !f.attackHasHit) {
      if (f.state === 'special' && !f.specialUsed) {
        f.specialUsed = true;
        fireSpecial(world, f);
      }
    }
    // Bram's rush carries him forward while it is active.
    if (f.state === 'special' && f.rush) {
      f.x += f.vx * dt;
      const gap = Math.abs(foe.x - f.x);
      if (!f.attackHasHit && gap < 78 && Math.abs(foe.y - f.y) < 120) {
        f.attackHasHit = true;
        const ev = dealDamage(world, f, foe, MOVES.special.damage, MOVES.special.knock, MOVES.special.hitstun, MOVES.special.hitstop, f.def.accent);
        world.pendingEvents = (world.pendingEvents ?? 0) | ev;
        f.rush = false;
        f.vx = 0;
      }
      if (f.stateT >= move.startup + move.active + 0.1) f.rush = false;
    }
    if (move && f.stateT >= move.startup + move.active + move.recovery) {
      f.state = 'idle';
      f.stateT = 0;
      f.vx = 0;
      f.rush = false;
    }
    return;
  }

  // Steering: walk, jump, crouch/block. Facing always tracks the foe. Airborne fighters keep
  // their jump until they land; only a grounded fighter can walk, block or attack.
  f.facing = foe.x >= f.x ? 1 : -1;
  const speed = f.def.speed;
  let moving = false;
  if (input.left && !input.right) {
    f.vx = -speed;
    moving = true;
  } else if (input.right && !input.left) {
    f.vx = speed;
    moving = true;
  } else {
    f.vx = 0;
  }
  if (!f.onGround) {
    f.state = 'jump';
  } else if (input.block) {
    f.state = 'block';
    f.vx = 0;
  } else if (input.jump) {
    f.state = 'jump';
    f.vy = -FIGHTER.jumpSpeed;
    f.onGround = false;
    dust(world, f.x, f.y, 6);
  } else if (moving) {
    f.state = 'walk';
  } else {
    f.state = 'idle';
  }

  // Attacks are edge-triggered by the input layer; holding a key does not repeat them.
  if (input.light) startAttack(f, 'punch');
  else if (input.heavy) startAttack(f, 'kick');
  else if (input.special) startAttack(f, 'special');
}

/** Move a fighter, keep them in the arena and on the floor. */
function integrate(f, dt) {
  f.x += f.vx * dt;
  if (!f.onGround) {
    f.vy += FIGHTER.gravity * dt;
    f.y += f.vy * dt;
    if (f.y >= FIELD.groundY) {
      f.y = FIELD.groundY;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') {
        f.state = 'idle';
        f.stateT = 0;
      }
    }
  }
  const half = FIGHTER.width / 2;
  f.x = Math.max(half + 8, Math.min(FIELD.width - half - 8, f.x));
}

/** Check a melee blow's active frames against the foe. */
function checkMelee(world, attacker, defender) {
  const move = moveOf(attacker.state);
  if (!move || !isAttackActive(attacker) || attacker.attackHasHit) return 0;
  if (attacker.state === 'special' && attacker.def.special === 'rush') return 0; // the rush handles its own hit
  const gap = Math.abs(defender.x - attacker.x);
  const reach = move.range + FIGHTER.width / 2;
  const heightOk = Math.abs(defender.y - attacker.y) < 130;
  const inFront = Math.sign(defender.x - attacker.x) === attacker.facing || gap < 30;
  if (gap < reach && heightOk && inFront) {
    attacker.attackHasHit = true;
    return dealDamage(world, attacker, defender, move.damage, move.knock, move.hitstun, move.hitstop, attacker.def.accent);
  }
  return 0;
}

/** Move projectiles and test them against the fighter who did not fire them. */
function updateProjectiles(world, dt) {
  for (const p of world.projectiles) {
    p.x += p.vx * dt;
    p.life -= dt;
    if (world.random() < 0.5) {
      world.particles.push({
        kind: 'spark', x: p.x, y: p.y + range(world.random, -8, 8),
        vx: -p.vx * 0.08, vy: range(world.random, -30, 30),
        life: 0.25, maxLife: 0.25, size: 3, colour: p.colour,
      });
    }
    const foe = world.fighters[1 - p.owner];
    const hit = Math.abs(foe.x - p.x) < 44 && foe.y - 150 < p.y && p.y < foe.y + 6;
    if (hit) {
      p.life = 0;
      const attacker = world.fighters[p.owner];
      world.pendingEvents = (world.pendingEvents ?? 0) | dealDamage(world, attacker, foe, PROJECTILE.damage, PROJECTILE.knock, PROJECTILE.hitstun, 0.07, p.colour);
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < FIELD.width + 40);
}

/** Age particles and floaters; dead ones drop out. */
function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.kind === 'spark' ? 900 * dt : -40 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) {
    f.y -= 46 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}

/** End the round: the winner takes a round point, or the clock decides it. */
function endRound(world, winnerIndex) {
  world.phase = PHASE_ROUND_END;
  world.phaseT = 0;
  world.roundWinner = winnerIndex;
  world.slowmo = 0.45;
  if (winnerIndex >= 0) {
    world.fighters[winnerIndex].roundsWon += 1;
    world.fighters[winnerIndex].state = 'win';
    world.fighters[winnerIndex].stateT = 0;
    showMessage(world, 'K.O.!', 2.2);
  } else {
    showMessage(world, 'DRAW', 2.2);
  }
}

/** Advance the match one fixed step. `inputA`/`inputB` are the two fighters' inputs. */
export function stepWorld(world, inputA, inputB, dt = STEP) {
  world.pendingEvents = 0;
  let events = 0;

  // Hitstop freezes the fighters (but not the sparks) for a beat after a clean hit.
  if (world.hitstop > 0) {
    world.hitstop -= dt;
    updateParticles(world, dt);
    world.time += dt;
    return world.pendingEvents;
  }

  const scale = world.slowmo > 0 ? 0.35 : 1;
  const sdt = dt * scale;
  if (world.slowmo > 0) world.slowmo -= dt;
  world.time += dt;

  if (world.messageT > 0) world.messageT -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - 40 * dt);

  const [a, b] = world.fighters;

  if (world.phase === PHASE_INTRO) {
    world.phaseT += dt;
    if (world.phaseT >= INTRO_SECONDS) {
      world.phase = PHASE_FIGHT;
      world.phaseT = 0;
      showMessage(world, 'FIGHT!', 0.8);
      events |= EVENT_ROUND;
    }
    updateParticles(world, sdt);
    return events | world.pendingEvents;
  }

  if (world.phase === PHASE_ROUND_END) {
    world.phaseT += sdt;
    updateFighter(world, a, b, { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false }, sdt);
    updateFighter(world, b, a, { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false }, sdt);
    integrate(a, sdt);
    integrate(b, sdt);
    updateParticles(world, sdt);
    if (world.phaseT >= ROUND_END_SECONDS) {
      if (world.roundWinner >= 0 && world.fighters[world.roundWinner].roundsWon >= ROUNDS_TO_WIN) {
        world.phase = PHASE_MATCH_END;
        world.phaseT = 0;
        world.winner = world.roundWinner;
        showMessage(world, `${world.fighters[world.winner].def.name} WINS!`, MATCH_END_SECONDS);
        events |= EVENT_MATCH;
      } else {
        world.round += 1;
        startRound(world);
      }
    }
    return events | world.pendingEvents;
  }

  if (world.phase === PHASE_MATCH_END) {
    world.phaseT += dt;
    updateParticles(world, sdt);
    return events | world.pendingEvents;
  }

  // PHASE_FIGHT: the clock runs, the fighters move, blows land.
  world.timer -= dt;
  if (world.timer <= 0) {
    world.timer = 0;
    const winner = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1;
    if (winner >= 0) {
      const loser = world.fighters[1 - winner];
      loser.hp = 0;
      knockOut(loser, world.fighters[winner].facing);
      events |= EVENT_KO;
    }
    endRound(world, winner);
    return events | world.pendingEvents;
  }

  updateFighter(world, a, b, inputA, sdt);
  updateFighter(world, b, a, inputB, sdt);
  events |= checkMelee(world, a, b);
  events |= checkMelee(world, b, a);
  integrate(a, sdt);
  integrate(b, sdt);

  // Fighters cannot walk through each other: push them apart, leaving a visible gap so
  // the two bodies read as two fighters, not one merged shape.
  const gap = b.x - a.x;
  const minGap = 92;
  if (Math.abs(gap) < minGap && Math.abs(a.y - b.y) < 120) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= push * dir;
    b.x += push * dir;
  }

  updateProjectiles(world, sdt);
  updateParticles(world, sdt);

  if (events & EVENT_KO) {
    const koWinner = a.ko ? 1 : b.ko ? 0 : -1;
    endRound(world, koWinner);
  }
  return events | world.pendingEvents;
}
