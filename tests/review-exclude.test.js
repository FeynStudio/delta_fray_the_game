import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { gitEnv } from '../scripts/handoff-check.mjs';

const RULE = '/agent-team/evidence/T-[0-9]*-review/';
const REVIEW_LOG = 'agent-team/evidence/T-001-review/run/run-config.log';
const OWNER_LOG = 'agent-team/evidence/T-001/run/run-config.log';

const IGNORED = [
  'agent-team/evidence/T-001-review/run/run-config.log',
  'agent-team/evidence/T-058-review/run/run-config.log',
  'agent-team/evidence/T-1234-review/x.log',
];

const NOT_IGNORED = [
  'agent-team/evidence/T-001/run/run-config.log',
  'agent-team/evidence/T-001/before/before-config.log',
  'agent-team/evidence/T-001-reviewer/x.log',
  'agent-team/evidence/T-001/T-001-review/x.log',
  'T-001-review/x.log',
  'agent-team/tasks/T-001.md',
];

function git(cwd, args) {
  return spawnSync('git', [...args], {
    cwd,
    env: gitEnv(process.env),
    windowsHide: true,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function makeRepo(base, name, rule) {
  const root = join(base, name);
  mkdirSync(root);
  assert.equal(git(root, ['init', '-q']).status, 0, 'git init in the throw-away repo');
  writeFileSync(join(root, '.git', 'info', 'exclude'), rule === null ? '' : rule + '\n');
  writeFileSync(join(root, 'README.txt'), 'fixture\n');
  assert.equal(git(root, ['add', 'README.txt']).status, 0, 'git add in the throw-away repo');
  const commit = git(root, ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'fixture']);
  assert.equal(commit.status, 0, 'git commit in the throw-away repo');
  return root;
}

function withBase(run) {
  const base = mkdtempSync(join(resolve(tmpdir()), 'review-exclude-'));
  try {
    run(base);
  } finally {
    rmSync(base, { recursive: true, force: true, maxRetries: 5 });
  }
}

function worktreeWith(repo, base, name, file) {
  const path = join(base, name);
  assert.equal(git(repo, ['worktree', 'add', '--detach', path]).status, 0, 'git worktree add --detach');
  mkdirSync(dirname(join(path, file)), { recursive: true });
  writeFileSync(join(path, file), 'log\n');
  return path;
}

for (const file of IGNORED) {
  test('rule ignores reviewer output ' + file, () => {
    withBase((base) => {
      const repo = makeRepo(base, 'a', RULE);
      assert.equal(git(repo, ['check-ignore', '-q', '--no-index', file]).status, 0, file + ' is ignored');
    });
  });
}

for (const file of NOT_IGNORED) {
  test('rule does not ignore ' + file, () => {
    withBase((base) => {
      const repo = makeRepo(base, 'a', RULE);
      assert.equal(git(repo, ['check-ignore', '-q', '--no-index', file]).status, 1, file + ' is not ignored');
    });
  });
}

test('plain worktree remove removes a review worktree holding an untracked reviewer log', () => {
  withBase((base) => {
    const repo = makeRepo(base, 'a', RULE);
    const path = worktreeWith(repo, base, 'review-wt', REVIEW_LOG);
    assert.equal(git(repo, ['worktree', 'remove', path]).status, 0, 'plain git worktree remove exits 0');
    assert.equal(existsSync(path), false, 'review worktree folder is gone');
  });
});

test('control: plain worktree remove refuses a worktree holding an untracked owner log', () => {
  withBase((base) => {
    const repo = makeRepo(base, 'a', RULE);
    const path = worktreeWith(repo, base, 'owner-wt', OWNER_LOG);
    assert.notEqual(git(repo, ['worktree', 'remove', path]).status, 0, 'plain git worktree remove exits non-zero');
    assert.equal(existsSync(path), true, 'owner worktree folder stays');
  });
});

test('fresh-clone control: without the exclude line plain worktree remove refuses a review worktree', () => {
  withBase((base) => {
    const repo = makeRepo(base, 'b', null);
    const path = worktreeWith(repo, base, 'review-wt', REVIEW_LOG);
    assert.notEqual(git(repo, ['worktree', 'remove', path]).status, 0, 'plain git worktree remove exits non-zero');
    assert.equal(existsSync(path), true, 'review worktree folder stays');
  });
});
