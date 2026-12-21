'use strict';

// The simulation stays in landscape coordinates even when the view rotates.
const COLS = 21,
  ROWS = 14,
  CELLS = COLS * ROWS;
const worlds = ['Emerald Grove', 'Amber Hollow', 'Moonlit Marsh', 'Thornwood', 'Ember Peak'];
const levelCount = worlds.length * 6;
const moves = [1, COLS, -1, -COLS];
const idAt = (x, y) => y * COLS + x;
const start = idAt(6, 7);

function adjacent(id, dir) {
  const next = id + moves[dir];
  if ((dir === 0 && id % COLS === COLS - 1) || (dir === 2 && id % COLS === 0)) return -1;
  return next < 0 || next >= CELLS ? -1 : next;
}

function randomSeries(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function createTerrain(level) {
  const random = randomSeries(7751 * level);
  const world = Math.floor((level - 1) / 6);
  const hazards = [
    [8, 9],
    [9, 8, 10],
    [8, 15, 9],
    [10, 9, 8],
    [11, 10, 8],
  ][world];
  const obstacles = new Map();
  // Preserve a straight opening, two escape lanes, and a clear outside path.
  function block(x, y, kind = hazards[Math.floor(random() * hazards.length)]) {
    if (x < 1 || x >= COLS - 1 || y < 1 || y >= ROWS - 1) return;
    if (x <= 14 && y >= 6 && y <= 8) return;
    obstacles.set(idAt(x, y), kind);
  }
  function line(x, y, dx, dy, length) {
    const kind = hazards[Math.floor(random() * hazards.length)];
    for (let i = 0; i < length; i++) block(x + i * dx, y + i * dy, kind);
  }
  const offset = world % 3;
  switch ((level - 1) % 6) {
    case 0:
      [
        [3, 3],
        [8, 4],
        [14, 2],
        [17, 5],
        [16, 10],
        [10, 11],
        [5, 10],
      ].forEach(([x, y], i) => block(x, y, hazards[i % hazards.length]));
      break;
    case 1:
      for (let x = 3 + offset; x < 20; x += 6) {
        line(x, 2, 0, 1, 3);
        line(x + 1, 10, 0, 1, 3);
      }
      break;
    case 2:
      for (let i = 0; i < 4; i++) {
        const x = i % 2 ? 18 : 2,
          y = i < 2 ? 2 : 11;
        line(x, y, i % 2 ? -1 : 1, 0, 4 + offset);
        line(x, y, 0, i < 2 ? 1 : -1, 3);
      }
      break;
    case 3:
      for (let y of [3, 10]) {
        line(3, y, 1, 0, 5 + offset);
        line(12, y, 1, 0, 6 - offset);
      }
      line(17, 5, 0, 1, 4);
      break;
    case 4:
      for (let i = 0; i < 4; i++) {
        line(2 + 4 * i, 2 + i, 1, 0, 3);
        line(4 + 4 * i, 12 - i, 1, 0, 3);
      }
      break;
    case 5:
      for (let x of [3, 10, 17]) {
        line(x, 1, 0, 1, 4);
        line(x, 9, 0, 1, 4);
        line(x - 1, 4, 1, 0, 3);
        line(x - 1, 9, 1, 0, 3);
      }
      break;
  }
  for (let i = 0; i < world * 7; i++)
    block(1 + Math.floor(random() * 19), 1 + Math.floor(random() * 12));

  // Fill any sealed pockets so no fruit or gift can spawn behind a wall.
  const reached = new Set([start]);
  for (const cell of reached) {
    for (let d = 0; d < 4; d++) {
      const next = adjacent(cell, d);
      if (next !== -1 && !obstacles.has(next)) reached.add(next);
    }
  }
  for (let cell = 0; cell < CELLS; cell++) {
    if (!reached.has(cell) && !obstacles.has(cell)) obstacles.set(cell, hazards[0]);
  }
  return obstacles;
}

class Run {
  constructor(level) {
    this.level = level;
    this.world = Math.floor((level - 1) / 6);
    this.target = 5 + Math.floor(level / 3);
    this.obstacles = createTerrain(level);
    this.body = [start, start - 1, start - 2, start - 3, start - 4];
    this.oldTail = this.body.at(-1);
    this.dir = 0;
    this.turns = [];
    this.fruit = 0;
    this.score = 0;
    this.elapsed = 0;
    this.shield = false;
    this.items = new Map([
      [start + 4, 0],
      [idAt(13, 6), 4],
    ]);
    this.place(1, 2, 10, 1, 5);
    this.place(2, 12, 19, 9, 12);
    this.place(5, 3, 8, 9, 12);
  }
  get speed() {
    return Math.max(108, 208 - this.level * 3 - Math.min(this.fruit * 2, 18));
  }
  place(kind, x0 = 1, x1 = 19, y0 = 1, y1 = 12) {
    const free = [];
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const cell = idAt(x, y);
        if (this.body.includes(cell) || this.obstacles.has(cell) || this.items.has(cell)) continue;
        const exits = moves.filter(
          (_, d) => adjacent(cell, d) !== -1 && !this.obstacles.has(adjacent(cell, d)),
        );
        if (exits.length >= 2) free.push(cell);
      }
    if (!free.length) return this.place(kind, 0, 20, 0, 13);
    this.items.set(free[Math.floor(Math.random() * free.length)], kind);
  }
  steer(dir) {
    const current = this.turns.at(-1) ?? this.dir;
    if (this.turns.length < 2 && current % 2 !== dir % 2) this.turns.push(dir);
  }
  step() {
    this.dir = this.turns.shift() ?? this.dir;
    const cell = adjacent(this.body[0], this.dir);
    if (cell === -1) return 'edge';
    const kind = this.items.get(cell);
    const grows = kind < 4;
    if (this.body.slice(0, grows ? undefined : -1).includes(cell)) return 'tail';
    let event = '';
    if (this.obstacles.has(cell)) {
      if (!this.shield) return 'obstacle';
      this.shield = false;
      this.obstacles.delete(cell);
      event = 'break';
    }
    this.oldTail = this.body.at(-1);
    this.body.unshift(cell);
    if (!grows) this.body.pop();
    if (kind === undefined) return event;
    this.items.delete(cell);
    if (grows) {
      this.score += 10;
      this.fruit++;
      if (this.fruit === this.target) return 'win';
      this.place(Math.floor(Math.random() * 4));
      if (this.fruit % 3 === 0 && ![...this.items.values()].includes(4)) this.place(4);
      if (this.fruit % 4 === 0 && ![...this.items.values()].includes(5)) this.place(5);
      return 'fruit';
    }
    if (kind === 5 && !this.shield) {
      this.shield = true;
      this.score += 15;
      return 'shield';
    }
    this.score += 50;
    return 'bonus';
  }
}
if (typeof module !== 'undefined') module.exports = { Run, adjacent, levelCount, CELLS };
