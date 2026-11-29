// stage.js — the Sunset Cliff Arena: an original backdrop drawn fresh every
// frame from shapes and gradients. Warm dusk sky, a low sun, layered mesas,
// torches that never move, and a stone floor that stays dark and quiet so
// the fighters — never the stage — are what your eye follows.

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

  // A few early stars, high up where the sky is already dark.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (const [sx, sy, r] of [[120, 70, 1.6], [300, 40, 1.2], [980, 60, 1.5], [1140, 110, 1.2], [760, 36, 1.1], [520, 90, 1.3]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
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
  // Centre mark: two small gold diamonds where the fighters start.
  ctx.fillStyle = '#f2b544';
  diamond(ctx, 560, 640, 7);
  diamond(ctx, 720, 640, 7);

  // Torches at both ends of the arena, flames flickering with time.
  drawTorch(ctx, 96, 560, t);
  drawTorch(ctx, 1184, 560, t);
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

function drawTorch(ctx, x, baseY, t) {
  // Pole and bowl.
  ctx.fillStyle = '#2a1c14';
  ctx.fillRect(x - 4, baseY - 120, 8, 120);
  ctx.fillStyle = '#6b4a2a';
  ctx.beginPath();
  ctx.moveTo(x - 14, baseY - 118);
  ctx.lineTo(x + 14, baseY - 118);
  ctx.lineTo(x + 8, baseY - 104);
  ctx.lineTo(x - 8, baseY - 104);
  ctx.closePath();
  ctx.fill();
  // Flame: two teardrops, the outer one wobbling with the frame clock.
  const wob = Math.sin(t * 0.12 + x) * 3;
  const glow = ctx.createRadialGradient(x, baseY - 140, 4, x, baseY - 140, 46);
  glow.addColorStop(0, 'rgba(255, 200, 80, 0.5)');
  glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 46, baseY - 186, 92, 92);
  ctx.fillStyle = '#ff9a2a';
  flame(ctx, x + wob, baseY - 118, 16, 34);
  ctx.fillStyle = '#ffe9a8';
  flame(ctx, x + wob * 0.5, baseY - 118, 8, 20);
}

function flame(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.quadraticCurveTo(x + w, y - h * 0.45, x + w * 0.55, y);
  ctx.quadraticCurveTo(x, y + w * 0.3, x - w * 0.55, y);
  ctx.quadraticCurveTo(x - w, y - h * 0.45, x, y - h);
  ctx.fill();
}
