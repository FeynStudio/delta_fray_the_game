import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE = readFileSync(join(ROOT, 'agent-team', 'tasks', '_TEMPLATE.md'), 'utf8').replace(/\r\n/g, '\n');
const LINES = TEMPLATE.split('\n');

const ABSOLUTE_PATH = 'Give every other command with an absolute worktree path';
const ORIGINAL_REQUEST = '[Original request or bug report, pasted as-is. Links. Relevant FEATURE_MAP entries.]';
const BRANCH_LINE = '- Work only on branch task/T-###-*; commit and push that branch';

const R1 = 'Write every git command in the exact form its allow rule matches, for example `git -C <your worktree path> status --short` (the status rule needs an argument after status) and `git -C <your worktree path> push -u origin task/T-###-short-name` (the push rule needs -u); a form no rule matches asks for permission, which stops an unattended run.';
const R2 = 'Commit the real change before the first negative-control scratch edit, because the undo `git -C <your worktree path> checkout -- <file>` also drops an uncommitted real edit.';
const R3 = 'List an allowed command or tool for every scratch file the owner or a reviewer creates, copies or deletes; when no listed command does such a step, write BLOCKED, and never use `node --test` for an action that is not a test.';
const R4 = '[Cite FEATURE_MAP entries and code by name (entry title, function, constant), not by line number; any line number the brief still cites is re-read on origin/master just before Status is set to READY, and that commit is named next to it.]';
const R5 = '- Add your handoff to ## Handoff: replace the line (owner fills in) if it is still there, keep every other line in that section, and add a later round below the earlier ones, so the main session\'s notes stay and the branch and bookkeeping copies of the brief do not conflict at merge';
const R6 = 'Commit the before outputs (the `--label before` folder and any other file the before run wrote) before the after run, and give the after run its own label such as `--label after`; no allow rule covers `mv`, so an evidence file is never renamed or moved, and a run that reuses a label overwrites that label\'s files.';

const section = (name) => {
  const start = LINES.indexOf(`## ${name}`);
  assert.ok(start >= 0, `## ${name} must be in the template`);
  const rest = LINES.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith('## '));
  return end < 0 ? rest : rest.slice(0, end);
};

const count = (lines, wanted) => lines.filter((line) => line === wanted).length;

const anchorIndex = (lines, matches) => {
  const found = lines.filter(matches);
  assert.equal(found.length, 1, 'the anchor line must be in the section exactly once');
  return lines.indexOf(found[0]);
};

test('a. Commands the owner runs holds R1, R2 and R3 once each, in that order, directly after the absolute-path line', () => {
  const lines = section('Commands the owner runs');
  for (const rule of [R1, R2, R3]) assert.equal(count(lines, rule), 1);
  const at = anchorIndex(lines, (line) => line.startsWith(ABSOLUTE_PATH));
  assert.deepEqual(lines.slice(at + 1, at + 4), [R1, R2, R3]);
});

test('b. Context holds R4 once, directly after the original-request line', () => {
  const lines = section('Context');
  assert.equal(count(lines, R4), 1);
  const at = anchorIndex(lines, (line) => line === ORIGINAL_REQUEST);
  assert.equal(lines[at + 1], R4);
});

test('c. Allowed holds R5 once, directly after the branch line', () => {
  const lines = section('Allowed');
  assert.equal(count(lines, R5), 1);
  const at = anchorIndex(lines, (line) => line === BRANCH_LINE);
  assert.equal(lines[at + 1], R5);
});

test('d. the whole template holds each of the five lines exactly once', () => {
  assert.deepEqual([R1, R2, R3, R4, R5].map((rule) => count(LINES, rule)), [1, 1, 1, 1, 1]);
});

test('e. Commands the owner runs holds R6 once, directly after R3, and the whole template holds it exactly once', () => {
  const lines = section('Commands the owner runs');
  assert.equal(count(lines, R6), 1);
  assert.equal(count(lines, R3), 1);
  assert.equal(lines[lines.indexOf(R3) + 1], R6);
  assert.equal(count(LINES, R6), 1);
});
