// render.js — everything the player sees: the HUD (health bars, timer, round
// pips, special and super meters, combo counters), the four fighters drawn as
// original vector characters with their own weapons and silhouettes, hit
// sparks and dust, the character-select screen, and the title / round / KO
// banners. All art is drawn in code; no image asset is loaded.

import { drawStage } from './stage.js';
import { FIGHTER_DEFS, FIGHTER_ORDER, FLOOR_Y } from './fighters.js';

const W = 1280, H = 720;

export function render(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawStage(ctx, game.frame);
  drawProjectiles(ctx, game);
  // The fighter further back (lower y) draws first so the front one overlaps.
  const [a, b] = [...game.fighters].sort((p, q) => p.y - q.y);
  drawFighter(ctx, a, game.frame);
  drawFighter(ctx, b, game.frame);
  drawParticles(ctx, game);
  drawFloaters(ctx, game);
  ctx.restore();
  // A super going off washes the screen in gold for a few frames.
  if (game.superFlash > 0) {
    ctx.fillStyle = `rgba(255, 220, 120, ${game.superFlash / 14 * 0.45})`;
    ctx.fillRect(0, 0, W, H);
  }
  // The select screen is its own full-screen layout: no fight HUD behind it.
  if (game.phase !== 'select') drawHUD(ctx, game);
  if (game.phase === 'title') drawTitle(ctx, game);
  if (game.phase === 'select') drawSelect(ctx, game);
  if (game.banner) drawBanner(ctx, game);
}

/* ---------------- the fighters ---------------- */

// Four silhouettes, four reads at a glance:
// Kestrel — tall, teal, gold crest, wing-cape.
// Bramble — wide, moss green, stone fists and shoulders.
// Cinder — ember red, horned helm, a burning blade in hand.
// Vesper — small, violet, hooded, twin daggers.
function drawFighter(ctx, f, frame) {
  const c = f.def.colors;
  const dir = f.dir;
  const h = f.def.height;
  const w = f.def.width;
  const x = f.x;
  const y = f.y;
  const crouch = f.state === 'crouch' || f.state === 'block';
  const bodyH = crouch ? h * 0.72 : h;
  const bob = f.state === 'idle' ? Math.sin(frame * 0.08 + (f.id === 'bramble' ? 2 : f.id === 'cinder' ? 4 : 1)) * 2 : 0;
  const top = y - bodyH + bob;
  const flash = f.flash > 0;

  ctx.save();
  ctx.translate(x, 0);
  ctx.scale(dir, 1); // draw facing right, flip for the left-facing fighter

  // Shadow on the floor.
  const airH = Math.max(0, FLOOR_Y - y);
  ctx.fillStyle = `rgba(0,0,0,${Math.max(0.12, 0.35 - airH / 600)})`;
  ctx.beginPath();
  ctx.ellipse(0, FLOOR_Y + 8, w * 0.55, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') { drawKO(ctx, f, c); ctx.restore(); return; }

  const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  // Lean: hit reels back, an attack leans in, a dash leans hard forward.
  const lean = f.state === 'hit' ? -0.22 : f.state === 'attack' ? 0.12 : f.state === 'dash' ? 0.3 : 0;
  ctx.translate(0, top);
  ctx.rotate(lean);

  // Legs.
  ctx.fillStyle = c.dark;
  leg(ctx, -w * 0.18, bodyH * 0.55, legSwing, bodyH);
  leg(ctx, w * 0.18, bodyH * 0.55, -legSwing, bodyH);
  // Torso: chest plate with a lighter centre panel.
  ctx.fillStyle = flash ? '#ffffff' : c.main;
  roundRect(ctx, -w / 2, bodyH * 0.18, w, bodyH * 0.5, 10);
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : c.dark;
  roundRect(ctx, -w * 0.3, bodyH * 0.22, w * 0.6, bodyH * 0.3, 6);
  ctx.fill();
  // Belt / trim.
  ctx.fillStyle = c.trim;
  ctx.fillRect(-w / 2, bodyH * 0.58, w, 6);
  // Head.
  const hy = bodyH * 0.02;
  ctx.fillStyle = flash ? '#ffffff' : c.skin;
  ctx.beginPath();
  ctx.arc(2, hy, w * 0.26, 0, Math.PI * 2);
  ctx.fill();
  // Headgear and shoulders: the silhouette-makers, one per fighter.
  drawHeadgear(ctx, f, c, bodyH, w, hy, flash);
  // Eyes: a determined slit, always looking at the foe.
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(6, hy - 4, 7, 3);
  if (f.id === 'vesper') {
    // Vesper's hood shadow hides all but the eyes.
    ctx.fillStyle = c.dark;
    ctx.beginPath();
    ctx.arc(2, hy - 2, w * 0.26, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    ctx.fillStyle = '#9fe8ff';
    ctx.fillRect(6, hy - 4, 7, 3);
  }

  // Arms and weapons: the attack tells the pose.
  drawArms(ctx, f, c, bodyH, w, flash);
  ctx.restore();
}

function drawHeadgear(ctx, f, c, bodyH, w, hy, flash) {
  if (f.id === 'kestrel') {
    // Gold crest, swept back like a falcon's.
    ctx.fillStyle = c.trim;
    ctx.beginPath();
    ctx.moveTo(-6, hy - 10);
    ctx.lineTo(16, hy - 30);
    ctx.lineTo(10, hy - 8);
    ctx.closePath();
    ctx.fill();
    // Wing-cape flowing behind.
    ctx.fillStyle = c.dark;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 2, bodyH * 0.2);
    ctx.quadraticCurveTo(-w * 0.95, bodyH * 0.5, -w * 0.7, bodyH * 0.85);
    ctx.quadraticCurveTo(-w * 0.4, bodyH * 0.6, -w / 2 + 2, bodyH * 0.45);
    ctx.closePath();
    ctx.fill();
  } else if (f.id === 'bramble') {
    // Moss shoulders and a stone-grey head.
    ctx.fillStyle = c.light;
    ctx.beginPath();
    ctx.arc(-w * 0.32, bodyH * 0.22, 13, 0, Math.PI * 2);
    ctx.arc(w * 0.3, bodyH * 0.2, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a7a5c';
    ctx.beginPath();
    ctx.arc(2, hy - 4, w * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.id === 'cinder') {
    // Horned helm and heavy pauldrons.
    ctx.fillStyle = flash ? '#ffffff' : c.dark;
    ctx.beginPath();
    ctx.arc(2, hy - 2, w * 0.27, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.trim;
    ctx.beginPath();
    ctx.moveTo(-8, hy - 10);
    ctx.lineTo(-20, hy - 26);
    ctx.lineTo(-4, hy - 14);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, hy - 12);
    ctx.lineTo(22, hy - 26);
    ctx.lineTo(14, hy - 10);
    ctx.closePath();
    ctx.fill();
    // Pauldrons.
    ctx.fillStyle = flash ? '#ffffff' : c.light;
    ctx.beginPath();
    ctx.arc(-w * 0.3, bodyH * 0.2, 12, 0, Math.PI * 2);
    ctx.arc(w * 0.3, bodyH * 0.2, 12, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Vesper: a hood and a high collar.
    ctx.fillStyle = flash ? '#ffffff' : c.dark;
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, hy + 10);
    ctx.quadraticCurveTo(-w * 0.4, hy - 22, 2, hy - 24);
    ctx.quadraticCurveTo(w * 0.42, hy - 22, w * 0.3, hy + 10);
    ctx.quadraticCurveTo(0, hy - 2, -w * 0.3, hy + 10);
    ctx.fill();
    ctx.fillStyle = c.light;
    ctx.beginPath();
    ctx.arc(-w * 0.32, bodyH * 0.22, 10, 0, Math.PI * 2);
    ctx.arc(w * 0.3, bodyH * 0.2, 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

function leg(ctx, x, y, swing, bodyH) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swing * 0.02);
  roundRect(ctx, -6, 0, 12, bodyH * 0.34, 5);
  ctx.fill();
  ctx.restore();
}

function drawArms(ctx, f, c, bodyH, w, flash) {
  const attacking = f.state === 'attack' && f.attack;
  const move = attacking ? f.attack.move : null;
  const t = f.stateT;
  // How far the striking limb is extended right now: ramps up through startup,
  // full during active, back during recovery.
  let ext = 0;
  if (attacking) {
    const { startup, active, recover } = move;
    if (t < startup) ext = (t / startup) * 0.35;
    else if (t < startup + active) ext = 1;
    else ext = Math.max(0, 1 - (t - startup - active) / recover);
  }
  const fist = flash ? '#ffffff' : c.skin;
  const name = attacking ? f.attack.name : null;
  ctx.fillStyle = c.main;
  if (f.state === 'block' || f.state === 'blockstun') {
    // Both forearms up in front of the face: the block reads at a glance.
    roundRect(ctx, w * 0.1, bodyH * 0.08, 12, bodyH * 0.3, 6);
    ctx.fill();
    roundRect(ctx, w * 0.28, bodyH * 0.12, 12, bodyH * 0.26, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 220, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w * 0.3, bodyH * 0.25, 34, -1.2, 1.2);
    ctx.stroke();
    return;
  }
  // Back arm, tucked.
  roundRect(ctx, -w / 2 - 2, bodyH * 0.2, 12, bodyH * 0.3, 6);
  ctx.fill();
  // Cinder's sword rests in the back hand when he is not swinging it.
  if (f.id === 'cinder' && !attacking) drawSword(ctx, -w / 2 - 4, bodyH * 0.5, -0.5, c, 0.7);
  if (f.id === 'vesper' && !attacking) drawDagger(ctx, -w / 2 - 2, bodyH * 0.5, -0.4, c);

  if (attacking && (name === 'medium' || name === 'airkick')) {
    // Kick: the leg swings out — low and long for a kick, down-forward in the air.
    ctx.fillStyle = c.dark;
    ctx.save();
    ctx.translate(w * 0.1, bodyH * (name === 'airkick' ? 0.55 : 0.6));
    ctx.rotate(name === 'airkick' ? 0.5 * ext : -0.25 * ext);
    roundRect(ctx, 0, -7, 26 + 62 * ext, 14, 7);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (attacking && name === 'sweep') {
    // Sweep: the whole body drops and the leg scythes along the floor.
    ctx.fillStyle = c.dark;
    ctx.save();
    ctx.translate(w * 0.05, bodyH * 0.78);
    ctx.rotate(-0.12 * ext);
    roundRect(ctx, 0, -6, 30 + 70 * ext, 12, 6);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (attacking && name === 'heavy') {
    // Heavy: the arm winds up overhead, then chops down — Cinder's sword,
    // Bramble's boulder fist, the others a hammer fist.
    const wind = ext < 0.35 ? -1.6 * (1 - ext / 0.35) : 0.9 * ((ext - 0.35) / 0.65);
    if (f.id === 'cinder') {
      drawSword(ctx, w * 0.15, bodyH * 0.2, wind, c, 1);
    } else {
      ctx.save();
      ctx.translate(w * 0.15, bodyH * 0.2);
      ctx.rotate(wind);
      ctx.fillStyle = c.main;
      roundRect(ctx, 0, -6, 20 + 58 * Math.max(0, ext), 13, 6);
      ctx.fill();
      ctx.fillStyle = fist;
      ctx.beginPath();
      ctx.arc(20 + 58 * Math.max(0, ext) + 8, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }
  // Jab and special: the front arm snaps out.
  const reach = name === 'special' ? 66 : 52;
  const armLen = 20 + reach * ext;
  const armY = bodyH * 0.24;
  if (f.id === 'cinder' && attacking) {
    // Cinder's jab and special are sword thrusts.
    drawSword(ctx, w * 0.1, armY + 6, 0, c, 0.55 + 0.45 * ext, armLen);
    return;
  }
  ctx.fillStyle = c.main;
  roundRect(ctx, w * 0.1, armY, armLen, 13, 6);
  ctx.fill();
  // The fist: glowing on a special, and Vesper's daggers flash at the hand.
  ctx.fillStyle = name === 'special' ? '#ffd94d' : fist;
  ctx.beginPath();
  ctx.arc(w * 0.1 + armLen + 6, armY + 6, 10, 0, Math.PI * 2);
  ctx.fill();
  if (f.id === 'vesper' && attacking) drawDagger(ctx, w * 0.1 + armLen + 6, armY + 6, 0.3, c);
  if (name === 'special' && ext > 0.5) {
    ctx.strokeStyle = 'rgba(255, 217, 77, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * 0.1 + armLen + 6, armY + 6, 18, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSword(ctx, x, y, angle, c, scale, reach = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Blade: long, pale, with a glowing edge when it swings.
  ctx.fillStyle = '#e8e4da';
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(46 * scale + reach * 0.5, -4);
  ctx.lineTo(58 * scale + reach * 0.5, 0);
  ctx.lineTo(46 * scale + reach * 0.5, 4);
  ctx.lineTo(0, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff9a5c';
  ctx.fillRect(0, -4, 6, 8);
  // Guard and grip.
  ctx.fillStyle = '#f2b544';
  ctx.fillRect(-4, -9, 5, 18);
  ctx.fillStyle = '#2a1c14';
  ctx.fillRect(-14, -3, 11, 6);
  ctx.restore();
}

function drawDagger(ctx, x, y, angle, c) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = '#dfe8ff';
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(26, 0);
  ctx.lineTo(0, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a1c14';
  ctx.fillRect(-8, -2, 8, 4);
  ctx.restore();
}

function drawKO(ctx, f, c) {
  // Lying flat on the floor, X eyes, dizzy stars circling: the round is over.
  const w = f.def.width;
  ctx.fillStyle = c.main;
  roundRect(ctx, -w * 0.95, FLOOR_Y - 34, w * 1.9, 34, 12);
  ctx.fill();
  ctx.fillStyle = c.trim;
  ctx.fillRect(-w * 0.95, FLOOR_Y - 16, w * 1.9, 5);
  // Head at the front end, X eyes.
  const hx = w * 1.05;
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(hx, FLOOR_Y - 18, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hx - 6, FLOOR_Y - 24);
  ctx.lineTo(hx + 6, FLOOR_Y - 12);
  ctx.moveTo(hx + 6, FLOOR_Y - 24);
  ctx.lineTo(hx - 6, FLOOR_Y - 12);
  ctx.stroke();
  // Dizzy stars above the head.
  ctx.fillStyle = '#ffd94d';
  for (const [sx, sy] of [[hx - 14, FLOOR_Y - 52], [hx + 6, FLOOR_Y - 62], [hx + 24, FLOOR_Y - 48]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ---------------- projectiles, sparks, floaters ---------------- */

function drawProjectiles(ctx, game) {
  for (const p of game.projectiles) {
    ctx.save();
    const big = p.isSuper ? 1.7 : 1;
    if (p.kind === 'dart') {
      ctx.translate(p.x, p.y);
      ctx.scale(p.dir * big, big);
      if (p.isSuper) {
        ctx.strokeStyle = 'rgba(127,232,221,0.6)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#7fe8dd';
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-12, -7);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-12, 7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(127,232,221,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(-34, 0);
      ctx.stroke();
    } else if (p.kind === 'firewave') {
      // Ember Wave: a rolling ball of flame with a burning tail.
      ctx.translate(p.x, p.y);
      ctx.scale(p.dir, 1);
      ctx.fillStyle = 'rgba(255, 122, 42, 0.5)';
      ctx.beginPath();
      ctx.arc(-20, 0, 16 * big, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff7a2a';
      ctx.beginPath();
      ctx.arc(0, 0, 18 * big, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(4, -2, 9 * big, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'daggers') {
      // Shadow Daggers: small silver blades, three in a fan.
      ctx.translate(p.x, p.y);
      ctx.scale(p.dir, 1);
      ctx.fillStyle = p.isSuper ? '#c9a7ff' : '#dfe8ff';
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, -5);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(223,232,255,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(-26, 0);
      ctx.stroke();
    } else {
      // Shockwave: a jagged ridge of stone crawling along the floor.
      ctx.fillStyle = p.isSuper ? '#ffd94d' : '#c9a35a';
      ctx.beginPath();
      ctx.moveTo(p.x - 22 * big, FLOOR_Y);
      ctx.lineTo(p.x - 10 * big, FLOOR_Y - 34 * big);
      ctx.lineTo(p.x + 2 * big, FLOOR_Y - 18 * big);
      ctx.lineTo(p.x + 14 * big, FLOOR_Y - 40 * big);
      ctx.lineTo(p.x + 24 * big, FLOOR_Y);
      ctx.closePath();
      ctx.fill();
      if (p.isSuper) {
        ctx.fillStyle = 'rgba(255, 217, 77, 0.6)';
        ctx.beginPath();
        ctx.arc(p.x, FLOOR_Y - 44 * big, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    const life = p.life / p.maxLife;
    ctx.globalAlpha = life;
    ctx.fillStyle = p.color;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    if (p.shape === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.moveTo(0, 0);
        ctx.lineTo(2, -p.size);
        ctx.lineTo(0, -p.size * 0.4);
      }
      ctx.fill();
    } else {
      // Dots are soft circles: dust puffs and the bright core of a hit.
      ctx.beginPath();
      ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, game) {
  ctx.textAlign = 'center';
  for (const fl of game.floaters) {
    ctx.globalAlpha = Math.min(1, fl.life / 20);
    ctx.font = fl.big ? '900 34px system-ui, sans-serif' : 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = fl.color || '#ffd94d';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 4;
    ctx.strokeText(fl.text, fl.x, fl.y);
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;
}

/* ---------------- HUD ---------------- */

function drawHUD(ctx, game) {
  const [p1, p2] = game.fighters;
  healthBar(ctx, 40, 28, 520, p1, true);
  healthBar(ctx, 720, 28, 520, p2, false);
  // Timer in the middle.
  ctx.fillStyle = '#1d1420';
  ctx.beginPath();
  ctx.arc(640, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f2b544';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const secs = Math.ceil(game.timerFrames / 60);
  ctx.fillText(String(secs), 640, 54);
  ctx.textBaseline = 'alphabetic';
  // Round pips under each bar.
  pips(ctx, 40, 66, p1.wins, game);
  pips(ctx, 1240, 66, p2.wins, game, true);
  // Special meters: gold when the special is ready.
  specialMeter(ctx, 40, 82, p1);
  specialMeter(ctx, 1240, 82, p2, true);
  // Super meters: cyan when full — the super is the round-winner.
  superMeter(ctx, 40, 108, p1, game.frame);
  superMeter(ctx, 1240, 108, p2, game.frame, true);
  // Fighter names above the bars.
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText(p1.def.name, 40, 20);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, 1240, 20);
  ctx.textAlign = 'left';
  // Combo counters: big, at each side of the screen, while the combo lives.
  if (p1.combo >= 2) comboCounter(ctx, 90, 260, p1);
  if (p2.combo >= 2) comboCounter(ctx, 1190, 260, p2, true);
}

function comboCounter(ctx, x, y, f, right) {
  ctx.save();
  ctx.textAlign = right ? 'right' : 'left';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.strokeText(`${f.combo}`, x, y);
  ctx.fillStyle = '#7fe8dd';
  ctx.fillText(`${f.combo}`, x, y);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('HITS', x + (right ? -64 : 64), y);
  ctx.restore();
}

function healthBar(ctx, x, y, w, f, left) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, 26);
  const frac = Math.max(0, f.hp / 100);
  const disp = Math.max(0, f.displayedHp / 100);
  // The white trailing bar: damage already taken, still fading out.
  const bw = w * frac;
  const dw = w * disp;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  if (left) ctx.fillRect(x + bw, y, dw - bw, 20);
  else ctx.fillRect(x + w - dw, y, dw - bw, 20);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  const col = frac > 0.5 ? '#7ed957' : frac > 0.25 ? '#f2b544' : '#e5484d';
  grad.addColorStop(0, col);
  grad.addColorStop(1, '#ffffff55');
  ctx.fillStyle = grad;
  if (left) ctx.fillRect(x, y, bw, 20);
  else ctx.fillRect(x + w - bw, y, bw, 20);
  // Damage flash: the lost chunk shows briefly in white-red.
  if (f.hpFlash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${f.hpFlash / 20})`;
    if (left) ctx.fillRect(x + bw, y, w - bw, 20);
    else ctx.fillRect(x, y, w - bw, 20);
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = left ? 'left' : 'right';
  ctx.fillText(`${Math.ceil(f.hp)}`, left ? x + 6 : x + w - 6, y + 15);
  ctx.textAlign = 'left';
}

function pips(ctx, x, y, wins, game, right) {
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(x + (right ? -i * 26 : i * 26), y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? '#f2b544' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#f2b544';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function specialMeter(ctx, x, y, f, right) {
  const w = 160;
  const ready = f.specialCd <= 0;
  const frac = ready ? 1 : 1 - f.specialCd / f.def.special.cooldown;
  const bx = right ? x - w : x;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(bx, y, w, 10);
  ctx.fillStyle = ready ? '#ffd94d' : '#8a7a5c';
  ctx.fillRect(bx, y, w * frac, 10);
  ctx.fillStyle = '#fff';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = right ? 'right' : 'left';
  ctx.fillText(ready ? `${f.def.special.name} READY` : f.def.special.name, right ? x : x, y + 24);
  ctx.textAlign = 'left';
}

function superMeter(ctx, x, y, f, frame, right) {
  const w = 160;
  const full = f.meter >= 100;
  const bx = right ? x - w : x;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(bx, y, w, 10);
  const grad = ctx.createLinearGradient(bx, 0, bx + w, 0);
  grad.addColorStop(0, '#2a7fff');
  grad.addColorStop(1, '#7fe8dd');
  ctx.fillStyle = grad;
  ctx.fillRect(bx, y, w * Math.min(1, f.meter / 100), 10);
  if (full) {
    // A full meter pulses: the super is waiting to be fired.
    const pulse = 0.6 + 0.4 * Math.sin(frame * 0.2);
    ctx.strokeStyle = `rgba(255, 217, 77, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx - 2, y - 2, w + 4, 14);
  }
  ctx.fillStyle = full ? '#ffd94d' : '#fff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = right ? 'right' : 'left';
  ctx.fillText(full ? `SUPER READY: ${f.def.super.name}!` : `SUPER ${f.def.super.name}`, right ? x : x, y + 24);
  ctx.textAlign = 'left';
}

/* ---------------- banners, title & select ---------------- */

function drawBanner(ctx, game) {
  const b = game.banner;
  const t = b.t;
  const scale = t < 8 ? 0.6 + (t / 8) * 0.4 : 1;
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(b.text, 0, 0);
  ctx.fillStyle = b.color || '#ffd94d';
  ctx.fillText(b.text, 0, 0);
  if (b.sub) {
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(b.sub, 0, 52);
    ctx.fillStyle = '#fff';
    ctx.fillText(b.sub, 0, 52);
  }
  ctx.restore();
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(20, 10, 30, 0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.strokeText('EMBER CLASH', 640, 190);
  const grad = ctx.createLinearGradient(0, 110, 0, 200);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(1, '#ff7a2a');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 190);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('Four fighters. One cliff. Best of 3 rounds, 60 seconds each.', 640, 240);
  // The four fighters, named in a row under the title.
  ctx.font = 'bold 22px system-ui, sans-serif';
  const names = ['KESTREL — Swift Falcon', 'BRAMBLE — Moss Golem', 'CINDER — Ember Knight', 'VESPER — Night Duelist'];
  names.forEach((n, i) => {
    const c = FIGHTER_DEFS[FIGHTER_ORDER[i]].colors;
    ctx.fillStyle = c.light;
    ctx.fillText(n, 640, 300 + i * 30);
  });
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  const blink = Math.floor(game.frame / 30) % 2 === 0;
  if (blink) ctx.fillText('Press ENTER to choose your fighter', 640, 450);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cfc4d8';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick · H heavy · T special/super · double-tap A/D to dash', 640, 500);
  ctx.fillText('P2: arrows · , jab · . kick · / heavy · Right Shift special/super · double-tap ←/→ to dash', 640, 528);
  ctx.fillText('Block to chip away nothing but pride — blocking takes 1 chip damage. Sweeps beat blocks. Landing hits fills the super meter.', 640, 556);
  ctx.fillText('M mutes sound · an original game: art, fighters, stage and sounds made for this bounty', 640, 584);
}

/** The character-select screen: four portrait cards, two cursors, two locks. */
function drawSelect(ctx, game) {
  const sel = game.sel;
  ctx.fillStyle = 'rgba(20, 10, 30, 0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 56px system-ui, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.strokeText('CHOOSE YOUR FIGHTER', 640, 84);
  const grad = ctx.createLinearGradient(0, 40, 0, 90);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(1, '#ff7a2a');
  ctx.fillStyle = grad;
  ctx.fillText('CHOOSE YOUR FIGHTER', 640, 84);

  const cardW = 270, cardH = 420, gap = 24;
  const totalW = cardW * 4 + gap * 3;
  const x0 = (W - totalW) / 2;
  FIGHTER_ORDER.forEach((id, i) => {
    const def = FIGHTER_DEFS[id];
    const x = x0 + i * (cardW + gap);
    const y = 120;
    const p1Here = sel.p1 === i;
    const p2Here = sel.p2 === i;
    // Card.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x, y, cardW, cardH, 14);
    ctx.fill();
    ctx.strokeStyle = def.colors.main;
    ctx.lineWidth = p1Here || p2Here ? 4 : 2;
    ctx.stroke();
    // Portrait bust.
    drawPortrait(ctx, def, x + cardW / 2, y + 130, 1);
    // Name, title, blurb.
    ctx.fillStyle = '#fff';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText(def.name, x + cardW / 2, y + 250);
    ctx.font = 'italic 17px system-ui, sans-serif';
    ctx.fillStyle = def.colors.light;
    ctx.fillText(def.title, x + cardW / 2, y + 278);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = '#cfc4d8';
    wrapText(ctx, def.blurb, x + cardW / 2, y + 306, cardW - 28, 18);
    // Stat bars: SPD / PWR / RNG.
    let sy = y + 340;
    for (const [label, val] of [['SPD', def.stats.spd], ['PWR', def.stats.pwr], ['RNG', def.stats.rng]]) {
      ctx.textAlign = 'left';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(label, x + 24, sy + 10);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(x + 62, sy, 150, 9);
      ctx.fillStyle = def.colors.main;
      ctx.fillRect(x + 62, sy, 150 * (val / 5), 9);
      sy += 18;
    }
    ctx.textAlign = 'center';
    // Player cursors: P1 teal, P2 orange. Both on one card: stack the tags.
    const bothHere = p1Here && p2Here;
    if (p1Here) {
      ctx.fillStyle = '#1fa8a0';
      ctx.font = '900 22px system-ui, sans-serif';
      ctx.fillText(sel.p1Locked ? 'P1 ✓' : '◀ P1 ▶', x + cardW / 2, y + cardH - 14 - (bothHere ? 26 : 0));
    }
    if (p2Here) {
      ctx.fillStyle = '#ff7a2a';
      ctx.font = '900 22px system-ui, sans-serif';
      ctx.fillText(sel.p2Locked ? 'P2 ✓' : '◀ P2 ▶', x + cardW / 2, y + cardH - 14);
    }
  });

  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  const bothLocked = sel.p1Locked && sel.p2Locked;
  if (bothLocked) {
    const blink = Math.floor(game.frame / 20) % 2 === 0;
    if (blink) ctx.fillText('FIGHT!', 640, 580);
  } else {
    ctx.fillText('P1: A / D to pick, F to lock in      ·      P2: ← / → to pick, , to lock in', 640, 580);
  }
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cfc4d8';
  ctx.fillText('Same fighter twice is fine — mirror matches settle old scores.', 640, 612);
}

/** A head-and-shoulders bust of a fighter, for the select cards. */
function drawPortrait(ctx, def, cx, cy, scale) {
  const c = def.colors;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Shoulders.
  ctx.fillStyle = c.main;
  ctx.beginPath();
  ctx.moveTo(-62, 66);
  ctx.quadraticCurveTo(-62, 6, -30, 2);
  ctx.lineTo(30, 2);
  ctx.quadraticCurveTo(62, 6, 62, 66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.dark;
  ctx.beginPath();
  ctx.moveTo(-30, 2);
  ctx.lineTo(30, 2);
  ctx.lineTo(22, 66);
  ctx.lineTo(-22, 66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.trim;
  ctx.fillRect(-30, 30, 60, 5);
  // Head.
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(0, -34, 30, 0, Math.PI * 2);
  ctx.fill();
  // Headgear per fighter.
  if (def.id === 'kestrel') {
    ctx.fillStyle = c.trim;
    ctx.beginPath();
    ctx.moveTo(-8, -56);
    ctx.lineTo(20, -84);
    ctx.lineTo(12, -52);
    ctx.closePath();
    ctx.fill();
  } else if (def.id === 'bramble') {
    ctx.fillStyle = '#8a7a5c';
    ctx.beginPath();
    ctx.arc(0, -38, 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.light;
    ctx.beginPath();
    ctx.arc(-26, -14, 12, 0, Math.PI * 2);
    ctx.arc(26, -14, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (def.id === 'cinder') {
    ctx.fillStyle = c.dark;
    ctx.beginPath();
    ctx.arc(0, -36, 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.trim;
    ctx.beginPath();
    ctx.moveTo(-12, -58);
    ctx.lineTo(-30, -82);
    ctx.lineTo(-6, -62);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, -60);
    ctx.lineTo(30, -82);
    ctx.lineTo(6, -62);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = c.dark;
    ctx.beginPath();
    ctx.moveTo(-34, -6);
    ctx.quadraticCurveTo(-36, -66, 0, -68);
    ctx.quadraticCurveTo(36, -66, 34, -6);
    ctx.quadraticCurveTo(0, -22, -34, -6);
    ctx.fill();
  }
  // Eyes.
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(6, -40, 9, 4);
  ctx.fillRect(-16, -40, 9, 4);
  if (def.id === 'vesper') {
    ctx.fillStyle = '#9fe8ff';
    ctx.fillRect(6, -40, 9, 4);
    ctx.fillRect(-16, -40, 9, 4);
  }
  // Weapon hint at the shoulder.
  if (def.id === 'cinder') drawSword(ctx, 44, 44, -0.7, c, 0.55);
  if (def.id === 'vesper') drawDagger(ctx, 44, 44, -0.5, c);
  ctx.restore();
}

function wrapText(ctx, text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  const lines = [''];
  for (const word of words) {
    const test = (lines[lines.length - 1] + ' ' + word).trim();
    if (ctx.measureText(test).width > maxW && lines[lines.length - 1]) lines.push(word);
    else lines[lines.length - 1] = test;
  }
  lines.forEach((line, i) => ctx.fillText(line, cx, y + i * lineH));
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
