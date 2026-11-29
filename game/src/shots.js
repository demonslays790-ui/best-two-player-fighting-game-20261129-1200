// shots.js — deterministic staging for screenshots: ?shot=select|fight|ko|clash
// puts the real game into a real state (the same code path as play) so a
// screenshot shows the game as it actually plays. Nothing here edits pixels;
// every shot is a render of the running game.

import { makeFighter } from './fighters.js';

export function applyShot(game, shot) {
  if (shot === 'title') {
    game.phase = 'title';
    return;
  }
  if (shot === 'select') {
    // The character-select screen: P1 hovering Cinder, P2 locked on Vesper.
    game.phase = 'select';
    game.sel = { p1: 2, p2: 3, p1Locked: false, p2Locked: true, lockT: 0 };
    game.fighters = [makeFighter('kestrel', 420, 1), makeFighter('bramble', 860, -1)];
    return;
  }
  if (shot === 'fight') {
    // Mid-fight, the new blood: Cinder's sword heavy landing on Vesper with
    // a 4-hit combo running, Vesper's super meter full, Cinder's nearly so.
    game.phase = 'fight';
    game.round = 1;
    game.timerFrames = 42 * 60;
    game.fighters = [makeFighter('cinder', 520, 1), makeFighter('vesper', 640, -1)];
    const [p1, p2] = game.fighters;
    p1.hp = 78; p1.displayedHp = 86; p1.state = 'attack'; p1.stateT = 17;
    p1.attack = { name: 'heavy', move: { startup: 16, active: 5, recover: 22, range: 148, dmg: 14, kb: 9, stun: 24, hitstop: 7, height: 'mid', label: 'Heavy' }, hasHit: true, fired: false };
    p1.meter = 82; p1.combo = 4; p1.comboT = 40;
    p2.hp = 64; p2.displayedHp = 64; p2.state = 'hit'; p2.stateT = 2; p2.flash = 0; p2.stunT = 24;
    p2.meter = 100;
    p2.wins = 0; p1.wins = 1;
    // The hit reads: a big spark at the point of impact and the damage number.
    game.spawnHitSpark(612, 470, 'big');
    game.spawnDamageNumber(612, 420, 14);
    game.spawnFloater(640, 340, 'COUNTER!', '#ff5a3c');
    return;
  }
  if (shot === 'clash') {
    // The other fight moment: two supers in the air at once — Cinder's
    // Inferno Slash against Vesper's Nightfall Rain — while Kestrel's Gale
    // Dart and Bramble's shockwave are not the story here; the supers are.
    game.phase = 'fight';
    game.round = 2;
    game.timerFrames = 31 * 60;
    game.fighters = [makeFighter('cinder', 480, 1), makeFighter('vesper', 800, -1)];
    const [p1, p2] = game.fighters;
    p1.hp = 45; p1.displayedHp = 45; p1.state = 'attack'; p1.stateT = 15;
    p1.attack = { name: 'special', move: { startup: 12, active: 6, recover: 26, range: 150, dmg: 11, kb: 8, stun: 20, hitstop: 6, height: 'mid', label: 'Special' }, hasHit: false, fired: true, isSuper: true };
    p1.meter = 0; p1.specialCd = 0;
    p2.hp = 58; p2.displayedHp = 58; p2.state = 'attack'; p2.stateT = 15;
    p2.attack = { name: 'special', move: { startup: 12, active: 6, recover: 26, range: 150, dmg: 11, kb: 8, stun: 20, hitstop: 6, height: 'mid', label: 'Special' }, hasHit: false, fired: true, isSuper: true };
    p2.meter = 0; p2.specialCd = 0;
    p1.wins = 1; p2.wins = 1;
    game.superFlash = 4;
    game.projectiles.push({ owner: p1, kind: 'firewave', x: 600, y: 510, dir: 1, speed: 14, dmg: 23, dead: false, life: 200, isSuper: true });
    game.projectiles.push({ owner: p2, kind: 'daggers', x: 680, y: 490, dir: -1, speed: 18, dmg: 21, dead: false, life: 200, isSuper: true });
    game.projectiles.push({ owner: p2, kind: 'daggers', x: 700, y: 464, dir: -1, speed: 18, dmg: 7, dead: false, life: 200, isSuper: false });
    game.projectiles.push({ owner: p2, kind: 'daggers', x: 700, y: 516, dir: -1, speed: 18, dmg: 7, dead: false, life: 200, isSuper: false });
    game.spawnDust(500, 600);
    return;
  }
  if (shot === 'ko') {
    // The round that ends with a winner: Vesper down, Cinder standing, the
    // K.O. banner up and the round pip earned — Cinder takes the match.
    game.phase = 'roundEnd';
    game.round = 3;
    game.timerFrames = 12 * 60;
    game.fighters = [makeFighter('cinder', 560, 1), makeFighter('vesper', 780, -1)];
    const [p1, p2] = game.fighters;
    p1.hp = 34; p1.displayedHp = 34; p1.state = 'win'; p1.stateT = 40; p1.wins = 2;
    p2.hp = 0; p2.displayedHp = 0; p2.state = 'ko'; p2.stateT = 40; p2.ko = true; p2.wins = 1;
    p1.meter = 64; p2.meter = 30;
    game.banner = { text: 'K.O.!', sub: 'CINDER TAKES THE MATCH', color: '#ffd94d', t: 30 };
    // The finishing spark lands low, against the dark floor, where it reads.
    game.spawnHitSpark(730, 545, 'big');
    return;
  }
}
