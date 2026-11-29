// input.js — keyboard input for two players sharing one keyboard, with
// press-edge detection so a tap is one attack, not a held-down flurry.
//
// P1 (left side): A/D move, W jump, S block/crouch, F jab, G kick, H heavy, T special.
// P2 (right side): arrows move/jump/block, , jab, . kick, / heavy, Right Shift special.
// Enter starts the match and rematches. M mutes the sound.

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', medium: 'KeyG', heavy: 'KeyH', special: 'KeyT',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', medium: 'Period', heavy: 'Slash', special: 'ShiftRight',
};

const GAME_KEYS = new Set([
  ...Object.values(P1_KEYS), ...Object.values(P2_KEYS),
  'Enter', 'KeyM', 'Space',
]);

export function createInput() {
  const held = new Set();
  const pressed = new Set(); // keys pressed since the last frame was consumed
  let onFirstKey = null;

  function keydown(e) {
    if (!GAME_KEYS.has(e.code)) return;
    e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
    if (onFirstKey) { const f = onFirstKey; onFirstKey = null; f(); }
  }
  function keyup(e) { held.delete(e.code); }
  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);

  function intent(keys) {
    return {
      left: held.has(keys.left),
      right: held.has(keys.right),
      // Press edges for directions: the double-tap dash and the select screen.
      leftP: pressed.has(keys.left),
      rightP: pressed.has(keys.right),
      jump: pressed.has(keys.jump),
      block: held.has(keys.block),
      jab: pressed.has(keys.jab),
      medium: pressed.has(keys.medium),
      heavy: pressed.has(keys.heavy),
      special: pressed.has(keys.special),
    };
  }

  return {
    /** One frame of intent for each player; call once per update tick. */
    poll() {
      const out = { p1: intent(P1_KEYS), p2: intent(P2_KEYS) };
      pressed.clear();
      return out;
    },
    /** True if Enter was tapped since the last poll (menus / rematch). */
    enterPressed: () => pressed.has('Enter') || pressed.has('Space'),
    mutePressed: () => pressed.has('KeyM'),
    /** Runs once, on the first game key: browsers only allow audio after a gesture. */
    onFirstKey(fn) { onFirstKey = fn; },
    /** For tests and screenshot staging: pretend a key was pressed. */
    fakePress(code) { pressed.add(code); held.add(code); },
    fakeRelease(code) { held.delete(code); },
  };
}
