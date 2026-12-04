import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE = readFileSync(join(ROOT, 'agent-team', 'tasks', '_TEMPLATE.md'), 'utf8').replace(/\r\n/g, '\n');
const LINES = TEMPLATE.split('\n');
const SECTION = '## Commands the owner runs';
const NEXT = '## Finish line';
const HEADINGS = [
  '## Goal', '## Context', '## Done when', '## Out of scope', SECTION, NEXT,
  '## Allowed', '## Not allowed', '## Stop rule', '## Decisions', '## Handoff', '## Review',
];
const FORMS = [
  '`cd <your worktree path> && ./scripts/verify.sh ...`',
  '`cd <your worktree path> && ./scripts/guards.sh`',
  '`git -C <your worktree path> <command>`',
  '`git worktree add ../.worktrees/<product>/<name> ...`',
  '`git worktree remove ../.worktrees/<product>/<name>`',
];
const RULE = 'No pipe, no `;`, no redirection and no `echo`: verify.sh writes its own log, and any other output goes into an evidence file with the Write tool.';
const PREFIX = 'cd <your worktree path> ';
const AND = '&&';
const FOLLOWERS = [' ./scripts/verify.sh', ' ./scripts/guards.sh', ' `'];
const NAMED = ['the only `', '` allowed'];

const lineOf = (index) => TEMPLATE.slice(0, index).split('\n').length;

test('the template has each of the twelve headings once, at a line start, in order', () => {
  const found = HEADINGS.map((heading) => [heading, LINES.flatMap((line, index) => (line === heading ? [index] : []))]);
  assert.deepEqual(found.filter(([, at]) => at.length !== 1).map(([heading, at]) => `${heading}: ${at.length}`), []);
  const order = found.map(([, at]) => at[0]);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test('the Commands the owner runs section holds every worktree command form', () => {
  const start = LINES.indexOf(SECTION);
  const end = LINES.indexOf(NEXT);
  assert.ok(start >= 0 && end > start, `${SECTION} must come before ${NEXT}`);
  const lines = LINES.slice(start + 1, end);
  const section = lines.join('\n');
  assert.deepEqual(FORMS.filter((form) => !section.includes(form)), []);
  assert.equal(lines.filter((line) => line === RULE).length, 1);
});

test('the template never bans cd outright', () => {
  assert.equal(TEMPLATE.toLowerCase().includes('no `cd`'), false);
});

test('every && in the template is the worktree prefix of verify.sh or guards.sh, or the rule naming it', () => {
  const wrong = [];
  for (let index = TEMPLATE.indexOf(AND); index >= 0; index = TEMPLATE.indexOf(AND, index + AND.length)) {
    const before = TEMPLATE.slice(0, index);
    const after = TEMPLATE.slice(index + AND.length);
    const prefixed = before.endsWith(PREFIX) && FOLLOWERS.some((follower) => after.startsWith(follower));
    const named = before.endsWith(NAMED[0]) && after.startsWith(NAMED[1]);
    if (!prefixed && !named) wrong.push(`line ${lineOf(index)}`);
  }
  assert.deepEqual(wrong, []);
});
