// main.js — Ember Clash v2: the game loop and the match state machine.
// Title -> character select -> round intro -> fight -> round end -> match end.
// Four fighters to pick from, a super meter, combos, dashes, and a KO
// slow-mo. The loop runs at a fixed 60 ticks a second; hitstop freezes the
// fighters (never the render) for the frames a hit lands.

import { makeFighter, FIGHTER_DEFS, FIGHTER_ORDER, ROUND_SECONDS, ROUNDS_TO_WIN } from './fighters.js';
import { createInput } from './input.js';
import { updateFighter, updateProjectiles, maybeFireSpecial, resolvePush, tickTimer } from './combat.js';
import { createAudio } from './audio.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const input = createInput();
const audio = createAudio();
input.onFirstKey(() => audio.unlock());

const game = {
  phase: 'title', // title | select | intro | fight | roundEnd | matchEnd
  sel: { p1: 0, p2: 1, p1Locked: false, p2Locked: false },
  round: 1,
  timerFrames: ROUND_SECONDS * 60,
  frame: 0,
  hitstop: 0,
  freeze: 0, // KO slow-mo: the whole fight holds still for a beat
  superFlash: 0, // gold wash frames after a super fires or lands
  shake: 0,
  banner: null,
  bannerT: 0,
  phaseT: 0,
  fighters: [makeFighter('kestrel', 420, 1), makeFighter('bramble', 860, -1)],
  projectiles: [],
  particles: [],
  floaters: [],
  winner: null,
  sfx(name) { audio.play(name); },
  spawnHitSpark(x, y, size) {
    // Big hits get more, larger sparks: the impact must read at a glance.
    const n = size === 'big' ? 26 : 12;
    const scale = size === 'big' ? 1.9 : 1;
    spawnSparks(x, y, n, ['#ff3d00', '#ffd94d', '#ffffff'], scale);
    // A bright core at the point of impact.
    game.particles.push({ x, y, vx: 0, vy: 0, size: size === 'big' ? 26 : 16, rot: 0, color: '#ffffff', shape: 'dot', life: 10, maxLife: 10 });
  },
  spawnBlockSpark(x, y) { spawnSparks(x, y, 8, ['#bfe0ff', '#ffffff']); },
  spawnDust(x, y) {
    for (let i = 0; i < 6; i++) {
      game.particles.push({ x: x + (Math.random() - 0.5) * 40, y: y - 4, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.5, size: 5 + Math.random() * 5, rot: 0, color: '#c9b8a8', shape: 'dot', life: 22, maxLife: 22 });
    }
  },
  spawnDamageNumber(x, y, dmg) {
    game.floaters.push({ x, y, text: `-${dmg}`, life: 40 });
  },
  spawnFloater(x, y, text, color, big) {
    game.floaters.push({ x, y, text, life: 55, color: color || '#ffd94d', big: !!big });
  },
};

function spawnSparks(x, y, n, colors, scale = 1) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (2 + Math.random() * 5) * scale;
    game.particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
      size: (6 + Math.random() * 10) * scale, rot: Math.random() * Math.PI,
      color: colors[i % colors.length], shape: 'star',
      life: 16 + Math.random() * 8, maxLife: 24,
    });
  }
}

/* ---------------- match flow ---------------- */

function startMatch() {
  game.fighters = [
    makeFighter(FIGHTER_ORDER[game.sel.p1], 420, 1),
    makeFighter(FIGHTER_ORDER[game.sel.p2], 860, -1),
  ];
  game.fighters[0].wins = 0;
  game.fighters[1].wins = 0;
  game.round = 1;
  game.winner = null;
  startRound();
}

function startRound() {
  const [p1, p2] = game.fighters;
  const p1Id = p1.id;
  const p2Id = p2.id;
  Object.assign(p1, makeFighter(p1Id, 420, 1), { wins: p1.wins });
  Object.assign(p2, makeFighter(p2Id, 860, -1), { wins: p2.wins });
  game.projectiles = [];
  game.particles = [];
  game.floaters = [];
  game.timerFrames = ROUND_SECONDS * 60;
  game.phase = 'intro';
  game.phaseT = 0;
  setBanner(`ROUND ${game.round}`, `${p1.def.name} vs ${p2.def.name}`, '#ffffff');
}

function endRound(winner, reason) {
  const loser = game.fighters.find((f) => f !== winner);
  game.phase = 'roundEnd';
  game.phaseT = 0;
  if (winner) {
    winner.wins++;
    winner.state = 'win';
    winner.stateT = 0;
    loser.state = 'ko';
    loser.ko = true;
    loser.stateT = 0;
    setBanner(reason === 'timeout' ? 'TIME!' : 'K.O.!', `${winner.def.name} TAKES ROUND ${game.round}`, '#ffd94d');
    audio.play(reason === 'timeout' ? 'bell' : 'ko');
  } else {
    setBanner('DRAW', `ROUND ${game.round} REPLAYED`, '#ffffff');
    audio.play('bell');
  }
  game.shake = 10;
  game.freeze = 24; // the KO lands, the world holds its breath for a beat
}

function endMatch(winner) {
  game.phase = 'matchEnd';
  game.phaseT = 0;
  game.winner = winner;
  setBanner(`${winner.def.name} WINS!`, 'Press ENTER for a rematch', '#ffd94d');
  audio.play('win');
}

function setBanner(text, sub, color) {
  game.banner = { text, sub, color, t: 0 };
}

/* ---------------- character select ---------------- */

function updateSelect(keys) {
  const sel = game.sel;
  // P1: A/D moves the cursor, F locks in. P2: arrows move, comma locks in.
  if (!sel.p1Locked) {
    if (keys.p1.leftP) { sel.p1 = (sel.p1 + FIGHTER_ORDER.length - 1) % FIGHTER_ORDER.length; audio.play('jump'); }
    if (keys.p1.rightP) { sel.p1 = (sel.p1 + 1) % FIGHTER_ORDER.length; audio.play('jump'); }
    if (keys.p1.jab) { sel.p1Locked = true; audio.play('bell'); }
  }
  if (!sel.p2Locked) {
    if (keys.p2.leftP) { sel.p2 = (sel.p2 + FIGHTER_ORDER.length - 1) % FIGHTER_ORDER.length; audio.play('jump'); }
    if (keys.p2.rightP) { sel.p2 = (sel.p2 + 1) % FIGHTER_ORDER.length; audio.play('jump'); }
    if (keys.p2.jab) { sel.p2Locked = true; audio.play('bell'); }
  }
  // Mirror matches are allowed: the same fighter twice settles old scores.
  if (sel.p1Locked && sel.p2Locked) {
    sel.lockT = (sel.lockT || 0) + 1;
    if (sel.lockT > 45) startMatch();
  } else {
    sel.lockT = 0;
  }
}

/* ---------------- update ---------------- */

function update() {
  game.frame++;
  game.phaseT++;
  if (game.banner) {
    game.banner.t++;
    if (game.banner.t > 150 && game.phase !== 'roundEnd' && game.phase !== 'matchEnd') game.banner = null;
  }
  if (game.shake > 0) game.shake *= 0.88;
  if (game.shake < 0.5) game.shake = 0;
  if (game.superFlash > 0) game.superFlash--;

  // Particles and damage numbers always animate, even in hitstop.
  for (const p of game.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.15; p.life--; p.rot += 0.1; }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const fl of game.floaters) { fl.y -= 1; fl.life--; }
  game.floaters = game.floaters.filter((fl) => fl.life > 0);
  for (const f of game.fighters) if (f.hpFlash > 0) f.hpFlash--;

  // KO slow-mo: everything holds still except the particles.
  if (game.freeze > 0) { game.freeze--; return; }

  const enter = input.enterPressed();
  const mute = input.mutePressed();
  const keys = input.poll();
  if (mute) audio.toggleMute();

  if (game.phase === 'title') {
    if (enter) {
      game.sel = { p1: 0, p2: 1, p1Locked: false, p2Locked: false };
      game.phase = 'select';
      game.phaseT = 0;
      audio.play('bell');
    }
    return;
  }
  if (game.phase === 'select') {
    updateSelect(keys);
    return;
  }
  if (game.phase === 'matchEnd') {
    if (enter && game.phaseT > 30) { game.phase = 'select'; game.phaseT = 0; game.sel = { p1: 0, p2: 1, p1Locked: false, p2Locked: false }; }
    return;
  }
  if (game.phase === 'intro') {
    if (game.phaseT === 70) { setBanner('FIGHT!', null, '#ff5a3c'); audio.play('bell'); }
    if (game.phaseT > 100) { game.phase = 'fight'; game.phaseT = 0; game.banner = null; }
    return;
  }
  if (game.phase === 'roundEnd') {
    if (game.phaseT > 170) {
      const winner = game.fighters.find((f) => f.wins >= ROUNDS_TO_WIN);
      if (winner) endMatch(winner);
      else { game.round++; startRound(); }
    }
    return;
  }

  // Fight phase.
  if (game.hitstop > 0) { game.hitstop--; return; }
  const [p1, p2] = game.fighters;
  updateFighter(p1, p2, keys.p1, game);
  updateFighter(p2, p1, keys.p2, game);
  maybeFireSpecial(p1, game);
  maybeFireSpecial(p2, game);
  updateProjectiles(game);
  resolvePush(p1, p2);

  // A fighter at 0 HP ends the round the moment the hit lands.
  const dead = game.fighters.find((f) => f.hp <= 0);
  if (dead) {
    const winner = game.fighters.find((f) => f !== dead);
    endRound(winner, 'ko');
    return;
  }
  if (tickTimer(game) === 'timeout') {
    if (p1.hp === p2.hp) endRound(null, 'draw');
    else endRound(p1.hp > p2.hp ? p1 : p2, 'timeout');
  }
}

/* ---------------- loop & boot ---------------- */

let last = performance.now();
let acc = 0;
function loop(now) {
  acc += Math.min(100, now - last);
  last = now;
  while (acc >= 1000 / 60) { update(); acc -= 1000 / 60; }
  render(ctx, game);
  requestAnimationFrame(loop);
}

// Screenshot staging: ?shot=select|fight|ko|clash renders a real game state.
// Test hook: window.__game exposes the live state for play-testing.
window.__game = game;
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  applyShot(game, shot);
  // Freeze the staged frame: screenshot states do not advance.
  game.frozen = true;
  const frozenUpdate = update;
  // Replace update with a no-op for staged shots (render still runs).
  update = () => { game.frame++; };
}
// hpFlash decay needs the fighter objects to carry the field from the start.
for (const f of game.fighters) f.hpFlash = 0;
requestAnimationFrame(loop);
