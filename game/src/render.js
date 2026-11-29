// render.js — everything the player sees: the HUD (health bars, timer, round
// pips, special meters), the two fighters drawn as original vector characters,
// hit sparks and dust, and the title / round / KO banners. All art is drawn
// in code; no image asset is loaded.

import { drawStage } from './stage.js';
import { FLOOR_Y } from './fighters.js';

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
  drawHUD(ctx, game);
  if (game.phase === 'title') drawTitle(ctx, game);
  if (game.banner) drawBanner(ctx, game);
}

/* ---------------- the fighters ---------------- */

// Kestrel: tall and slim, teal with a gold crest and a wing-cape.
// Bramble: wide and low, moss green with stone-grey fists and shoulders.
function drawFighter(ctx, f, frame) {
  const c = f.def.colors;
  const dir = f.dir;
  const h = f.def.height;
  const w = f.def.width;
  const x = f.x;
  const y = f.y;
  const crouch = f.state === 'crouch' || f.state === 'block';
  const bodyH = crouch ? h * 0.72 : h;
  const bob = f.state === 'idle' ? Math.sin(frame * 0.08 + (f.id === 'bramble' ? 2 : 0)) * 2 : 0;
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
  const lean = f.state === 'hit' ? -0.22 : f.state === 'attack' ? 0.12 : 0;
  ctx.translate(0, top);
  ctx.rotate(lean);

  // Legs.
  ctx.fillStyle = c.dark;
  leg(ctx, -w * 0.18, bodyH * 0.55, legSwing, bodyH);
  leg(ctx, w * 0.18, bodyH * 0.55, -legSwing, bodyH);
  // Torso.
  ctx.fillStyle = flash ? '#ffffff' : c.main;
  roundRect(ctx, -w / 2, bodyH * 0.18, w, bodyH * 0.5, 10);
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
  // The silhouette-makers: Kestrel's crest + wing-cape, Bramble's moss shoulders.
  if (f.id === 'kestrel') {
    ctx.fillStyle = c.trim;
    ctx.beginPath();
    ctx.moveTo(-6, hy - 10);
    ctx.lineTo(16, hy - 30);
    ctx.lineTo(10, hy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.dark;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 2, bodyH * 0.2);
    ctx.quadraticCurveTo(-w * 0.95, bodyH * 0.5, -w * 0.7, bodyH * 0.85);
    ctx.quadraticCurveTo(-w * 0.4, bodyH * 0.6, -w / 2 + 2, bodyH * 0.45);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = c.light;
    ctx.beginPath();
    ctx.arc(-w * 0.32, bodyH * 0.22, 13, 0, Math.PI * 2);
    ctx.arc(w * 0.3, bodyH * 0.2, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a7a5c';
    ctx.beginPath();
    ctx.arc(2, hy - 4, w * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eyes: a determined slit, always looking at the foe.
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(6, hy - 4, 7, 3);

  // Arms: the attack tells the pose — a jab snaps the front fist out, a kick
  // swings the leg, a heavy winds the whole body up, a block raises both arms.
  drawArms(ctx, f, c, bodyH, w, flash);
  ctx.restore();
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
  // Front arm / leg.
  if (attacking && f.attack.name === 'medium') {
    // Kick: the leg swings out low and long.
    ctx.fillStyle = c.dark;
    ctx.save();
    ctx.translate(w * 0.1, bodyH * 0.6);
    ctx.rotate(-0.25 * ext);
    roundRect(ctx, 0, -7, 26 + 62 * ext, 14, 7);
    ctx.fill();
    ctx.restore();
  } else {
    const reach = f.attack && f.attack.name === 'heavy' ? 78 : f.attack && f.attack.name === 'special' ? 66 : 52;
    const armLen = 20 + reach * ext;
    const armY = bodyH * (f.attack && f.attack.name === 'heavy' ? 0.28 : 0.24);
    ctx.fillStyle = c.main;
    roundRect(ctx, w * 0.1, armY, armLen, 13, 6);
    ctx.fill();
    // The fist: bigger on a heavy, glowing on a special.
    ctx.fillStyle = f.attack && f.attack.name === 'special' ? '#ffd94d' : fist;
    ctx.beginPath();
    ctx.arc(w * 0.1 + armLen + 6, armY + 6, f.attack && f.attack.name === 'heavy' ? 13 : 10, 0, Math.PI * 2);
    ctx.fill();
    if (f.attack && f.attack.name === 'special' && ext > 0.5) {
      ctx.strokeStyle = 'rgba(255, 217, 77, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w * 0.1 + armLen + 6, armY + 6, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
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
    if (p.kind === 'dart') {
      ctx.translate(p.x, p.y);
      ctx.scale(p.dir, 1);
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
    } else {
      // Shockwave: a jagged ridge of stone crawling along the floor.
      ctx.fillStyle = '#c9a35a';
      ctx.beginPath();
      ctx.moveTo(p.x - 22, FLOOR_Y);
      ctx.lineTo(p.x - 10, FLOOR_Y - 34);
      ctx.lineTo(p.x + 2, FLOOR_Y - 18);
      ctx.lineTo(p.x + 14, FLOOR_Y - 40);
      ctx.lineTo(p.x + 24, FLOOR_Y);
      ctx.closePath();
      ctx.fill();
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
  ctx.font = 'bold 26px system-ui, sans-serif';
  for (const fl of game.floaters) {
    ctx.globalAlpha = Math.min(1, fl.life / 20);
    ctx.fillStyle = '#ffd94d';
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
  // Fighter names above the bars.
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText(p1.def.name, 40, 20);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, 1240, 20);
  ctx.textAlign = 'left';
}

function healthBar(ctx, x, y, w, f, left) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, 26);
  const frac = Math.max(0, f.hp / 100);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  const col = frac > 0.5 ? '#7ed957' : frac > 0.25 ? '#f2b544' : '#e5484d';
  grad.addColorStop(0, col);
  grad.addColorStop(1, '#ffffff55');
  const bw = w * frac;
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

/* ---------------- banners & title ---------------- */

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
  ctx.fillText('KESTREL  vs  BRAMBLE  —  a two-player fight on the Sunset Cliff', 640, 240);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  const blink = Math.floor(game.frame / 30) % 2 === 0;
  if (blink) ctx.fillText('Press ENTER to fight — best of 3 rounds, 60 seconds each', 640, 300);
  // Controls, plainly on the screen: nobody should have to guess.
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('P1  KESTREL —  A / D move · W jump · S block · F jab · G kick · H heavy · T Gale Dart', 640, 430);
  ctx.fillText('P2  BRAMBLE —  ← / → move · ↑ jump · ↓ block · , jab · . kick · / heavy · Right Shift Quake Slam', 640, 460);
  ctx.fillStyle = '#cfc4d8';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Block to chip away nothing but pride — blocking takes 1 chip damage. Specials recharge in 5 seconds.', 640, 500);
  ctx.fillText('M mutes sound · an original game: art, fighters, stage and sounds made for this bounty', 640, 528);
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
