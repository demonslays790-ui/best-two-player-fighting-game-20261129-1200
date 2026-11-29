// shots.js — deterministic staging for screenshots: ?shot=title|fight|ko|clash
// puts the real game into a real state (the same code path as play) so a
// screenshot shows the game as it actually plays. Nothing here edits pixels;
// every shot is a render of the running game.

import { makeFighter } from './fighters.js';

export function applyShot(game, shot) {
  const [p1, p2] = game.fighters;
  if (shot === 'title') {
    game.phase = 'title';
    return;
  }
  if (shot === 'fight') {
    // Mid-fight: both hurt, Kestrel's jab landing on Bramble with a spark.
    game.phase = 'fight';
    game.round = 1;
    game.timerFrames = 42 * 60;
    p1.x = 520; p1.y = 600; p1.dir = 1; p1.hp = 78; p1.state = 'attack'; p1.stateT = 5;
    p1.attack = { name: 'jab', move: { startup: 4, active: 3, recover: 9, range: 82, dmg: 5, kb: 3, stun: 12, hitstop: 3, height: 'mid', label: 'Jab' }, hasHit: true, fired: false };
    p2.x = 640; p2.y = 600; p2.dir = -1; p2.hp = 64; p2.state = 'hit'; p2.stateT = 2; p2.flash = 0; p2.stunT = 12;
    p2.wins = 0; p1.wins = 1;
    // The hit reads: a big spark at the point of impact and the damage number.
    game.spawnHitSpark(612, 470, 'big');
    game.spawnDamageNumber(612, 420, 5);
    return;
  }
  if (shot === 'clash') {
    // The other fight moment: Bramble's Quake Slam shockwave crawling at
    // Kestrel while Kestrel jumps clear of it, both specials on cooldown.
    game.phase = 'fight';
    game.round = 2;
    game.timerFrames = 31 * 60;
    p1.x = 700; p1.y = 470; p1.dir = -1; p1.hp = 45; p1.state = 'jump'; p1.stateT = 6; p1.vy = -6; p1.onGround = false;
    p2.x = 480; p2.y = 600; p2.dir = 1; p2.hp = 58; p2.state = 'attack'; p2.stateT = 15;
    p2.attack = { name: 'special', move: { startup: 12, active: 6, recover: 26, range: 150, dmg: 11, kb: 8, stun: 20, hitstop: 6, height: 'mid', label: 'Special' }, hasHit: false, fired: true };
    p1.wins = 1; p2.wins = 1;
    p1.specialCd = 180; p2.specialCd = 240;
    game.projectiles.push({ owner: p2, kind: 'shockwave', x: 600, y: 600, dir: 1, speed: 7, dmg: 11, dead: false, life: 200 });
    game.spawnDust(500, 600);
    return;
  }
  if (shot === 'ko') {
    // The round that ends with a winner: Bramble down, Kestrel standing,
    // the K.O. banner up and the round pip earned.
    game.phase = 'roundEnd';
    game.round = 3;
    game.timerFrames = 12 * 60;
    p1.x = 560; p1.y = 600; p1.dir = 1; p1.hp = 34; p1.state = 'win'; p1.stateT = 40; p1.wins = 2;
    p2.x = 780; p2.y = 600; p2.dir = -1; p2.hp = 0; p2.state = 'ko'; p2.stateT = 40; p2.ko = true; p2.wins = 1;
    game.banner = { text: 'K.O.!', sub: 'KESTREL TAKES THE MATCH', color: '#ffd94d', t: 30 };
    // The finishing spark lands low, against the dark floor, where it reads.
    game.spawnHitSpark(730, 545, 'big');
    return;
  }
}
