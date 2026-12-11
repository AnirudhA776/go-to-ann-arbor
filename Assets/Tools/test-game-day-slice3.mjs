import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Evaluate pure timeline exports without loading the browser renderer.
function moduleBody(path, names, args = {}, prefix = '') {
  const source = readFileSync(path, 'utf8').replace(/^import .*;\n/gm, '').replace(/^export /gm, '');
  return new Function(...Object.keys(args), `${prefix}\n${source}\nreturn { ${names.join(', ')} };`)(...Object.values(args));
}
const stadium = moduleBody('Web/js/michigan-game-day-stadium.js',
  ['GAME_DAY_PLAYS', 'ALL_LOOP_SECONDS', 'allHourAtSeconds', 'crowdShareAtHour',
    'possessionAtHour', 'scoreAtHour', 'playerPose', 'ballPose']);
const { GAME_DAY_PLAYS, possessionAtHour, scoreAtHour, playerPose, ballPose } = stadium;
const { townTime } = await import('data:text/javascript,' + encodeURIComponent(readFileSync('Web/js/town-clock.js', 'utf8')));
assert.equal(townTime('now', Date.parse('2026-12-10T14:00:00Z')).hour, 9);
assert.equal(townTime('now', Date.parse('2026-07-10T13:00:00Z')).hour, 9);
assert.equal(GAME_DAY_PLAYS.length, 10);
assert.equal(new Set(GAME_DAY_PLAYS.map((p) => p.name)).size, 10);
assert.equal(new Set(GAME_DAY_PLAYS.map((play, index) => {
  const state = { index, phase: 'michigan', action: .75 };
  const ball = ballPose(state);
  return `${ball.x.toFixed(2)},${ball.z.toFixed(2)}`;
})).size, 10, 'every scoring play has a distinct ball route');
assert.equal(stadium.ALL_LOOP_SECONDS, 360);
for (const [seconds, hour] of [[0, 8], [40, 9], [80, 10], [160, 12], [300, 15.5], [320, 16], [359.99, 16.99975], [360, 8], [720, 8]]) {
  assert.ok(Math.abs(stadium.allHourAtSeconds(seconds) - hour) < .001, `ALL ${seconds}s`);
}
for (const [hour, crowd] of [[8, 0], [10, 0], [11, .5], [12, 1], [15.5, 1], [15.75, .5], [16, 0], [17, 0]]) {
  assert.equal(stadium.crowdShareAtHour(hour), crowd);
}
for (let i = 0; i < 10; i++) {
  const at = (fraction) => 12 + (i + fraction) * 3.5 / 10;
  for (const [fraction, down] of [[.02, 1], [.12, 2], [.22, 3]]) {
    const state = possessionAtHour(at(fraction));
    assert.equal(state.index, i); assert.equal(state.phase, 'osu'); assert.equal(state.down, down);
    assert.equal(scoreAtHour(at(fraction)), i * 7);
  }
  assert.equal(possessionAtHour(at(.32)).phase, 'punt');
  const action = possessionAtHour(at(.7));
  assert.equal(action.phase, 'michigan');
  const play = GAME_DAY_PLAYS[i];
  if (play.pass) {
    const flight = { ...action, action: (play.throwAt + play.catchAt) / 2 };
    assert.equal(ballPose(flight).airborne, true);
    const caught = { ...action, action: play.catchAt };
    assert.equal(ballPose(caught).airborne, false);
    assert.deepEqual([ballPose(caught).x, ballPose(caught).z],
      [playerPose(caught, 0, play.runner).x, playerPose(caught, 0, play.runner).z]);
  }
  assert.ok(playerPose(possessionAtHour(at(.879)), 0, play.runner).z >= 45.7,
    'carrier reaches the end zone before the score changes');
  assert.equal(scoreAtHour(at(.879)), i * 7);
  const touchdown = possessionAtHour(at(.881));
  assert.equal(touchdown.phase, 'celebrate');
  assert.ok(playerPose(touchdown, 0, play.runner).z >= 45.7);
  assert.equal(scoreAtHour(at(.881)), (i + 1) * 7);
}
assert.equal(scoreAtHour(15.5), 70);
assert.equal(possessionAtHour(15.5), null);
assert.equal(stadium.crowdShareAtHour(16), 0);

// Exercise the actual quest controller with a light DOM and Three.js stand-in.
class Object3D {
  constructor() {
    this.children = []; this.position = { x: 0, y: 0, z: 0, set: (x, y, z) => Object.assign(this.position, { x, y, z }) };
    this.rotation = { x: 0, y: 0, z: 0, set: (x, y, z) => Object.assign(this.rotation, { x, y, z }) };
    this.matrix = {};
  }
  add(...objects) { for (const obj of objects) { this.children.push(obj); obj.parent = this; } }
  removeFromParent() { if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1); }
  updateMatrix() {}
}
class Mesh extends Object3D { constructor() { super(); this.instanceMatrix = {}; } setMatrixAt() {} }
class Disposable { dispose() {} }
const THREE = { Group: Object3D, Mesh, InstancedMesh: Mesh, Object3D,
  MeshStandardMaterial: Disposable, BoxGeometry: Disposable, ConeGeometry: Disposable,
  CylinderGeometry: Disposable, SphereGeometry: Disposable, TorusGeometry: Disposable };
class Element {
  constructor() { this.handlers = {}; this.classList = { toggle() {} }; this.check = { textContent: '' }; this.hidden = false; this.dataset = {}; }
  addEventListener(type, handler) { this.handlers[type] = handler; }
  removeEventListener(type) { delete this.handlers[type]; }
  click(type = 'click') { this.handlers[type]?.(); }
  setAttribute() {}
  focus() {}
  querySelector() { return this.check; }
}
const ids = ['game-day-hud', 'game-day-phase', 'game-day-scoreboard', 'game-day-score-status',
  'game-day-score', 'game-day-play', 'game-day-count', 'game-day-next', 'game-day-preview',
  'game-day-reset', 'game-day-reset-confirm', 'game-day-reset-yes', 'game-day-reset-cancel'];
const elements = Object.fromEntries(ids.map((id) => [id, new Element()]));
const rows = Object.fromEntries(['pioneer', 'golf', 'burns'].map((id) => [id, new Element()]));
const document = { getElementById: (id) => elements[id], querySelector: (selector) => rows[selector.match(/"(.*?)"/)[1]] };
const saved = new Map();
let now = 0, elapsed = 0, autoHour = 8, resetCalls = 0;
const stadiumUpdates = [];
const game = moduleBody('Web/js/michigan-game-day.js',
  ['createMichiganGameDay', 'gameDayPhase', 'gameDayPreviewHour'],
  { THREE, load: (key) => saved.get(key), save: (key, value) => saved.set(key, value),
    townTime: () => ({ hour: autoHour }),
    createMichiganGameDayStadium: () => ({ update: (...args) => stadiumUpdates.push(args), dispose() {} }),
    scoreAtHour, allHourAtSeconds: stadium.allHourAtSeconds,
    playAtHour: possessionAtHour, GAME_DAY_PLAYS, document,
    Date: { now: () => now }, performance: { now: () => elapsed } });
const mainSource = readFileSync('Web/js/main.js', 'utf8');
assert.match(mainSource, /createMichiganGameDay\(\{/);
assert.match(mainSource, /gameDay\.update\(\)/);
assert.match(mainSource, /gameDay\.dispose\(\)/);
assert.equal(game.gameDayPhase(8.99), 'upcoming');
assert.equal(game.gameDayPhase(9), 'pregame');
assert.equal(game.gameDayPhase(12), 'live');
assert.equal(game.gameDayPhase(15.5), 'final');
assert.equal(game.gameDayPreviewHour('auto', 0, 10.25), 10.25);
const scene = new Object3D();
const player = { position: { x: 0, y: 0, z: 0 } };
const controller = game.createMichiganGameDay({ scene, groundHeight: () => 0,
  getPlayer: () => player, getPerson: () => null, onResetReward: () => { resetCalls++; } });
assert.equal(elements['game-day-hud'].dataset.phase, 'upcoming');
for (const [hour, phase] of [[9, 'pregame'], [10, 'pregame'], [12, 'live'], [15.5, 'final'], [16, 'final']]) {
  autoHour = hour; now += 60000; controller.update();
  assert.equal(elements['game-day-hud'].dataset.phase, phase, `Auto ${hour}`);
  assert.equal(stadiumUpdates.at(-1)[0], hour);
  assert.equal(scene.children[0].visible, phase === 'pregame', `tailgates at ${hour}`);
}
assert.equal(stadiumUpdates.at(-1)[2], false);
const preview = elements['game-day-preview']; preview.value = 'all'; elapsed = 100000; preview.click('change'); controller.update();
assert.equal(stadiumUpdates.at(-1)[0], 8);
assert.equal(elements['game-day-reset'].hidden, false);
elapsed += 60000; // 09:30 in the six-minute ALL loop
for (const [x, z] of [[-192, 1758], [425.2, 1829.4], [1785, 1588]]) {
  player.position = { x, y: 0, z }; controller.update();
}
assert.equal(saved.get('michiganGameDay').visited.length, 3);
elapsed += 300000; controller.update(); // wrap to 08:00; visits persist
assert.equal(saved.get('michiganGameDay').visited.length, 3);
assert.equal(stadiumUpdates.at(-1)[0], 8);
elements['game-day-reset'].click(); elements['game-day-reset-yes'].click();
assert.deepEqual(saved.get('michiganGameDay').visited, []);
assert.equal(saved.get('michiganGameDay').unlocked, false);
assert.equal(resetCalls, 1);
preview.value = 'final'; preview.click('change'); controller.update();
assert.equal(stadiumUpdates.at(-1)[0], 16);
assert.equal(stadiumUpdates.at(-1)[2], true);
assert.equal(elements['game-day-reset'].hidden, true);
controller.dispose();
console.log('Game Day timing, scoring, animation, quest integration passed');
