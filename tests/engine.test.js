'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Run, adjacent, levelCount, CELLS } = require('../engine');

test('Every level has distinct terrain, an open start and reachable pickups', () => {
  const layouts = new Set();
  const kinds = new Set();
  for (let n = 1; n <= levelCount; n++) {
    const run = new Run(n);
    layouts.add(JSON.stringify([...run.obstacles.keys()].sort((a, b) => a - b)));
    for (const kind of run.obstacles.values()) kinds.add(kind);
    const reached = new Set([run.body[0]]);
    for (const cell of reached) {
      for (let d = 0; d < 4; d++) {
        const next = adjacent(cell, d);
        if (next !== -1 && !run.obstacles.has(next)) reached.add(next);
      }
    }
    assert.equal(reached.size + run.obstacles.size, CELLS);
    assert.equal(run.items.size, 5);
    for (const cell of run.items.keys()) {
      assert.ok(reached.has(cell));
      assert.ok(!run.body.includes(cell));
    }
    for (let step = 0; step < 3; step++) assert.equal(run.step(), '');
    assert.equal(run.step(), 'fruit');
    assert.equal(run.score, 10);
    assert.equal(run.body.length, 6);
  }
  assert.equal(layouts.size, 30);
  assert.deepEqual(
    [...kinds].sort((a, b) => a - b),
    [8, 9, 10, 11, 15],
  );
});

test('Gifts give points or one shield, which breaks only the first obstacle', () => {
  const run = new Run(1);
  const x = run.body[0];
  run.items = new Map([
    [x + 1, 4],
    [x + 2, 5],
  ]);
  run.obstacles = new Map([
    [x + 3, 9],
    [x + 4, 10],
  ]);
  assert.equal(run.step(), 'bonus');
  assert.equal(run.score, 50);
  assert.equal(run.step(), 'shield');
  assert.equal(run.score, 65);
  assert.equal(run.step(), 'break');
  assert.ok(!run.obstacles.has(x + 3));
  assert.equal(run.step(), 'obstacle');
});

test('Reject reversals, buffer two turns, and detect self and wall collisions', () => {
  const run = new Run(1);
  run.steer(2);
  run.steer(3);
  run.steer(2);
  run.steer(1);
  assert.deepEqual(run.turns, [3, 2]);
  run.step();
  run.step();
  run.steer(1);
  run.body.push(run.body.at(-1) - 1);
  assert.equal(run.step(), 'tail');
  const edge = new Run(1);
  edge.items.clear();
  edge.shield = true;
  for (let i = 0; i < 14; i++) assert.equal(edge.step(), '');
  assert.equal(edge.step(), 'edge');
});

test('All goals trigger the win event only on the last required fruit', () => {
  for (let n = 1; n <= levelCount; n++) {
    const run = new Run(n);
    run.items.clear();
    run.obstacles.clear();
    for (let i = 1; i <= run.target; i++) {
      if (i === 12) run.steer(3);
      const target = adjacent(run.body[0], run.turns[0] ?? run.dir);
      run.items.set(target, 0);
      assert.equal(run.step(), i === run.target ? 'win' : 'fruit');
    }
    assert.equal(run.score, 10 * run.target);
  }
});
