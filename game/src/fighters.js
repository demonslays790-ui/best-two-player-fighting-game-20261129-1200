// fighters.js — the four original fighters of Ember Clash v2: who they are,
// how they move, and the move table each of them fights with. No commercial
// character, name or art is used here; all four fighters were invented for
// this game. v2 adds Cinder and Vesper, crouch and air attacks, a super
// meter, and a super move per fighter.

export const FLOOR_Y = 600;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const SUPER_COST = 100; // meter needed to unleash a super

// A move: how long before it can hit (startup), how long it stays out
// (active), how long you are stuck after it (recovery), how far it reaches,
// how hard it hits, how far it shoves the opponent, how long the victim
// cannot act (stun), and how many frames the whole game freezes on a hit
// (hitstop — the punch you feel). Height matters for the block read: a low
// sweep must be blocked crouching, a mid can be blocked standing.
export const MOVE_TABLE = {
  jab:     { startup: 4,  active: 3, recover: 9,  range: 82,  dmg: 5,  kb: 3, stun: 12, hitstop: 3, height: 'mid',  label: 'Jab' },
  medium:  { startup: 8,  active: 4, recover: 13, range: 104, dmg: 8,  kb: 5, stun: 16, hitstop: 4, height: 'mid',  label: 'Kick' },
  heavy:   { startup: 14, active: 5, recover: 22, range: 132, dmg: 13, kb: 9, stun: 24, hitstop: 7, height: 'mid',  label: 'Heavy' },
  sweep:   { startup: 9,  active: 4, recover: 16, range: 112, dmg: 7,  kb: 4, stun: 20, hitstop: 4, height: 'low',  label: 'Sweep' },
  airkick: { startup: 5,  active: 6, recover: 10, range: 96,  dmg: 7,  kb: 5, stun: 14, hitstop: 4, height: 'mid',  label: 'Air Kick' },
  special: { startup: 12, active: 6, recover: 26, range: 150, dmg: 11, kb: 8, stun: 20, hitstop: 6, height: 'mid',  label: 'Special' },
};

// One special per fighter, so the match-up is a real choice, plus a super
// that fires when the meter is full: the same button, a much bigger moment.
export const SPECIALS = {
  kestrel: { kind: 'dart',      name: 'Gale Dart',    cooldown: 300, speed: 13, y: -118 },
  bramble: { kind: 'shockwave', name: 'Quake Slam',   cooldown: 300, speed: 7,  y: -26 },
  cinder:  { kind: 'firewave',  name: 'Ember Wave',   cooldown: 300, speed: 10, y: -90 },
  vesper:  { kind: 'daggers',   name: 'Shadow Daggers', cooldown: 300, speed: 15, y: -110 },
};

export const SUPERS = {
  kestrel: { kind: 'dart',      name: 'Tempest Dive',    dmg: 22, speed: 18, y: -118, color: '#7fe8dd' },
  bramble: { kind: 'shockwave', name: 'Mountain Breaker', dmg: 24, speed: 10, y: -26,  color: '#ffd94d' },
  cinder:  { kind: 'firewave',  name: 'Inferno Slash',   dmg: 23, speed: 14, y: -90,  color: '#ff7a2a' },
  vesper:  { kind: 'daggers',   name: 'Nightfall Rain',  dmg: 21, speed: 18, y: -110, color: '#c9a7ff' },
};

export const FIGHTER_DEFS = {
  kestrel: {
    id: 'kestrel',
    name: 'KESTREL',
    title: 'the Swift Falcon',
    blurb: 'Fast feet, long reach, lightest hits.',
    // Tall and slim: long reach, quick feet, lighter hits.
    height: 168, width: 46,
    walkSpeed: 5.2, jumpVel: -20,
    colors: { main: '#1fa8a0', dark: '#0e6b66', light: '#7fe8dd', trim: '#f2b544', skin: '#f4c89a' },
    special: SPECIALS.kestrel,
    super: SUPERS.kestrel,
    stats: { spd: 5, pwr: 3, rng: 4 },
    // Slightly faster jab recovery, slightly weaker heavy: the speedster.
    moveMods: { jab: { recover: 7 }, heavy: { dmg: 11, range: 138 } },
  },
  bramble: {
    id: 'bramble',
    name: 'BRAMBLE',
    title: 'the Moss Golem',
    blurb: 'Slow feet, stone fists, hits like a landslide.',
    // Wide and heavy: slow feet, huge fists, hits like a landslide.
    height: 152, width: 78,
    walkSpeed: 3.4, jumpVel: -17,
    colors: { main: '#5d8a3c', dark: '#33511f', light: '#a8d97a', trim: '#c9a35a', skin: '#8a7a5c' },
    special: SPECIALS.bramble,
    super: SUPERS.bramble,
    stats: { spd: 2, pwr: 5, rng: 3 },
    // Slower jab, heavier everything: the bruiser.
    moveMods: { jab: { dmg: 6, startup: 5 }, medium: { dmg: 10 }, heavy: { dmg: 16, kb: 12 } },
  },
  cinder: {
    id: 'cinder',
    name: 'CINDER',
    title: 'the Ember Knight',
    blurb: 'A burning blade: mid-range, honest, relentless.',
    // Balanced swordfighter: the blade out-ranges fists, the armour slows him.
    height: 164, width: 52,
    walkSpeed: 4.4, jumpVel: -19,
    colors: { main: '#c33d1e', dark: '#6e1f0e', light: '#ff9a5c', trim: '#e8dcc8', skin: '#e8b88a' },
    special: SPECIALS.cinder,
    super: SUPERS.cinder,
    stats: { spd: 3, pwr: 4, rng: 5 },
    // The sword makes every swing reach further; the heavy is a slow overhead chop.
    moveMods: { jab: { range: 96, dmg: 6 }, medium: { range: 122, dmg: 9 }, heavy: { range: 148, dmg: 14, startup: 16 } },
  },
  vesper: {
    id: 'vesper',
    name: 'VESPER',
    title: 'the Night Duelist',
    blurb: 'Twin daggers, fastest hands in the arena.',
    // Small and quick: the fastest jab in the game, the lightest heavy.
    height: 156, width: 42,
    walkSpeed: 5.6, jumpVel: -21,
    colors: { main: '#5b3a8e', dark: '#2e1a52', light: '#c9a7ff', trim: '#9fe8ff', skin: '#f0c8a0' },
    special: SPECIALS.vesper,
    super: SUPERS.vesper,
    stats: { spd: 5, pwr: 2, rng: 3 },
    // Blinding jab, weak heavy: she wins by never stopping.
    moveMods: { jab: { startup: 3, recover: 6, dmg: 4 }, medium: { dmg: 7 }, heavy: { dmg: 10, range: 120 } },
  },
};

/** The four fighters, in select-screen order. */
export const FIGHTER_ORDER = ['kestrel', 'bramble', 'cinder', 'vesper'];

/** The move a fighter actually uses: the shared table with their own mods applied. */
export function moveFor(fighterId, moveName) {
  const base = MOVE_TABLE[moveName];
  const mods = (FIGHTER_DEFS[fighterId].moveMods || {})[moveName] || {};
  return { ...base, ...mods, name: moveName };
}

/** A fresh fighter standing on the floor, facing the middle. */
export function makeFighter(fighterId, x, facing) {
  const def = FIGHTER_DEFS[fighterId];
  return {
    def, id: fighterId,
    x, y: FLOOR_Y, vx: 0, vy: 0,
    dir: facing, // 1 faces right, -1 faces left
    state: 'idle', // idle | walk | jump | crouch | block | attack | hit | blockstun | ko | win | dash
    stateT: 0, // frames spent in the current state
    attack: null, // { name, move, hasHit, fired } while attacking
    hp: 100, wins: 0,
    specialCd: 0, // frames until the special is ready again
    meter: 0, // super meter, 0..100; full means the super is ready
    combo: 0, // hits landed in a row without being hit back
    comboT: 0, // frames left before the combo counter resets
    dashT: 0, // frames left of the current dash
    dashCd: 0, // frames until the next dash is allowed
    lastTapDir: 0, // double-tap dash tracking
    lastTapT: 0,
    onGround: true,
    walkPhase: 0,
    flash: 0, // white flash frames after being hit
    hpFlash: 0,
    displayedHp: 100, // health bar trails behind real hp (chip-damage read)
    ko: false,
  };
}

/** The hurtbox of a fighter: where an attack has to land to hit them. */
export function hurtbox(f) {
  const w = f.def.width;
  const h = f.state === 'crouch' || f.state === 'block' ? f.def.height * 0.72 : f.def.height;
  return { x: f.x - w / 2, y: f.y - h, w, h };
}
