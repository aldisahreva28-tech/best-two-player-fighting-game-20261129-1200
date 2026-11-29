// Everything the player sees: the dusk arena, two hand-drawn fighters in their stances, the
// health bars and round clock, and the title, pause and winner screens. It only reads the
// world; it never changes it.

import { FIELD, FIGHTER, FONT, PALETTE, ROUND_TIME } from './config.js';
import { CONTROLS } from './input.js';
import { isAttackActive, moveOf } from './fighters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** The arena: a dusk sky, a low sun, two ridges of mountains, torches and a stone floor. */
function drawArena(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);

  // Low sun and its glow.
  const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 260);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 150, 80, 0.55)');
  sun.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(340, 170, 600, 600);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(640, 470, 58, 0, Math.PI * 2);
  ctx.fill();

  // Two mountain ridges.
  ctx.fillStyle = PALETTE.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  ctx.lineTo(0, 470);
  ctx.lineTo(180, 350);
  ctx.lineTo(340, 460);
  ctx.lineTo(520, 330);
  ctx.lineTo(700, 470);
  ctx.lineTo(880, 360);
  ctx.lineTo(1060, 480);
  ctx.lineTo(1280, 380);
  ctx.lineTo(1280, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  ctx.lineTo(0, 540);
  ctx.lineTo(240, 470);
  ctx.lineTo(470, 545);
  ctx.lineTo(760, 460);
  ctx.lineTo(1010, 545);
  ctx.lineTo(1280, 480);
  ctx.lineTo(1280, FIELD.groundY);
  ctx.closePath();
  ctx.fill();

  // Torches on posts at the arena's edges, flames flickering with time.
  for (const x of [70, 1210]) {
    ctx.fillStyle = '#241a12';
    ctx.fillRect(x - 5, 470, 10, 130);
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(x - 11, 462, 22, 12);
    const flick = Math.sin(time * 9 + x) * 4;
    ctx.fillStyle = PALETTE.torch;
    ctx.beginPath();
    ctx.moveTo(x, 430 + flick);
    ctx.quadraticCurveTo(x + 14, 448, x, 464);
    ctx.quadraticCurveTo(x - 14, 448, x, 430 + flick);
    ctx.fill();
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath();
    ctx.arc(x, 450, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stone floor with flagstones and a centre emblem.
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.strokeStyle = PALETTE.floorLine;
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const x = i * 160;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY);
    ctx.lineTo(x - 40, FIELD.height);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 648);
  ctx.lineTo(FIELD.width, 648);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 210, 62, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, FIELD.groundY + 60, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(640, FIELD.groundY + 24);
  ctx.lineTo(640, FIELD.groundY + 96);
  ctx.moveTo(604, FIELD.groundY + 60);
  ctx.lineTo(676, FIELD.groundY + 60);
  ctx.stroke();
}

/**
 * One fighter, drawn from primitives in local space (feet at 0,0, facing right): a shadow,
 * legs, torso, head with their own hair, and arms or a leg that extend with the attack.
 * Bram is drawn broader and heavier than Kira.
 */
function drawFighter(ctx, f, time) {
  const def = f.def;
  const heavy = f.index === 1;
  const bulk = heavy ? 1.28 : 1;
  const hipY = -78 * (heavy ? 1.04 : 1);
  const shoulderY = -128;
  const headR = heavy ? 21 : 18;
  const headY = shoulderY - headR - 4;

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  // Shadow on the floor.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 46 * bulk, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    // Flat on their back, head toward the foe they lost to.
    ctx.rotate(0.12);
    ctx.translate(0, -14);
    limb(ctx, -52, 0, 40, 0, 30 * bulk, def.dark);
    ctx.fillStyle = def.body;
    rr(ctx, -58, -30, 96, 30, 12);
    ctx.fill();
    ctx.fillStyle = def.trim;
    ctx.fillRect(-14, -8, 10, 8);
    ctx.fillStyle = def.hair;
    ctx.beginPath();
    ctx.arc(52, -14, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5efe6';
    ctx.beginPath();
    ctx.arc(58, -20, 3, 0, Math.PI * 2);
    ctx.arc(66, -16, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const crouched = f.state === 'crouch' || f.state === 'block';
  const squash = crouched ? 0.82 : 1;
  const bob = f.state === 'walk' ? Math.sin(time * 11 + f.index * 2) * 3 : Math.sin(time * 2.4 + f.index) * 1.5;
  const move = moveOf(f.state);
  const attackT = f.stateT;
  const striking = isAttackActive(f);
  const flash = f.state === 'hit' && f.stateT < 0.14;
  const body = flash ? '#ffffff' : def.body;
  const dark = flash ? '#ffe9e9' : def.dark;

  ctx.scale(1, squash);
  ctx.translate(0, bob);

  // Legs: a fighting stance, one foot forward; tucked while jumping, extended for a kick.
  const frontFootX = f.state === 'kick' && striking ? 96 : 34;
  const frontFootY = f.state === 'kick' && striking ? hipY + 26 : 0;
  const backFootX = f.state === 'jump' ? 6 : -30;
  const backFootY = f.state === 'jump' ? -26 : 0;
  limb(ctx, -6, hipY, backFootX, backFootY, 13 * bulk, dark);
  limb(ctx, 6, hipY, frontFootX, frontFootY, 13 * bulk, dark);
  // Feet.
  ctx.fillStyle = '#241a12';
  ctx.fillRect(frontFootX - 4, frontFootY - 6, 26, 8);
  ctx.fillRect(backFootX - 12, backFootY - 6, 24, 8);

  // Torso, leaning into a punch or a rush, recoiling from a hit.
  const lean = f.state === 'punch' && striking ? 10 : f.state === 'special' && f.rush ? 16 : f.state === 'hit' ? -12 : f.state === 'win' ? -6 : 4;
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate((lean * Math.PI) / 180);
  ctx.fillStyle = body;
  rr(ctx, -26 * bulk, shoulderY - hipY - 6, 52 * bulk, 78, 12);
  ctx.fill();
  // Belt and trim.
  ctx.fillStyle = def.trim;
  ctx.fillRect(-26 * bulk, -8, 52 * bulk, 7);
  if (heavy) {
    // Bram's shoulder pads.
    ctx.fillStyle = def.trim;
    ctx.beginPath();
    ctx.arc(-20 * bulk, shoulderY - hipY + 6, 13, 0, Math.PI * 2);
    ctx.arc(20 * bulk, shoulderY - hipY + 6, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arms: guard up by default; the front arm snaps out for a punch, both rise for a win.
  const guardY = shoulderY - hipY + 12;
  if (f.state === 'win') {
    limb(ctx, -16 * bulk, guardY, -34, guardY - 52, 11 * bulk, body);
    limb(ctx, 16 * bulk, guardY, 30, guardY - 58, 11 * bulk, body);
  } else if (f.state === 'punch' && striking) {
    limb(ctx, 16 * bulk, guardY, 92, guardY - 4, 12 * bulk, body);
    limb(ctx, -14 * bulk, guardY, 6, guardY + 22, 11 * bulk, dark);
  } else if (f.state === 'special' && f.def.special === 'bolt') {
    // Both hands forward, cupping the ember.
    limb(ctx, 16 * bulk, guardY, 62, guardY - 6, 12 * bulk, body);
    limb(ctx, -12 * bulk, guardY, 44, guardY + 8, 11 * bulk, dark);
    if (attackT >= move.startup) {
      ctx.fillStyle = def.accent;
      ctx.beginPath();
      ctx.arc(74, guardY - 4, 13 + Math.sin(time * 20) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(74, guardY - 4, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Guard: forearms up in front of the chest.
    limb(ctx, 14 * bulk, guardY, 38, guardY - 26, 11 * bulk, body);
    limb(ctx, -12 * bulk, guardY, 8, guardY - 30, 11 * bulk, dark);
  }
  ctx.restore();

  // Head with hair: Kira's ponytail streams behind her, Bram wears a headband.
  ctx.fillStyle = flash ? '#ffffff' : '#f0c8a0';
  ctx.beginPath();
  ctx.arc(8, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.hair;
  if (heavy) {
    ctx.beginPath();
    ctx.arc(6, headY - 6, headR, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.trim;
    ctx.fillRect(8 - headR, headY - 8, headR * 2, 5);
  } else {
    ctx.beginPath();
    ctx.arc(4, headY - 7, headR - 1, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    // Ponytail.
    ctx.beginPath();
    ctx.moveTo(-8, headY - 12);
    ctx.quadraticCurveTo(-34, headY - 6, -30, headY + 26);
    ctx.quadraticCurveTo(-18, headY + 8, -10, headY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.trim;
    ctx.fillRect(8 - headR, headY - 9, headR * 2, 4);
  }
  // Eye, always looking at the foe.
  ctx.fillStyle = '#1c1626';
  ctx.beginPath();
  ctx.arc(18, headY - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** A fireball and its trail, and the burst of a rush. */
function drawProjectiles(ctx, world) {
  for (const p of world.projectiles) {
    const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 26);
    glow.addColorStop(0, '#fff3c4');
    glow.addColorStop(0.4, p.colour);
    glow.addColorStop(1, 'rgba(255, 122, 47, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.colour;
      ctx.lineWidth = p.size * 0.7;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawBar(ctx, x, y, w, h, frac, colour, flip) {
  ctx.fillStyle = PALETTE.hpBack;
  rr(ctx, x, y, w, h, 5);
  ctx.fill();
  const inner = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (inner > 0) {
    ctx.fillStyle = colour;
    if (flip) rr(ctx, x + w - 2 - inner, y + 2, inner, h - 4, 4);
    else rr(ctx, x + 2, y + 2, inner, h - 4, 4);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(245, 239, 230, 0.5)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 5);
  ctx.stroke();
}

function drawHud(ctx, world) {
  const [a, b] = world.fighters;
  ctx.textBaseline = 'alphabetic';
  // Health bars.
  drawBar(ctx, 40, 30, 460, 26, a.hp / 100, a.hp <= 25 ? PALETTE.hpLow : PALETTE.hpHigh, false);
  drawBar(ctx, 780, 30, 460, 26, b.hp / 100, b.hp <= 25 ? PALETTE.hpLow : PALETTE.hpHigh, true);
  // Names and round pips.
  ctx.font = `bold 24px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${a.def.name} · ${a.def.title}`, 40, 84);
  ctx.textAlign = 'right';
  ctx.fillText(`${b.def.name} · ${b.def.title}`, 1240, 84);
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < a.roundsWon ? PALETTE.banner : 'rgba(245, 239, 230, 0.25)';
    ctx.beginPath();
    ctx.arc(52 + i * 26, 102, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? PALETTE.banner : 'rgba(245, 239, 230, 0.25)';
    ctx.beginPath();
    ctx.arc(1228 - i * 26, 102, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Round clock.
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.banner;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = Math.ceil(world.timer) <= 10 ? PALETTE.ko : PALETTE.text;
  ctx.font = `bold 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(world.timer))), 640, 64);
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`ROUND ${world.round}`, 640, 106);
  // Special meters.
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(a.def.specialName.toUpperCase(), 40, 132);
  drawBar(ctx, 40, 138, 220, 10, a.meter / 100, PALETTE.meter, false);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.specialName.toUpperCase(), 1240, 132);
  drawBar(ctx, 1020, 138, 220, 10, b.meter / 100, PALETTE.meter, true);
  // "H" hints when a special is ready.
  if (a.meter >= 35) {
    ctx.fillStyle = PALETTE.banner;
    ctx.textAlign = 'left';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('H READY', 268, 150);
  }
  if (b.meter >= 35) {
    ctx.fillStyle = PALETTE.banner;
    ctx.textAlign = 'right';
    ctx.fillText('/ READY', 1012, 150);
  }
}

/** A big centre banner while a message is up (ROUND 1, FIGHT!, K.O.!). */
function drawMessage(ctx, world) {
  if (!world.message || world.messageT <= 0) return;
  const alpha = Math.min(1, world.messageT * 2);
  ctx.globalAlpha = alpha;
  ctx.font = `900 84px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(28, 22, 38, 0.9)';
  ctx.strokeText(world.message, 640, 330);
  ctx.fillStyle = world.message === 'K.O.!' ? PALETTE.ko : PALETTE.banner;
  ctx.fillText(world.message, 640, 330);
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, world, record) {
  ctx.fillStyle = 'rgba(20, 14, 30, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.font = `900 110px ${FONT}`;
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(28, 22, 38, 0.95)';
  ctx.strokeText('EMBER CLASH', 640, 190);
  const grad = ctx.createLinearGradient(0, 110, 0, 200);
  grad.addColorStop(0, '#ffd23e');
  grad.addColorStop(1, '#ff7a2f');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 190);
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('A two-player fighting game — best of three rounds', 640, 236);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Kira, the Ember Fist, meets Bram, the Stone Guard. First to two rounds takes the match.', 640, 270);

  // Fighter cards.
  for (const [i, f] of world.fighters.entries()) {
    const cx = i === 0 ? 420 : 860;
    ctx.fillStyle = 'rgba(28, 22, 38, 0.8)';
    rr(ctx, cx - 190, 310, 380, 150, 14);
    ctx.fill();
    ctx.strokeStyle = f.def.accent;
    ctx.lineWidth = 2;
    rr(ctx, cx - 190, 310, 380, 150, 14);
    ctx.stroke();
    ctx.font = `900 34px ${FONT}`;
    ctx.fillStyle = f.def.body;
    ctx.fillText(f.def.name, cx, 356);
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(f.def.title, cx, 386);
    ctx.font = `17px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(f.def.blurb, cx, 414);
    ctx.fillText(`Special: ${f.def.specialName}`, cx, 440);
  }

  // Controls.
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  let y = 510;
  for (const row of CONTROLS) {
    ctx.fillText(`${row.player}:  ${row.keys}`, 640, y);
    y += 26;
  }
  const pulse = 0.65 + Math.sin(world.time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = PALETTE.banner;
  ctx.fillText('PRESS ENTER TO FIGHT', 640, 640);
  ctx.globalAlpha = 1;
  if (record && (record.kira > 0 || record.bram > 0)) {
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Match record on this machine: ${record.kira} wins for Kira · ${record.bram} wins for Bram`, 640, 678);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 14, 30, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.font = `900 72px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('PAUSED', 640, 330);
  ctx.font = `22px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press P to resume · R to restart the match', 640, 380);
}

function drawOver(ctx, world, record) {
  const winner = world.fighters[world.winner];
  ctx.fillStyle = 'rgba(20, 14, 30, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.font = `900 76px ${FONT}`;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(28, 22, 38, 0.95)';
  const line = `${winner.def.name} WINS!`;
  ctx.strokeText(line, 640, 300);
  ctx.fillStyle = winner.def.body;
  ctx.fillText(line, 640, 300);
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`${winner.def.name}, ${winner.def.title} — ${world.fighters[0].roundsWon} : ${world.fighters[1].roundsWon} after ${world.round} round${world.round === 1 ? '' : 's'}`, 640, 352);
  if (record && (record.kira > 0 || record.bram > 0)) {
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Match record on this machine: ${record.kira} wins for Kira · ${record.bram} wins for Bram`, 640, 392);
  }
  const pulse = 0.65 + Math.sin(world.time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = PALETTE.banner;
  ctx.fillText('PRESS ENTER TO FIGHT AGAIN', 640, 470);
  ctx.globalAlpha = 1;
}

/** Create the renderer for a canvas; draw() paints one frame for a screen. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  return {
    draw(world, screen, record) {
      const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#14101c';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const ox = (canvas.width - FIELD.width * scale) / 2;
      const oy = (canvas.height - FIELD.height * scale) / 2;
      ctx.setTransform(scale, 0, 0, scale, ox, oy);
      // Screen shake after a heavy hit.
      if (world.shake > 0) {
        ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
      }
      drawArena(ctx, world.time);
      if (screen === SCREEN_TITLE) {
        for (const f of world.fighters) drawFighter(ctx, f, world.time);
        drawTitle(ctx, world, record);
        return;
      }
      drawProjectiles(ctx, world);
      for (const f of world.fighters) drawFighter(ctx, f, world.time);
      drawParticles(ctx, world);
      drawHud(ctx, world);
      // The winner screen draws its own banner; the match message would print over it.
      if (screen !== SCREEN_OVER) drawMessage(ctx, world);
      if (screen === SCREEN_PAUSED) drawPaused(ctx);
      if (screen === SCREEN_OVER) drawOver(ctx, world, record);
    },
  };
}
