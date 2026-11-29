// stage.js — the Sunset Cliff Arena: an original backdrop drawn fresh every
// frame from shapes and gradients. Warm dusk sky, a low sun, layered mesas,
// drifting clouds and embers, birds crossing the sunset, torches that never
// move, and a stone floor with a glowing rune ring at its centre — busy
// enough to feel alive, dark and quiet enough at the floor that the
// fighters, never the stage, are what your eye follows.

export function drawStage(ctx, t) {
  const W = 1280, H = 720;

  // Dusk sky: deep violet at the top, burning orange at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, '#2b1d4e');
  sky.addColorStop(0.45, '#7a2f5e');
  sky.addColorStop(0.75, '#d95d39');
  sky.addColorStop(1, '#f2a541');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 560);

  // Low sun, half-sunk behind the mesas.
  const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 260);
  sun.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 190, 90, 0.55)');
  sun.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(340, 170, 600, 400);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(640, 470, 62, 0, Math.PI * 2);
  ctx.fill();

  // God-rays fanning out of the sun: faint, slow, warm.
  ctx.save();
  ctx.globalAlpha = 0.05 + 0.02 * Math.sin(t * 0.02);
  ctx.fillStyle = '#ffe9a8';
  for (const [ang, len] of [[-0.9, 420], [-0.5, 480], [-0.15, 500], [0.2, 480], [0.55, 430]]) {
    ctx.save();
    ctx.translate(640, 470);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, -26);
    ctx.lineTo(len, 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // A few early stars, high up where the sky is already dark.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (const [sx, sy, r] of [[120, 70, 1.6], [300, 40, 1.2], [980, 60, 1.5], [1140, 110, 1.2], [760, 36, 1.1], [520, 90, 1.3]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Slow clouds, lit pink underneath by the sunset.
  drawCloud(ctx, ((t * 0.12) % 1500) - 110, 120, 1);
  drawCloud(ctx, 1280 - ((t * 0.09) % 1500), 190, 0.7);
  drawCloud(ctx, ((t * 0.06 + 500) % 1500) - 110, 84, 0.55);

  // Birds crossing the sunset, far away and small.
  for (const [bx, by, s] of birdPositions(t)) {
    ctx.strokeStyle = 'rgba(30, 12, 30, 0.8)';
    ctx.lineWidth = 2;
    const flap = Math.sin(t * 0.25 + bx * 0.05) * 4 * s;
    ctx.beginPath();
    ctx.moveTo(bx - 9 * s, by - flap);
    ctx.quadraticCurveTo(bx, by + 3 * s, bx + 9 * s, by - flap);
    ctx.stroke();
  }

  // Far mesas, hazy purple.
  ctx.fillStyle = '#5a2f5e';
  mesa(ctx, [[0, 420, 180, 380, 320, 430, 420, 470, 0, 470], [900, 440, 1040, 360, 1180, 420, 1280, 400, 1280, 470, 900, 470]]);
  // Near mesas, darker, framing the arena.
  ctx.fillStyle = '#3c2140';
  mesa(ctx, [[0, 480, 120, 430, 260, 470, 380, 500, 0, 560], [920, 500, 1060, 440, 1200, 480, 1280, 460, 1280, 560, 920, 560]]);

  // The cliff floor: dark stone slabs, a pale fighting line down the middle.
  const floor = ctx.createLinearGradient(0, 560, 0, 720);
  floor.addColorStop(0, '#4a3348');
  floor.addColorStop(0.12, '#3a2a3e');
  floor.addColorStop(1, '#241a26');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 560, W, 160);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 560, W, 3);
  // Slab seams.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (const sx of [180, 420, 660, 900, 1140]) {
    ctx.beginPath();
    ctx.moveTo(sx, 600);
    ctx.lineTo(sx - 24, 720);
    ctx.stroke();
  }
  // A glowing rune ring at the centre of the arena, pulsing slowly.
  const pulse = 0.35 + 0.15 * Math.sin(t * 0.05);
  ctx.strokeStyle = `rgba(242, 181, 68, ${pulse})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(640, 648, 130, 18, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = `rgba(242, 181, 68, ${pulse * 0.8})`;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    diamond(ctx, 640 + Math.cos(a) * 130, 648 + Math.sin(a) * 18, 4);
  }
  // Centre mark: two small gold diamonds where the fighters start.
  ctx.fillStyle = '#f2b544';
  diamond(ctx, 560, 640, 7);
  diamond(ctx, 720, 640, 7);

  // Torches at both ends of the arena, flames flickering with time.
  drawTorch(ctx, 96, 560, t);
  drawTorch(ctx, 1184, 560, t);
  // Braziers flanking the rune ring, smaller and lower.
  drawTorch(ctx, 300, 560, t + 40, 0.7);
  drawTorch(ctx, 980, 560, t + 80, 0.7);

  // Embers drifting up from the torches and the floor: deterministic, so a
  // screenshot always shows the same warm haze.
  drawEmbers(ctx, t);
}

function drawCloud(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(255, 190, 160, 0.16)';
  ctx.beginPath();
  ctx.ellipse(x, y, 90 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 50 * s, y + 6 * s, 60 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 55 * s, y + 8 * s, 55 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 140, 110, 0.12)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10 * s, 90 * s, 8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function birdPositions(t) {
  // Three birds, each looping across the sky at its own height and speed.
  const out = [];
  for (let i = 0; i < 3; i++) {
    const span = 1500;
    const speed = 0.5 + i * 0.22;
    const x = ((t * speed + i * 480) % span) - 110;
    out.push([x, 150 + i * 46, 0.8 + i * 0.25]);
  }
  return out;
}

function drawEmbers(ctx, t) {
  // 24 embers, each on a fixed slow loop: rise, wobble, fade, restart.
  for (let i = 0; i < 24; i++) {
    const seed = i * 137.5;
    const cycle = 420 + (i % 5) * 60;
    const p = ((t + seed) % cycle) / cycle; // 0..1 up the loop
    const x = (seed * 7.3) % 1280 + Math.sin((t + seed) * 0.03) * 14;
    const y = 600 - p * 340;
    const a = p < 0.15 ? p / 0.15 : p > 0.8 ? (1 - p) / 0.2 : 1;
    ctx.fillStyle = `rgba(255, ${150 + (i % 3) * 30}, 60, ${a * 0.75})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 3) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function mesa(ctx, shapes) {
  for (const pts of shapes) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    ctx.fill();
  }
}

function diamond(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fill();
}

function drawTorch(ctx, x, baseY, t, scale = 1) {
  // Pole and bowl.
  ctx.fillStyle = '#2a1c14';
  ctx.fillRect(x - 4 * scale, baseY - 120 * scale, 8 * scale, 120 * scale);
  ctx.fillStyle = '#6b4a2a';
  ctx.beginPath();
  ctx.moveTo(x - 14 * scale, baseY - 118 * scale);
  ctx.lineTo(x + 14 * scale, baseY - 118 * scale);
  ctx.lineTo(x + 8 * scale, baseY - 104 * scale);
  ctx.lineTo(x - 8 * scale, baseY - 104 * scale);
  ctx.closePath();
  ctx.fill();
  // Flame: two teardrops, the outer one wobbling with the frame clock.
  const wob = Math.sin(t * 0.12 + x) * 3 * scale;
  const glow = ctx.createRadialGradient(x, baseY - 140 * scale, 4, x, baseY - 140 * scale, 46 * scale);
  glow.addColorStop(0, 'rgba(255, 200, 80, 0.5)');
  glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 46 * scale, baseY - 186 * scale, 92 * scale, 92 * scale);
  ctx.fillStyle = '#ff9a2a';
  flame(ctx, x + wob, baseY - 118 * scale, 16 * scale, 34 * scale);
  ctx.fillStyle = '#ffe9a8';
  flame(ctx, x + wob * 0.5, baseY - 118 * scale, 8 * scale, 20 * scale);
}

function flame(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.quadraticCurveTo(x + w, y - h * 0.45, x + w * 0.55, y);
  ctx.quadraticCurveTo(x, y + w * 0.3, x - w * 0.55, y);
  ctx.quadraticCurveTo(x - w, y - h * 0.45, x, y - h);
  ctx.fill();
}
