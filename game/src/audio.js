// audio.js — every sound in Ember Clash is synthesised live with WebAudio:
// no audio files, no copied music. A thump for hits, a metallic ping for
// blocks, a sweep for jumps, a bell for rounds, and a small sunset groove
// (bass + hats + a soft pad) that starts once the player presses a key.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t);
  }

  const sfx = {
    hit() { tone(160, 0.12, 'sine', 0.5, 55); noise(0.08, 0.35, 1800); },
    heavy() { tone(110, 0.22, 'sine', 0.65, 38); noise(0.16, 0.5, 900); },
    block() { tone(880, 0.09, 'square', 0.14, 620); tone(1320, 0.06, 'triangle', 0.1); },
    jump() { tone(280, 0.16, 'sine', 0.12, 620); },
    special() { tone(520, 0.25, 'sawtooth', 0.16, 140); noise(0.2, 0.2, 3200); },
    super() { tone(180, 0.5, 'sawtooth', 0.3, 1400); tone(90, 0.6, 'sine', 0.5, 40); noise(0.4, 0.4, 2400); },
    dash() { noise(0.12, 0.18, 2400); tone(420, 0.1, 'sine', 0.08, 700); },
    denied() { tone(220, 0.08, 'square', 0.08, 180); },
    bell() { tone(1240, 0.5, 'sine', 0.25); tone(1860, 0.4, 'sine', 0.12); },
    ko() { tone(90, 0.7, 'sine', 0.7, 30); noise(0.5, 0.55, 500); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.2), i * 110)); },
  };

  // A slow sunset groove in A minor: root bass on the beat, a soft pad
  // every two bars. Quiet on purpose — the fight is the loud part.
  const BASS = [55, 0, 55, 0, 65.4, 0, 49, 0, 55, 0, 55, 0, 82.4, 0, 73.4, 0];
  function startMusic() {
    if (musicTimer || muted) return;
    const c = ensure();
    if (!c) return;
    musicTimer = setInterval(() => {
      if (muted) return;
      const note = BASS[musicStep % BASS.length];
      if (note) tone(note, 0.42, 'triangle', 0.1);
      if (musicStep % 4 === 2) noise(0.03, 0.05, 6000); // a hat tick
      if (musicStep % 16 === 0) { tone(220, 1.8, 'sine', 0.04); tone(329.6, 1.8, 'sine', 0.03); }
      musicStep++;
    }, 300);
  }

  return {
    /** Call on the first key press: unlocks audio and starts the groove. */
    unlock() { ensure(); startMusic(); },
    play(name) { if (sfx[name]) sfx[name](); },
    toggleMute() {
      muted = !muted;
      if (muted && musicTimer) { clearInterval(musicTimer); musicTimer = null; }
      if (!muted) startMusic();
      return muted;
    },
    get muted() { return muted; },
  };
}
