import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE = readFileSync(join(ROOT, 'agent-team', 'tasks', '_TEMPLATE.md'), 'utf8').replace(/\r\n/g, '\n');
const LINES = TEMPLATE.split('\n');
const SECTION = '## Done when';
const FIXED = '- [ ] [Only if the task saves program output: name the kinds of text a saved line must not hold (a machine path, a user name, a process id, a temp-dir path), never single characters such as a slash or a backslash; text the program prints the same on every machine (its usage line, fixed error lines) is exempt and is saved unchanged]';
const TICK = '`';
const OLD_FORMS = [['backtick, slash, backtick', TICK + '/' + TICK], ['backtick, backslash, backtick', TICK + '\\' + TICK]];
const ANCHOR = '- [ ] [Observable check 2]';

const count = (lines) => lines.filter((line) => line === FIXED).length;

test('the Done when section holds the fixed-text line once, as a whole line', () => {
  const start = LINES.indexOf(SECTION);
  assert.ok(start >= 0, `${SECTION} is missing`);
  const rest = LINES.slice(start + 1);
  const next = rest.findIndex((line) => line.startsWith('## '));
  const section = next >= 0 ? rest.slice(0, next) : rest;
  assert.equal(count(section), 1);
});

test('the template holds no backticked lone slash or backslash', () => {
  assert.deepEqual(OLD_FORMS.filter(([, form]) => TEMPLATE.includes(form)).map(([name]) => name), []);
});

test('the whole template holds the fixed-text line exactly once', () => {
  assert.equal(count(LINES), 1);
});

test('the fixed-text line comes directly after the Observable check 2 line, which the template holds once', () => {
  assert.equal(LINES.filter((line) => line === ANCHOR).length, 1);
  assert.equal(LINES[LINES.indexOf(ANCHOR) + 1], FIXED);
});
