'use strict';

const $ = (selector) => document.querySelector(selector);
const icons = {
  play: '<path fill="currentColor" stroke="none" d="M5 4.5C5 2.5 7.1 1.6 8.7 2.6l12.1 7.5c1.5.9 1.5 2.9 0 3.8L8.7 21.4C7.1 22.4 5 21.5 5 19.5Z"/>',
  skip: '<path fill="currentColor" d="M4 5Q4 3 6 4L17 11Q18.5 12 17 13L6 20Q4 21 4 19Z"/><path d="M20 4v16" stroke-width="3"/>',
  levels: '<path d="M2 5.5 8.5 3l7 2.5L22 3v15.5L15.5 21l-7-2.5L2 21zM8.5 3v15.5m7-13V21"/>',
  trophy:
    '<path d="M6 3h12v5c0 4-2.6 7-6 7S6 12 6 8zM6 5H2c0 5 1.5 7 5 7m11-7h4c0 5-1.5 7-5 7m-5 3v4m-4 2h8m-6 0 2-2 2 2"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/>',
  muted: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  settings:
    '<path d="m9.4 4 .5-2h4.2l.5 2 2.2 1.3 2-.5 2.1 3.6-1.5 1.6v3.7l1.5 1.7-2.1 3.6-2-.5-2.2 1.3-.5 2.2H9.9l-.5-2.2-2.2-1.3-2 .5-2.1-3.6 1.5-1.7V10L3.1 8.4l2.1-3.6 2 .5Z"/><circle cx="12" cy="12" r="3.5"/>',
  expand:
    '<path d="M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5m0 6v5a1 1 0 0 1-1 1h-5m-6 0H4a1 1 0 0 1-1-1v-5"/>',
  shrink: '<path d="M9 3v6H3m12-6v6h6m0 6h-6v6m-6 0v-6H3"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.4 9a2.7 2.7 0 1 1 4.1 2.4c-1 .6-1.5 1-1.5 2M12 16.6v.2" stroke-width="2.1"/>',
  home: '<path d="M3 10 12 2l9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  close: '<path d="M6 6l12 12M6 18 18 6"/>',
  left: '<path d="m14.5 6-6 6 6 6"/>',
  right: '<path d="m9.5 6 6 6-6 6"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>',
  check: '<path d="m4 12 5 5L20 6" stroke-width="3"/>',
};
function icon(name) {
  return (
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    icons[name] +
    '</svg>'
  );
}
document
  .querySelectorAll('[data-icon]')
  .forEach((b) => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)));
const random = randomSeries(103);
for (let i = 0; i < 42; i++) {
  const dot = document.createElement('i');
  dot.style.cssText =
    'left:' +
    random() * 100 +
    '%;top:' +
    random() * 100 +
    '%;--t:' +
    (4 + random() * 6) +
    's;--delay:-' +
    random() * 13 +
    's;--d:' +
    (1 + random() * 2.5) +
    'px';
  $('#motes').append(dot);
}

const panel = $('#panel');
let run,
  state = 'home',
  view = '',
  chapter = 0,
  historyPage = 0;
let lastFrame = 0,
  fraction = 1,
  noticeTimer,
  toastTimer;
let data = { unlocked: 1, records: {}, runs: [], prefs: {} };
let persistent = true;
try {
  data = JSON.parse(localStorage.getItem('wenzia.v1')) || data;
} catch {
  persistent = false;
}
Object.assign(sound, data.prefs);
function save() {
  const { music, effects, muted, enabled, index } = sound;
  data.prefs = { music, effects, muted, enabled, index };
  try {
    localStorage.setItem('wenzia.v1', JSON.stringify(data));
  } catch {
    persistent = false;
  }
}
function record(result) {
  if (!run || run.logged || !run.elapsed) return;
  run.logged = true;
  const { level, score, fruit, elapsed } = run;
  const best = (data.records[level] ||= { score: 0, time: 0 });
  best.score = Math.max(score, best.score);
  if (result === 'Cleared') {
    if (!best.time || elapsed < best.time) best.time = elapsed;
    data.unlocked = Math.min(levelCount, Math.max(data.unlocked, level + 1));
  }
  data.runs.unshift({ level, score, fruit, elapsed, result, date: Date.now() });
  save();
}
const seconds = (ms) => (ms / 1000).toFixed(1) + 's';
function updateSound() {
  sound.update();
  document.querySelectorAll('.sound').forEach((btn) => {
    btn.innerHTML = icon(sound.muted ? 'muted' : 'sound');
    btn.title = sound.muted ? 'Unmute sound' : 'Mute sound';
    btn.setAttribute('aria-label', btn.title);
  });
  const active = sound.ctx && sound.enabled && !sound.muted && sound.music;
  $('#song').classList.toggle('playing', !!active);
  $('#track').textContent = songs[sound.index].title;
  $('#song').title = active ? 'Pause music' : 'Play music';
  $('#song').setAttribute('aria-label', $('#song').title);
}
updateSound();
function fullIcon() {
  const full = $('.full');
  full.hidden = !document.fullscreenEnabled;
  full.innerHTML = icon(document.fullscreenElement ? 'shrink' : 'expand');
  full.title = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
  full.setAttribute('aria-label', full.title);
}
fullIcon();
document.addEventListener('fullscreenchange', fullIcon);
function toast(text) {
  clearTimeout(toastTimer);
  $('#toast').textContent = text;
  toastTimer = setTimeout(() => ($('#toast').textContent = ''), 2400);
}

function show(name, title, body, close = true) {
  view = name;
  panel.innerHTML =
    (close
      ? '<button class="glass circle close" data-action="close" aria-label="Close">' +
        icon('close') +
        '</button>'
      : '') +
    '<h2 id="heading">' +
    title +
    '</h2>' +
    body;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
function hide() {
  panel.close();
  view = '';
}
function button(action, text, primary = false) {
  return (
    '<button class="glass ' +
    (primary ? 'primary' : '') +
    '" data-action="' +
    action +
    '">' +
    text +
    '</button>'
  );
}
function settings() {
  show(
    'settings',
    'Settings',
    `
    <label class="row">Music<input type="range" min="0" max="100" data-setting="music" value="${sound.enabled ? sound.music : 0}"></label>
    <label class="row">Sound effects<input type="range" min="0" max="100" data-setting="effects" value="${sound.effects}"></label>
    <label class="row">Mute all<input type="checkbox" data-setting="muted" ${sound.muted ? 'checked' : ''}></label>
    <div class="row">Track<button data-action="skip" class="fine">${songs[sound.index].title} ${icon('skip')}</button></div>
    <p class="credit">Wenzia by <b>Wyzuk</b></p>`,
  );
}
panel.addEventListener('input', (e) => {
  const input = e.target,
    key = input.dataset.setting;
  if (!key) return;
  sound[key] = key === 'muted' ? input.checked : Number(input.value);
  if (key === 'music') sound.enabled = true;
  updateSound();
  save();
});
panel.addEventListener('change', (e) => {
  if (e.target.dataset.setting === 'effects') sound.cue('fruit');
});
function help() {
  show(
    'help',
    'How to play',
    `
    <p>Steer with the arrow keys, WASD or swipes. Press Space to pause.</p>
    ${[
      [0, 'Eat fruit to grow. Reach the fruit goal to unlock the next level.'],
      [4, 'Grab red gifts for 50 bonus points.'],
      [5, 'Blue gifts shield you from one obstacle. A spare shield earns 50 points.'],
      [8, 'Avoid rocks, stumps, thorns and crabs. The edge and your own tail are always deadly.'],
    ]
      .map(
        ([i, text]) =>
          '<div class="help-row"><i class="item" style="background-position:' +
          ((i % 4) * 100) / 3 +
          '% ' +
          (Math.floor(i / 4) * 100) / 3 +
          '%"></i>' +
          text +
          '</div>',
      )
      .join('')}
    <div class="actions">${button('play', 'Play', true)}</div>`,
  );
}
function levels() {
  let tiles = '';
  for (let i = chapter * 6 + 1; i <= chapter * 6 + 6; i++) {
    const locked = i > data.unlocked,
      cleared = data.records[i]?.time;
    const status = locked ? icon('lock') : cleared ? icon('check') : icon('play');
    tiles +=
      '<button class="glass ' +
      (i === data.unlocked ? 'current' : '') +
      '" data-level="' +
      i +
      '" aria-label="Level ' +
      i +
      (cleared ? ', cleared' : '') +
      '" ' +
      (locked ? 'disabled' : '') +
      '>' +
      i +
      status +
      '</button>';
  }
  show(
    'levels',
    'Levels',
    `
    <div class="chapter">
      <button class="glass circle" aria-label="Previous world" data-action="previous" ${chapter === 0 ? 'disabled' : ''}>${icon('left')}</button>
      <strong>${worlds[chapter]}<br><small>World ${chapter + 1} of ${worlds.length}</small></strong>
      <button class="glass circle" aria-label="Next world" data-action="next" ${chapter === worlds.length - 1 ? 'disabled' : ''}>${icon('right')}</button>
    </div>
    <div class="level-grid">${tiles}</div>
    <small>Clear each level to unlock the next.</small>`,
  );
}
function records(tab = 'history') {
  const stats = Object.values(data.records);
  const highest = Math.max(0, ...stats.map((r) => r.score));
  const recent = tab === 'history';
  let rows = '';
  if (recent) {
    for (const r of data.runs.slice(historyPage * 10, historyPage * 10 + 10)) {
      rows +=
        '<div class="row"><span>Level ' +
        r.level +
        ' · ' +
        r.result +
        '<br><small>' +
        new Date(r.date).toLocaleDateString() +
        '</small></span><small>' +
        seconds(r.elapsed) +
        '</small><b>' +
        r.score +
        ' pts</b></div>';
    }
  } else {
    for (const [level, r] of Object.entries(data.records)) {
      rows +=
        '<div class="row"><span>Level ' +
        level +
        '</span><small>' +
        (r.time ? seconds(r.time) : 'In progress') +
        '</small><b>' +
        r.score +
        ' pts</b></div>';
    }
  }
  show(
    'records',
    'Records',
    `
    <div class="summary"><small>High score<b>${highest}</b></small><small>Cleared<b>${stats.filter((r) => r.time).length}/30</b></small><small>Runs<b>${data.runs.length}</b></small></div>
    <div class="tabs"><button data-action="history" class="${recent ? 'selected' : ''}">Run history</button><button data-action="best" class="${!recent ? 'selected' : ''}">Level bests</button></div>
    <div class="history">${rows || '<p>Play your first level to set a record.</p>'}</div>
    ${recent && data.runs.length > 10 ? '<div class="chapter"><button data-action="newer" ' + (historyPage === 0 ? 'disabled' : '') + '>Newer</button><small>Page ' + (historyPage + 1) + '</small><button data-action="older" ' + ((historyPage + 1) * 10 >= data.runs.length ? 'disabled' : '') + '>Older</button></div>' : ''}
    <p class="fine">${persistent ? 'Records are saved in this browser.' : 'Storage unavailable. Records only last this session.'}</p>`,
  );
}
function updateHud() {
  $('#world').textContent = worlds[run.world];
  $('#level').textContent = 'Level ' + run.level;
  $('#score').textContent = run.score;
  $('#goal').textContent = run.fruit + ' / ' + run.target;
  const touch = rotated || matchMedia('(pointer:coarse)').matches;
  $('#guide').textContent =
    state === 'ready'
      ? touch
        ? rotated
          ? 'Swipe or tap an arrow to start'
          : 'Swipe to start'
        : 'Use arrows or WASD to start'
      : run.shield
        ? 'Shield active · One obstacle protected'
        : touch
          ? 'Swipe to turn'
          : 'Arrows or WASD to steer · Space to pause';
}
function loadLevel(level) {
  hide();
  $('#home').hidden = true;
  $('#game').hidden = false;
  document.body.classList.add('ingame');
  run = new Run(level);
  state = 'ready';
  fraction = 1;
  $('#notice').textContent = '';
  drawTerrain(run);
  updateHud();
  render(run, 1, 0);
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}
function home() {
  record('Left');
  hide();
  state = 'home';
  run = null;
  $('#home').hidden = false;
  $('#game').hidden = true;
  document.body.classList.remove('ingame');
}
function pause() {
  if (!['ready', 'running'].includes(state)) return;
  state = 'paused';
  show(
    'pause',
    'Paused',
    '<p>Level ' +
      run.level +
      ' · ' +
      worlds[run.world] +
      '</p><div class="actions">' +
      button('resume', 'Resume', true) +
      button('retry', 'Restart level') +
      button('home', 'Main menu') +
      '</div>',
  );
}
function resume() {
  hide();
  state = run.elapsed ? 'running' : 'ready';
  lastFrame = performance.now();
}
function finish(reason) {
  const won = reason === 'win';
  state = 'over';
  record(won ? 'Cleared' : 'Lost');
  sound.cue(won ? 'win' : 'lose');
  const final = won && run.level === levelCount;
  const message = won
    ? final
      ? 'All 30 levels cleared!'
      : 'Level ' + (run.level + 1) + ' unlocked.'
    : {
        obstacle: 'You hit an obstacle.',
        tail: 'You ran into your tail.',
        edge: 'You reached the edge.',
      }[reason];
  const primary =
    won && !final
      ? button('advance', 'Next level', true)
      : button('retry', won ? 'Play again' : 'Try again', true);
  show(
    'result',
    won ? (final ? 'Adventure complete' : 'Level cleared') : 'Game over',
    `
    <p>Level ${run.level} · ${message}</p>
    <div class="summary"><small>Score<b>${run.score}</b></small><small>Fruit<b>${run.fruit}/${run.target}</b></small><small>Time<b>${seconds(run.elapsed)}</b></small></div>
    <div class="actions">${primary}${button('home', 'Main menu')}</div>`,
    false,
  );
}
function dismiss() {
  if (view === 'pause') resume();
  else if (view === 'result') home();
  else hide();
}
panel.addEventListener('cancel', (e) => {
  e.preventDefault();
  dismiss();
});
panel.addEventListener('click', (e) => {
  const box = panel.getBoundingClientRect();
  if (
    e.target === panel &&
    (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
  )
    dismiss();
});
const actions = {
  play: () => loadLevel(data.unlocked),
  home,
  close: dismiss,
  pause,
  resume,
  help,
  settings,
  retry: () => {
    record('Restarted');
    loadLevel(run.level);
  },
  advance: () => loadLevel(run.level + 1),
  levels: () => {
    chapter = Math.floor((data.unlocked - 1) / 6);
    levels();
  },
  next: () => {
    chapter++;
    levels();
  },
  previous: () => {
    chapter--;
    levels();
  },
  records: () => {
    historyPage = 0;
    records();
  },
  history: () => records(),
  best: () => records('best'),
  older: () => {
    historyPage++;
    records();
  },
  newer: () => {
    historyPage--;
    records();
  },
  sound: () => {
    sound.muted = !sound.muted;
    updateSound();
    save();
  },
  music: () => {
    sound.enabled = !$('#song').classList.contains('playing');
    if (sound.enabled) {
      sound.muted = false;
      sound.music ||= 55;
    }
    updateSound();
    save();
  },
  skip: () => {
    sound.index = (sound.index + 1) % songs.length;
    if (view !== 'settings') {
      sound.enabled = true;
      sound.music ||= 55;
      sound.muted = false;
    }
    sound.restart();
    updateSound();
    save();
    if (view === 'settings') settings();
  },
  fullscreen: async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      toast('Full screen unavailable');
    }
  },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  sound.start();
  if (b.dataset.dir !== undefined) return steer(+b.dataset.dir);
  if (b.dataset.level) loadLevel(+b.dataset.level);
  else if (b.dataset.action) actions[b.dataset.action]();
  if (!['skip', 'music', 'sound'].includes(b.dataset.action)) sound.cue('click');
  updateSound();
});
function steer(direction) {
  if (state !== 'ready' && state !== 'running') return;
  const dir = (direction + (rotated ? 3 : 0)) % 4;
  if (state === 'ready') {
    if (dir === 2) return;
    state = 'running';
    fraction = 0;
    lastFrame = performance.now();
    // Start the first move immediately, then interpolate toward its destination.
    run.steer(dir);
    run.step();
    updateHud();
  } else run.steer(dir);
}
const keyMap = { arrowright: 0, d: 0, arrowdown: 1, s: 1, arrowleft: 2, a: 2, arrowup: 3, w: 3 };
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const key = e.key.toLowerCase();
  if (panel.open) {
    if (view === 'pause' && key === ' ' && !e.repeat) {
      e.preventDefault();
      resume();
    }
    return;
  }
  if (state === 'home') {
    if ((key === ' ' || key === 'enter') && document.activeElement === document.body) {
      e.preventDefault();
      $('#play').click();
    }
    return;
  }
  if (keyMap[key] !== undefined || [' ', 'escape', 'p'].includes(key)) {
    e.preventDefault();
    if (e.repeat) return;
    if (keyMap[key] !== undefined) steer(keyMap[key]);
    else pause();
  }
});
let pointer = null;
$('#frame').addEventListener('pointerdown', (e) => {
  pointer = [e.clientX, e.clientY];
  $('#frame').setPointerCapture(e.pointerId);
});
$('#frame').addEventListener('pointermove', (e) => {
  if (!pointer) return;
  const dx = e.clientX - pointer[0],
    dy = e.clientY - pointer[1];
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
  steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3);
  pointer = [e.clientX, e.clientY];
});
$('#frame').addEventListener('lostpointercapture', () => (pointer = null));
function refreshBoard() {
  if (!run) return;
  drawTerrain(run);
  updateHud();
  render(run, fraction, performance.now());
}
portrait.addEventListener('change', () => {
  if (state === 'running') pause();
  refreshBoard();
});
for (const img of [moss, atlas]) img.addEventListener('load', refreshBoard);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'running') pause();
  sound.update();
});
window.addEventListener('blur', () => {
  if (state === 'running') pause();
});
const notices = { shield: 'Shield active  +15', break: 'Shield used', bonus: 'Gift  +50' };
function frame(t) {
  requestAnimationFrame(frame);
  if (state === 'running') {
    const delta = Math.min(100, Math.max(0, t - lastFrame));
    lastFrame = t;
    fraction += delta / run.speed;
    run.elapsed += delta;
    if (fraction >= 1) {
      fraction -= 1;
      const event = run.step();
      if (event) {
        updateHud();
        if (['win', 'edge', 'tail', 'obstacle'].includes(event)) {
          render(run, 1, t);
          finish(event);
          return;
        }
        if (event === 'break') drawTerrain(run);
        if (notices[event]) {
          clearTimeout(noticeTimer);
          $('#notice').textContent = notices[event];
          noticeTimer = setTimeout(() => ($('#notice').textContent = ''), 1050);
        }
        sound.cue(event);
      }
    }
    render(run, fraction, t);
  } else if (state === 'ready' && t - lastFrame > 50) {
    lastFrame = t;
    render(run, 1, t);
  }
}
requestAnimationFrame(frame);
