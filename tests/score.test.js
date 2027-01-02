import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import config from '../src/config.js';
import { createInitialState, currentScores, endTurn, resolveMove, scoreMove } from '../src/rules.js';
import { startScoreCues, stepScoreCues } from '../src/input.js';

const original = structuredClone(config);
afterEach(() => Object.assign(config, structuredClone(original)));

const deepFreeze = (o) => {
  if (o && typeof o === 'object') { Object.values(o).forEach(deepFreeze); Object.freeze(o); }
  return o;
};

function play(turn, ships, move, scores) {
  const before = deepFreeze({ turn, ships, ...(scores ? { scores } : {}) });
  const after = deepFreeze(resolveMove(before, move));
  return { before, after, scores: scoreMove(before, after) };
}

const KILL = [{ x: 200, y: 480, heading: 0, alive: true }, { x: 300, y: 490, heading: 180, alive: true }];
const WALL = [{ x: 1200, y: 480, heading: 0, alive: true }, { x: 600, y: 200, heading: 180, alive: true }];
const HIT_THEN_WALL = [{ x: 1150, y: 480, heading: 0, alive: true }, { x: 1220, y: 480, heading: 180, alive: true }];
const full = () => ({ distance: config.maxMove, angle: 0 });

test('createInitialState starts both scores at config.scoreStart (0)', () => {
  assert.equal(config.scoreStart, 0);
  assert.deepEqual(createInitialState().scores, [0, 0]);
});

test('a kill gives the mover +1 and leaves the other score alone', () => {
  const { after, scores } = play(0, KILL, full(), [3, 5]);
  assert.equal(after.ships[1].alive, false, 'resolveMove destroys the enemy');
  assert.deepEqual(scores, [3 + config.scoreKill, 5]);
  assert.equal(config.scoreKill, 1);
});

test('a wall death gives the mover -2', () => {
  const { after, scores } = play(0, WALL, full(), [0, 0]);
  assert.equal(after.ships[0].alive, false);
  assert.equal(after.ships[1].alive, true);
  assert.deepEqual(scores, [-2, 0]);
  assert.equal(config.scoreWall, -2);
});

test('hit-then-wall gives the mover -1 in total and leaves the other score unchanged', () => {
  const { after, scores } = play(0, HIT_THEN_WALL, full(), [4, 7]);
  assert.equal(after.ships[0].alive, false);
  assert.equal(after.ships[1].alive, false);
  assert.deepEqual(scores, [3, 7]);
});

test('a plain move changes nothing', () => {
  const { scores } = play(0, KILL, { distance: 10, angle: 270 }, [2, 1]);
  assert.deepEqual(scores, [2, 1]);
});

test('a kill by player 2 changes only player 2\'s score', () => {
  const ships = [{ x: 200, y: 480, heading: 0, alive: true }, { x: 300, y: 490, heading: 180, alive: true }];
  const { after, scores } = play(1, ships, { distance: config.maxMove, angle: 180 }, [0, 0]);
  assert.equal(after.ships[0].alive, false);
  assert.deepEqual(scores, [0, 1]);
});

test('a wall death at 0 gives -2 and a second one gives -4 (no clamping at 0)', () => {
  const first = play(0, WALL, full(), [0, 0]).scores;
  assert.deepEqual(first, [-2, 0]);
  const second = play(0, WALL, full(), first).scores;
  assert.deepEqual(second, [-4, 0]);
});

test('a refused move over maxMove changes nothing', () => {
  const { before, after, scores } = play(0, WALL, { distance: config.maxMove + 1, angle: 0 }, [1, 1]);
  assert.equal(after, before, 'resolveMove refuses the move');
  assert.deepEqual(scores, [1, 1]);
});

test('sweeping a spawn-protected enemy scores nothing (T-006)', () => {
  const spawn = config.spawns[1];
  const mover = { x: spawn.x - 90, y: spawn.y, heading: 0, alive: true };
  const enemy = { ...spawn, alive: true, unmovedSinceSpawn: true };
  const move = { distance: 100, angle: 0 };
  const protectedRun = play(0, [mover, enemy], move, [0, 0]);
  assert.equal(protectedRun.after.ships[1].alive, true, 'protected enemy survives');
  assert.equal(protectedRun.after.ships[0].alive, true, 'mover stays inside the map');
  assert.deepEqual(protectedRun.scores, [0, 0]);
  const open = play(0, [mover, { ...enemy, unmovedSinceSpawn: false }], move, [0, 0]);
  assert.deepEqual(open.scores, [1, 0]);
});

test('a state without scores starts from [0, 0]', () => {
  assert.deepEqual(currentScores(deepFreeze({ turn: 0, ships: KILL })), [0, 0]);
  assert.deepEqual(play(0, KILL, full()).scores, [1, 0]);
  assert.deepEqual(play(0, WALL, full()).scores, [-2, 0]);
});

test('points overridden in config are used, read at call time', () => {
  config.scoreStart = 10;
  config.scoreKill = 5;
  config.scoreWall = -7;
  assert.deepEqual(createInitialState().scores, [10, 10]);
  assert.deepEqual(play(0, KILL, full()).scores, [15, 10]);
  assert.deepEqual(play(0, WALL, full()).scores, [3, 10]);
  assert.deepEqual(play(0, HIT_THEN_WALL, full(), [0, 0]).scores, [-2, 0]);
});

test('scoreMove never mutates its inputs and returns a new array', () => {
  const { before, scores } = play(0, KILL, full(), [0, 0]);
  assert.notEqual(scores, before.scores);
  assert.deepEqual(before.scores, [0, 0]);
});

test('endTurn keeps scores unchanged', () => {
  const { after, scores } = play(0, HIT_THEN_WALL, full(), [0, 0]);
  const ended = endTurn(deepFreeze({ ...after, scores }));
  assert.deepEqual(ended.scores, [-1, 0]);
  assert.equal(ended.turn, 1);
});

const WALL_P2 = [{ x: 600, y: 200, heading: 0, alive: true }, { x: 80, y: 480, heading: 180, alive: true }];
const HIT_THEN_WALL_P2 = [{ x: 60, y: 480, heading: 0, alive: true }, { x: 130, y: 480, heading: 180, alive: true }];
const CUES = [
  { name: 'kill by player 1', turn: 0, ships: KILL, values: [1] },
  { name: 'kill by player 2', turn: 1, ships: KILL, values: [1] },
  { name: 'wall death of player 1', turn: 0, ships: WALL, values: [-2] },
  { name: 'wall death of player 2', turn: 1, ships: WALL_P2, values: [-2] },
  { name: 'hit-then-wall by player 1', turn: 0, ships: HIT_THEN_WALL, values: [1, -2] },
  { name: 'hit-then-wall by player 2', turn: 1, ships: HIT_THEN_WALL_P2, values: [1, -2] },
];
const ended = ({ turn, ships }) => play(turn, ships, { distance: config.maxMove, angle: turn === 0 ? 0 : 180 }, [0, 0]);

for (const c of CUES) {
  test(`score cue start: ${c.name} gives [${c.values}], the same total as scoreMove`, () => {
    const { after, scores } = ended(c);
    const { scoreCues } = startScoreCues(after);
    assert.deepEqual(scoreCues, [{ ship: c.turn, values: c.values, elapsed: 0 }]);
    assert.equal(scoreCues[0].values.reduce((a, b) => a + b), scores[c.turn]);
  });

  test(`score cue end: ${c.name}, there at scoreCueMs - 1 and gone at scoreCueMs`, () => {
    const late = stepScoreCues(deepFreeze(startScoreCues(ended(c).after)), config.scoreCueMs - 1);
    assert.deepEqual(late.scoreCues, [{ ship: c.turn, values: c.values, elapsed: config.scoreCueMs - 1 }]);
    assert.deepEqual(stepScoreCues(deepFreeze(late), 1).scoreCues, []);
  });
}

test('no score cue after a plain move or a sweep of a spawn-protected enemy; a running cue is left alone', () => {
  const spawn = config.spawns[1];
  const sweep = [{ x: spawn.x - 90, y: spawn.y, heading: 0, alive: true }, { ...spawn, alive: true, unmovedSinceSpawn: true }];
  const scoreCues = [{ ship: 0, values: [1], elapsed: 700 }];
  for (const [ships, move] of [[KILL, { distance: 10, angle: 270 }], [sweep, { distance: 100, angle: 0 }]]) {
    const { after } = play(0, ships, move, [0, 0]);
    assert.equal(startScoreCues(after), after);
    assert.deepEqual(startScoreCues({ ...after, scoreCues }).scoreCues, scoreCues);
  }
});

test('a second score cue replaces the same player\'s old one at elapsed 0 and keeps the other player\'s', () => {
  const other = { ship: 1, values: [1], elapsed: 300 };
  const running = [{ ship: 0, values: [1], elapsed: 900 }, other];
  const state = deepFreeze({ ...ended(CUES[2]).after, scoreCues: running });
  const copy = structuredClone(state);
  const next = startScoreCues(state);
  assert.deepEqual(next.scoreCues, [other, { ship: 0, values: [-2], elapsed: 0 }]);
  assert.deepEqual(stepScoreCues(deepFreeze(next), 50).scoreCues.map((c) => c.elapsed), [350, 50]);
  assert.deepEqual(state, copy, 'state unchanged');
});

test('score cues read points and time from config at call time; no cue or no time returns the same state', () => {
  Object.assign(config, { scoreKill: 5, scoreWall: -7, scoreCueMs: 40 });
  const state = deepFreeze(startScoreCues(ended(CUES[4]).after));
  assert.deepEqual(state.scoreCues[0].values, [5, -7]);
  assert.equal(stepScoreCues(state, 39).scoreCues.length, 1);
  assert.equal(stepScoreCues(state, 40).scoreCues.length, 0);
  assert.equal(stepScoreCues(state, 0), state);
  const none = deepFreeze(createInitialState());
  assert.equal(stepScoreCues(none, 10), none);
});
