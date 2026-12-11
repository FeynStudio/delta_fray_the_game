import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE = readFileSync(join(ROOT, 'agent-team', 'tasks', '_TEMPLATE.md'), 'utf8').replace(/\r\n/g, '\n');
const LINES = TEMPLATE.split('\n');
const HEADING = '## Out of scope';
const FIXED = '- [Only if the task adds, renames or removes a child_process call in scripts/ or tests/: the pinned call list in protected tests/child-process.test.js changes too and only the human edits it; name the exact list entry (file and function name) and put the human\'s edit in a "For the human (before an owner starts)" section of the brief]';

const countFixed = (lines) => lines.filter((line) => line === FIXED).length;

test('the Out of scope section holds the child-process line exactly once', () => {
  const start = LINES.indexOf(HEADING);
  assert.ok(start >= 0, `${HEADING} must exist`);
  const rest = LINES.slice(start + 1);
  const next = rest.findIndex((line) => line.startsWith('## '));
  const section = next >= 0 ? rest.slice(0, next) : rest;
  assert.equal(countFixed(section), 1);
});

test('the whole template holds the child-process line exactly once', () => {
  assert.equal(countFixed(LINES), 1);
});
