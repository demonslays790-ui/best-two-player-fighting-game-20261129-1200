// combat.js — the fight itself: movement, dash, attacks, hit resolution,
// blocking, projectiles, combos, the super meter, and the round clock.
// Pure rules, no drawing. v2 adds: double-tap dash, crouch sweep and air
// kick, a combo counter, counter hits, meter gain, and a super move that
// fires from the special button when the meter is full.

import { ARENA_LEFT, ARENA_RIGHT, FLOOR_Y, ROUND_SECONDS, SUPER_COST, moveFor, hurtbox } from './fighters.js';

const GRAVITY = 1.15;
const DASH_FRAMES = 11;
const DASH_SPEED = 13;
const COMBO_WINDOW = 50; // frames to land the next hit before the combo resets

/** A projectile travelling across the stage (dart through the air, shockwave on the floor). */
export function makeProjectile(owner, kind, x, y, dir, speed, dmg) {
  return { owner, kind, x, y, dir, speed, dmg, dead: false, life: 240 };
}

/**
 * One fighter's update for a frame. `foe` is the other fighter, `game` carries
 * the shared effects (hitstop, sparks, sound, shake). Returns nothing; the
 * fighter is mutated in place.
 */
export function updateFighter(f, foe, input, game) {
  f.stateT++;
  if (f.flash > 0) f.flash--;
  if (f.specialCd > 0) f.specialCd--;
  if (f.dashCd > 0) f.dashCd--;
  if (f.lastTapT > 0) f.lastTapT--;
  // The combo counter fades if the attacker stops landing hits.
  if (f.comboT > 0) { f.comboT--; if (f.comboT === 0) f.combo = 0; }
  // The health bar trails the real hp: the lost chunk shows as white, then fades.
  if (f.displayedHp > f.hp) f.displayedHp = Math.max(f.hp, f.displayedHp - 0.35);

  // Being hit, blocking a hit, or lying KO'd: no control until the state ends.
  if (f.state === 'hit' || f.state === 'blockstun') {
    applyPhysics(f);
    if (f.stateT >= f.stunT) setState(f, 'idle');
    return;
  }
  if (f.state === 'ko' || f.state === 'win') { applyPhysics(f); return; }

  // Dashing: a fast burst with a dust trail, no attacks until it ends.
  if (f.state === 'dash') {
    f.vx = f.dashDir * DASH_SPEED;
    if (f.stateT % 3 === 0) game.spawnDust(f.x, FLOOR_Y);
    if (f.stateT >= DASH_FRAMES) { setState(f, 'idle'); f.vx = 0; }
    applyPhysics(f);
    return;
  }

  // Mid-attack: the swing plays out; the hit lands during its active frames.
  if (f.state === 'attack') {
    const { move } = f.attack;
    const t = f.stateT;
    if (t >= move.startup && t < move.startup + move.active) resolveMeleeHit(f, foe, game);
    if (t >= move.startup + move.active + move.recover) {
      f.attack = null;
      setState(f, 'idle');
    }
    applyPhysics(f);
    return;
  }

  // Always face the opponent while standing on the ground.
  if (f.onGround) f.dir = foe.x >= f.x ? 1 : -1;

  // Block: hold the key and stand your ground. A low sweep beats a standing
  // block — but a sweep of your own (block + jab/kick) answers a turtler.
  if (input.block && f.onGround) {
    setState(f, 'block');
    f.vx = 0;
    if (input.jab || input.medium) startAttack(f, 'sweep', game);
    applyPhysics(f);
    return;
  }
  if (f.state === 'block') setState(f, 'idle');

  // Jump.
  if (input.jump && f.onGround) {
    f.vy = f.def.jumpVel;
    f.onGround = false;
    setState(f, 'jump');
    game.sfx('jump');
    game.spawnDust(f.x, FLOOR_Y);
  }

  // Walk toward / away. Walking backwards is how you give ground.
  // Double-tap a direction to dash: the second tap within 14 frames bursts.
  let move = 0;
  if (input.left) move -= 1;
  if (input.right) move += 1;
  if (input.leftP || input.rightP) {
    const dir = input.leftP ? -1 : 1;
    if (f.lastTapDir === dir && f.lastTapT > 0 && f.dashCd <= 0 && f.onGround) {
      startDash(f, dir, game);
      f.lastTapDir = 0;
      f.lastTapT = 0;
      applyPhysics(f);
      return;
    }
    f.lastTapDir = dir;
    f.lastTapT = 14;
  }
  f.vx = move * f.def.walkSpeed;
  if (f.onGround) {
    if (move !== 0) {
      if (f.state !== 'walk') setState(f, 'walk');
      f.walkPhase += 0.22;
    } else if (f.state === 'walk') setState(f, 'idle');
  }

  // Attacks: one button, one swing. Which swing depends on where you are:
  // crouching + jab/kick sweeps low, attacking in the air kicks down,
  // and the special button fires the super when the meter is full.
  let attackName = null;
  if (input.jab || input.medium || input.heavy || input.special) {
    if (input.special) attackName = 'special';
    else if (!f.onGround) attackName = 'airkick';
    else if (input.block) attackName = 'sweep';
    else attackName = input.jab ? 'jab' : input.medium ? 'medium' : 'heavy';
  }
  if (attackName) {
    if (attackName === 'special' && f.specialCd > 0 && f.meter < SUPER_COST) {
      game.sfx('denied');
    } else {
      startAttack(f, attackName, game);
    }
  }

  applyPhysics(f);
}

function startDash(f, dir, game) {
  f.dashDir = dir;
  f.dashT = DASH_FRAMES;
  f.dashCd = 45;
  setState(f, 'dash');
  game.sfx('dash');
  game.spawnDust(f.x, FLOOR_Y);
}

function applyPhysics(f) {
  f.vy += GRAVITY;
  f.x += f.vx;
  f.y += f.vy;
  if (f.y >= FLOOR_Y) {
    if (!f.onGround && f.vy > 8) { /* hard landing dust is spawned by the caller */ }
    f.y = FLOOR_Y;
    f.vy = 0;
    f.onGround = true;
    if (f.state === 'jump') setState(f, 'idle');
  }
  // The stage has walls: nobody leaves the cliff.
  const half = f.def.width / 2;
  if (f.x < ARENA_LEFT + half) { f.x = ARENA_LEFT + half; f.vx = 0; }
  if (f.x > ARENA_RIGHT - half) { f.x = ARENA_RIGHT - half; f.vx = 0; }
  // Fighters are solid: they cannot walk through each other.
  // (The push-apart is done in resolvePush, called from the game loop.)
}

function setState(f, state) {
  if (f.state !== state) { f.state = state; f.stateT = 0; }
}

function startAttack(f, name, game) {
  const move = moveFor(f.id, name);
  f.attack = { name, move, hasHit: false, fired: false };
  setState(f, 'attack');
  f.vx = 0;
  if (name === 'special') {
    if (f.meter >= SUPER_COST) {
      // The super: the meter empties, the screen flashes, the big one flies.
      f.meter = 0;
      f.attack.isSuper = true;
      game.superFlash = 14;
      game.shake = Math.max(game.shake, 8);
      game.sfx('super');
      game.spawnFloater(f.x, f.y - f.def.height - 30, `${f.def.super.name}!`, '#ffd94d');
    } else {
      f.specialCd = f.def.special.cooldown;
      game.sfx('special');
    }
  }
}

/** A melee swing's active frames: does the fist/foot reach the foe's hurtbox? */
function resolveMeleeHit(f, foe, game) {
  if (!f.attack || f.attack.hasHit) return;
  // A special's swing never connects by itself — only its projectile does.
  if (f.attack.name === 'special') return;
  const { move } = f.attack;
  const reach = f.x + f.dir * move.range;
  const box = {
    x: Math.min(f.x, reach) - 14,
    y: f.y - f.def.height * 0.85,
    w: Math.abs(reach - f.x) + 28,
    h: f.def.height * 0.7,
  };
  const hb = hurtbox(foe);
  if (foe.state === 'ko') return;
  if (box.x < hb.x + hb.w && box.x + box.w > hb.x && box.y < hb.y + hb.h && box.y + box.h > hb.y) {
    f.attack.hasHit = true;
    landHit(f, foe, move, game);
  }
}

/** A hit connects: damage or chip, stun, knockback, hitstop, sparks, sound. */
export function landHit(attacker, victim, move, game) {
  // A low sweep beats a standing block: it punishes turtling — jump it or
  // hit the sweeper first. Everything else is blocked while facing the foe.
  const blocking = victim.state === 'block' && victim.dir === -attacker.dir &&
    move.height !== 'low';
  const cx = victim.x - attacker.dir * (victim.def.width / 2);
  const cy = victim.y - victim.def.height * 0.6;
  // A counter hit: the victim was winding up an attack of their own.
  const counter = victim.state === 'attack' && victim.stateT < (victim.attack?.move.startup ?? 99);
  const dmg = counter ? move.dmg + 2 : move.dmg;
  if (blocking) {
    victim.hp = Math.max(1, victim.hp - 1); // chip: a block never quite saves you
    victim.stunT = 8;
    setState(victim, 'blockstun');
    victim.vx = attacker.dir * 2.5;
    game.spawnBlockSpark(cx, cy);
    game.sfx('block');
    game.hitstop = Math.max(game.hitstop, 2);
    attacker.meter = Math.min(SUPER_COST, attacker.meter + 2);
  } else {
    victim.hp = Math.max(0, victim.hp - dmg);
    victim.hpFlash = 20;
    victim.stunT = move.stun + (counter ? 6 : 0);
    victim.flash = 6;
    setState(victim, 'hit');
    victim.vx = attacker.dir * move.kb;
    victim.vy = dmg >= 13 ? -4 : 0; // heavy hits lift the victim off the floor
    if (victim.vy !== 0) victim.onGround = false;
    // The combo grows: same attacker, hit within the window, victim still standing.
    attacker.combo = attacker.comboT > 0 ? attacker.combo + 1 : 1;
    attacker.comboT = COMBO_WINDOW;
    victim.combo = 0;
    victim.comboT = 0;
    // Meter: the attacker earns more than the victim — aggression pays.
    attacker.meter = Math.min(SUPER_COST, attacker.meter + 9);
    victim.meter = Math.min(SUPER_COST, victim.meter + 4);
    game.spawnHitSpark(cx, cy, dmg >= 13 ? 'big' : 'small');
    game.spawnDamageNumber(cx, cy - 30, dmg);
    if (counter) game.spawnFloater(cx, cy - 64, 'COUNTER!', '#ff5a3c');
    if (attacker.combo >= 2) game.spawnFloater(attacker.x, attacker.y - attacker.def.height - 46, `${attacker.combo} HITS!`, '#7fe8dd');
    game.sfx(dmg >= 13 ? 'heavy' : 'hit');
    game.hitstop = Math.max(game.hitstop, move.hitstop);
    if (dmg >= 13) game.shake = Math.max(game.shake, 7);
  }
  victim.attack = null;
}

/** Projectiles move, hit the foe or the floor, and die at the stage edge. */
export function updateProjectiles(game) {
  for (const p of game.projectiles) {
    if (p.dead) continue;
    p.x += p.dir * p.speed;
    p.life--;
    if (p.life <= 0 || p.x < ARENA_LEFT - 40 || p.x > ARENA_RIGHT + 40) { p.dead = true; continue; }
    const foe = game.fighters.find((f) => f !== p.owner);
    const hb = hurtbox(foe);
    const py = p.kind === 'shockwave' ? FLOOR_Y - 20 : p.y;
    if (foe.state !== 'ko' && p.x > hb.x - 8 && p.x < hb.x + hb.w + 8 && py > hb.y - 10 && py < hb.y + hb.h + 10) {
      p.dead = true;
      // A super projectile hits harder than the move table says.
      const move = p.isSuper
        ? { dmg: p.dmg, kb: 12, stun: 26, hitstop: 9 }
        : { dmg: p.dmg, kb: 7, stun: 18, hitstop: 5 };
      if (p.isSuper) { game.superFlash = 10; game.shake = Math.max(game.shake, 10); }
      landHit(p.owner, foe, move, game);
    }
  }
  game.projectiles = game.projectiles.filter((p) => !p.dead);
}

/** Fire a fighter's special (or super) the moment their swing reaches its active frames. */
export function maybeFireSpecial(f, game) {
  if (!f.attack || f.attack.name !== 'special' || f.attack.fired) return;
  const { move } = f.attack;
  if (f.stateT < move.startup) return;
  f.attack.fired = true;
  const isSuper = !!f.attack.isSuper;
  const spec = isSuper ? f.def.super : f.def.special;
  const y = f.y + spec.y;
  const dmg = isSuper ? spec.dmg : move.dmg;
  const proj = makeProjectile(f, spec.kind, f.x + f.dir * 40, y, f.dir, spec.speed, dmg);
  proj.isSuper = isSuper;
  // Vesper's daggers fly as a fan of three, the middle one carrying the hit.
  if (spec.kind === 'daggers') {
    for (const dy of [-26, 0, 26]) {
      const extra = makeProjectile(f, 'daggers', f.x + f.dir * 40, y + dy, f.dir, spec.speed, dy === 0 ? dmg : (isSuper ? 7 : 4));
      extra.isSuper = dy === 0 && isSuper;
      game.projectiles.push(extra);
    }
  } else {
    game.projectiles.push(proj);
  }
  game.spawnDust(f.x + f.dir * 50, FLOOR_Y);
}

/** Fighters cannot stand inside each other: shove them apart gently. */
export function resolvePush(a, b) {
  const minGap = (a.def.width + b.def.width) / 2 + 4;
  const gap = b.x - a.x;
  if (Math.abs(gap) >= minGap) return;
  const push = (minGap - Math.abs(gap)) / 2;
  const sign = gap >= 0 ? 1 : -1;
  a.x = Math.max(ARENA_LEFT + a.def.width / 2, a.x - push * sign);
  b.x = Math.min(ARENA_RIGHT - b.def.width / 2, b.x + push * sign);
}

/** The round clock, in frames. Returns 'timeout' the frame it runs out. */
export function tickTimer(game) {
  if (game.phase !== 'fight' || game.hitstop > 0) return null;
  game.timerFrames--;
  if (game.timerFrames <= 0) {
    game.timerFrames = 0;
    return 'timeout';
  }
  return null;
}

export function timerSeconds(game) {
  return Math.ceil(game.timerFrames / 60);
}

export { ROUND_SECONDS };
