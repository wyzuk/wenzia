'use strict';

const board = document.querySelector('#board');
const ctx = board.getContext('2d');
const atlas = new Image(),
  moss = new Image(),
  viper = new Image();
viper.src = 'assets/viper.webp';
atlas.src = 'assets/items.webp';
moss.src = 'assets/moss.webp';
const scenery = document.createElement('canvas');
const ground = scenery.getContext('2d');
const portrait = matchMedia('(max-aspect-ratio:1/1)');
const unit = 72;
let rotated = false;
const palettes = [
  'brightness(.72) saturate(.85)',
  'hue-rotate(-46deg) saturate(.8) brightness(.82)',
  'hue-rotate(115deg) saturate(.72) brightness(.74)',
  'hue-rotate(48deg) brightness(.65)',
  'hue-rotate(-92deg) saturate(.65) brightness(.66)',
];
function position(cell) {
  const x = cell % COLS,
    y = Math.floor(cell / COLS);
  return rotated ? [ROWS - y - 0.5, x + 0.5] : [x + 0.5, y + 0.5];
}
function sprite(c, id, x, y, size) {
  if (!atlas.naturalWidth) return;
  const w = atlas.naturalWidth / 4;
  c.drawImage(
    atlas,
    (id % 4) * w + 2,
    Math.floor(id / 4) * w + 2,
    w - 4,
    w - 4,
    x - size / 2,
    y - size / 2,
    size,
    size,
  );
}
function drawTerrain(run) {
  rotated = portrait.matches;
  const w = rotated ? ROWS : COLS,
    h = rotated ? COLS : ROWS;
  scenery.width = board.width = w * unit;
  scenery.height = board.height = h * unit;
  ground.save();
  ground.scale(unit, unit);
  if (rotated) {
    ground.translate(ROWS, 0);
    ground.rotate(Math.PI / 2);
  }
  ground.filter = palettes[run.world];
  if (moss.naturalWidth) ground.drawImage(moss, 0, 0, COLS, ROWS);
  ground.restore();
  ground.scale(unit, unit);
  ground.fillStyle = '#001c1752';
  ground.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      ground.fillStyle = (x + y) % 2 ? '#e8ffef0b' : '#001e0c12';
      ground.fillRect(x, y, 1, 1);
      ground.strokeStyle = '#d5ffd518';
      ground.lineWidth = 0.014;
      ground.strokeRect(x, y, 1, 1);
    }
  ground.shadowColor = '#000d';
  ground.shadowOffsetY = 5;
  ground.shadowBlur = 7;
  for (const [cell, kind] of run.obstacles) sprite(ground, kind, ...position(cell), 1.04);
}
function oval(c, x, y, rx, ry, color) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}

// Draw overlapping rows of scales onto a flexible, tapered body.
function makeScaleRow(odd) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 80;
  const c = tile.getContext('2d');
  c.translate(40, 40);
  const shade = c.createLinearGradient(0, -32, 0, 32);
  ['#365314', '#9ac510', '#d5ee33', '#9dd207', '#598d02', '#204b0b'].forEach((color, i) =>
    shade.addColorStop(i / 5, color),
  );
  if (odd === null) {
    oval(c, 0, 0, 31, 32, shade);
    return tile;
  }
  for (let i = -3; i <= 3; i++) {
    const y = (i + (odd ? 0.5 : 0)) * 9;
    if (Math.abs(y) > 28) continue;
    oval(c, 2, y, 9, 5, '#173805ac');
    oval(c, 3, y - 0.4, 8, 4.2, shade);
    oval(c, 1, y - 2, 3.7, 0.9, '#ffffe8a8');
  }
  return tile;
}
const base = makeScaleRow(null);
const rows = [makeScaleRow(false), makeScaleRow(true)];
function drawHead(x, y, angle, t, shield) {
  const c = ctx;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  if (t % 2400 < 550) {
    const len = 0.6 + Math.sin(((t % 2400) / 550) * Math.PI) * 0.5;
    c.beginPath();
    c.moveTo(0.36, 0);
    c.lineTo(len - 0.18, 0);
    c.lineTo(len, 0.07);
    c.moveTo(len - 0.18, 0);
    c.lineTo(len, -0.07);
    c.lineWidth = 0.045;
    c.strokeStyle = '#fa505b';
    c.stroke();
  }
  c.shadowColor = shield ? '#64f6ff' : '#000b';
  c.shadowBlur = shield ? 24 : 9;
  c.shadowOffsetY = 4;
  c.rotate(Math.PI / 2);
  if (viper.naturalWidth) c.drawImage(viper, -0.69, -0.63, 1.38, 1.38);
  else oval(c, 0, 0, 0.49, 0.59, '#b4da0a');
  c.restore();
}
function drawSnake(run, progress, t) {
  const points = run.body.map(position);
  const last = position(run.oldTail);
  const path = points.map(([x, y], i) => {
    const [a, b] = points[i + 1] || last;
    return [a + (x - a) * progress, b + (y - b) * progress];
  });
  // Retain the corner until both neighboring segments have passed it.
  const spine = [path[0], ...points.slice(1), path.at(-1)];
  const samples = [];
  let previous = spine[0];
  for (let i = 1; i < spine.length; i++) {
    const mid = spine[i];
    const after = spine[i + 1] || mid;
    const end = [(after[0] + mid[0]) / 2, (after[1] + mid[1]) / 2];
    for (let j = 0; j < 24; j++) {
      const f = j / 24,
        a = (1 - f) ** 2,
        b = 2 * (1 - f) * f;
      const x = a * previous[0] + b * mid[0] + f * f * end[0];
      const y = a * previous[1] + b * mid[1] + f * f * end[1];
      const prev = samples.at(-1);
      if (!prev || Math.hypot(prev[0] - x, prev[1] - y) > 0.087) samples.push([x, y]);
    }
    previous = end;
  }
  ctx.beginPath();
  ctx.moveTo(...spine[0]);
  for (const p of samples.slice(0, -5)) ctx.lineTo(...p);
  ctx.lineWidth = 0.82;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = run.shield ? '#52eaff' : '#000';
  ctx.shadowBlur = run.shield ? 17 : 9;
  ctx.shadowOffsetY = 5;
  ctx.strokeStyle = run.shield ? '#60dcff' : '#183e05';
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  for (const pass of [0, 1])
    for (let i = samples.length - 1; i > 0; i--) {
      const [x, y] = samples[i],
        [a, b] = samples[i - 1];
      const width = Math.min(1, 0.18 + (samples.length - i) * 0.065);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(b - y, a - x));
      ctx.drawImage(pass ? rows[i % 2] : base, -width / 2, -width / 2, width, width);
      ctx.restore();
    }
  drawHead(...path[0], ((run.dir + Number(rotated)) * Math.PI) / 2, t, run.shield);
}
function render(run, progress, t) {
  ctx.drawImage(scenery, 0, 0);
  ctx.save();
  ctx.scale(unit, unit);
  for (const [cell, kind] of run.items) {
    const [x, y] = position(cell);
    const gift = kind >= 4;
    const light = ctx.createRadialGradient(x, y, 0.18, x, y, 0.85);
    light.addColorStop(0, gift ? '#fff8809e' : '#fffdb252');
    light.addColorStop(1, '#fffeba00');
    ctx.fillStyle = light;
    ctx.fillRect(x - 0.85, y - 0.85, 1.7, 1.7);
    ctx.shadowColor = '#000b';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 4;
    sprite(ctx, kind, x, y, gift ? 1.02 : 0.94);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    if (gift) {
      ctx.fillStyle = '#fffdd2';
      const size = 0.1 + 0.065 * Math.sin(t / 250 + cell);
      ctx.save();
      ctx.translate(x + 0.39, y - 0.44);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        ctx.lineTo(i % 2 ? 0.035 : size, 0);
        ctx.rotate(Math.PI / 4);
      }
      ctx.fill();
      ctx.restore();
    }
  }
  drawSnake(run, progress, t);
  ctx.restore();
}
