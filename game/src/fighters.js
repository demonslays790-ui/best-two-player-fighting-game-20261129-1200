// fighters.js — the two original fighters of Ember Clash: who they are, how they
// move, and the move table each of them fights with. No commercial character,
// name or art is used here; both fighters were invented for this game.

export const FLOOR_Y = 600;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;

// A move: how long before it can hit (startup), how long it stays out
// (active), how long you are stuck after it (recovery), how far it reaches,
// how hard it hits, how far it shoves the opponent, how long the victim
// cannot act (stun), and how many frames the whole game freezes on a hit
// (hitstop — the punch you feel).
export const MOVE_TABLE = {
  jab:     { startup: 4,  active: 3, recover: 9,  range: 82,  dmg: 5,  kb: 3, stun: 12, hitstop: 3, height: 'mid',  label: 'Jab' },
  medium:  { startup: 8,  active: 4, recover: 13, range: 104, dmg: 8,  kb: 5, stun: 16, hitstop: 4, height: 'mid',  label: 'Kick' },
  heavy:   { startup: 14, active: 5, recover: 22, range: 132, dmg: 13, kb: 9, stun: 24, hitstop: 7, height: 'mid',  label: 'Heavy' },
  special: { startup: 12, active: 6, recover: 26, range: 150, dmg: 11, kb: 8, stun: 20, hitstop: 6, height: 'mid',  label: 'Special' },
};

// One special per fighter, so the match-up is a real choice: Kestrel fires a
// feather dart through the air (duck it by jumping), Bramble slams the ground
// and sends a shockwave crawling along the floor (jump over it).
export const SPECIALS = {
  kestrel: { kind: 'dart',     name: 'Gale Dart',   cooldown: 300, speed: 13, y: -118 },
  bramble: { kind: 'shockwave', name: 'Quake Slam', cooldown: 300, speed: 7,  y: -26 },
};

export const FIGHTER_DEFS = {
  kestrel: {
    id: 'kestrel',
    name: 'KESTREL',
    title: 'the Swift Falcon',
    // Tall and slim: long reach, quick feet, lighter hits.
    height: 168, width: 46,
    walkSpeed: 5.2, jumpVel: -20,
    colors: { main: '#1fa8a0', dark: '#0e6b66', light: '#7fe8dd', trim: '#f2b544', skin: '#f4c89a' },
    special: SPECIALS.kestrel,
    // Slightly faster jab recovery, slightly weaker heavy: the speedster.
    moveMods: { jab: { recover: 7 }, heavy: { dmg: 11, range: 138 } },
  },
  bramble: {
    id: 'bramble',
    name: 'BRAMBLE',
    title: 'the Moss Golem',
    // Wide and heavy: slow feet, huge fists, hits like a landslide.
    height: 152, width: 78,
    walkSpeed: 3.4, jumpVel: -17,
    colors: { main: '#5d8a3c', dark: '#33511f', light: '#a8d97a', trim: '#c9a35a', skin: '#8a7a5c' },
    special: SPECIALS.bramble,
    // Slower jab, heavier everything: the bruiser.
    moveMods: { jab: { dmg: 6, startup: 5 }, medium: { dmg: 10 }, heavy: { dmg: 16, kb: 12 } },
  },
};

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
    state: 'idle', // idle | walk | jump | crouch | block | attack | hit | blockstun | ko | win
    stateT: 0, // frames spent in the current state
    attack: null, // { name, move, hasHit, fired } while attacking
    hp: 100, wins: 0,
    specialCd: 0, // frames until the special is ready again
    onGround: true,
    walkPhase: 0,
    flash: 0, // white flash frames after being hit
    ko: false,
  };
}

/** The hurtbox of a fighter: where an attack has to land to hit them. */
export function hurtbox(f) {
  const w = f.def.width;
  const h = f.state === 'crouch' || f.state === 'block' ? f.def.height * 0.72 : f.def.height;
  return { x: f.x - w / 2, y: f.y - h, w, h };
}
