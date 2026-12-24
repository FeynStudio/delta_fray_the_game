import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..', '..');
const PROPOSED = join(HERE, 'proposed', 'github', 'workflows', 'auto-merge-rerun.yml');
const GUARDS = join(ROOT, '.github', 'workflows', 'agent-guards.yml');
const MISSING = 'missing file: proposed/github/workflows/auto-merge-rerun.yml';
const ZERO = '0'.repeat(40);
const TRIGGERS = ['pull_request', 'pull_request_target', 'workflow_run', 'workflow_dispatch', 'schedule', 'issue_comment'];
const EXPRESSIONS = ['${{ github.token }}', '${{ github.event.before }}', '${{ github.sha }}'];
const BANNED = ['gh pr merge', 'gh pr edit', 'gh pr review', 'gh pr comment', 'gh api', 'git push', 'bash -c', 'sh -c', '`'];

const linesOf = (path) => readFileSync(path, 'utf8').split('\n').map((line) => line.replace(/\r$/, ''));
const load = () => {
  assert.ok(existsSync(PROPOSED), MISSING);
  return linesOf(PROPOSED);
};
const indent = (line) => line.length - line.trimStart().length;
const block = (lines, at) => {
  const out = [];
  for (let i = at + 1; i < lines.length; i += 1) {
    if (lines[i].trim() !== '' && indent(lines[i]) <= indent(lines[at])) break;
    out.push(lines[i]);
  }
  return out;
};
const trimmed = (lines) => lines.map((line) => line.trim()).filter((line) => line !== '');
const topBlock = (lines, key) => {
  const at = lines.indexOf(key + ':');
  assert.notEqual(at, -1, 'no top-level ' + key);
  return trimmed(block(lines, at));
};
const runLines = (lines) => {
  const runs = lines.filter((line) => /^\s*(- )?run:/.test(line));
  assert.equal(runs.length, 1, 'exactly one run step expected');
  const at = lines.indexOf(runs[0]);
  assert.equal(runs[0].trim(), 'run: |');
  return block(lines, at);
};
const has = (text, part, label) => assert.ok(text.includes(part), label + ' missing');
const lineAt = (lines, part) => lines.findIndex((line) => line.includes(part));
const unquotedVars = (line) => {
  let quote = '';
  let count = 0;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote === '\'') {
      if (ch === '\'') quote = '';
    } else if (ch === '\\') i += 1;
    else if (ch === '"') quote = quote === '"' ? '' : '"';
    else if (ch === '\'' && quote === '') quote = '\'';
    else if (ch === '$' && quote === '' && /[A-Za-z_{]/.test(line[i + 1] ?? '')) count += 1;
  }
  return count;
};

test('W1', (t) => {
  const lines = load();
  assert.equal(lines.filter((line) => line === 'on:').length, 1, 'one top-level on: expected');
  assert.deepEqual(topBlock(lines, 'on'), ['push:', 'branches: [master]', 'paths: [\'agent-team/reviews/*.json\']']);
  for (const name of TRIGGERS) {
    assert.equal(lines.some((line) => line.trim().replace(/^- /, '').startsWith(name + ':')), false, 'trigger ' + name);
  }
  t.diagnostic('W1 pass');
});

test('W2', (t) => {
  const lines = load();
  assert.deepEqual(topBlock(lines, 'permissions'), ['actions: write', 'contents: read', 'pull-requests: read']);
  assert.equal(lines.filter((line) => /^\s*permissions\s*:/.test(line)).length, 1, 'job-level permissions');
  const text = lines.join('\n');
  assert.equal(text.includes('secrets.'), false, 'secret used');
  const found = text.match(/\$\{\{[^}]*\}\}/g) ?? [];
  for (const expression of found) assert.ok(EXPRESSIONS.includes(expression), 'expression not allowed');
  const envAt = lines.findIndex((line) => line.trim() === 'env:');
  assert.notEqual(envAt, -1, 'no env block');
  assert.ok(trimmed(block(lines, envAt)).includes('GH_TOKEN: ${{ github.token }}'), 'GH_TOKEN in env missing');
  assert.equal(lines.filter((line) => line.includes('github.token')).length, 1, 'github.token used more than once');
  t.diagnostic('W2 pass');
});

test('W3', (t) => {
  const lines = load();
  const uses = lines.filter((line) => /^\s*(- )?uses:/.test(line));
  assert.equal(uses.length, 1, 'exactly one action expected');
  assert.ok(uses[0].includes('uses: actions/checkout@'), 'checkout action missing');
  const withAt = lines.indexOf(uses[0]) + 1;
  assert.equal(lines[withAt].trim(), 'with:');
  assert.deepEqual(trimmed(block(lines, withAt)), ['fetch-depth: 0', 'persist-credentials: false']);
  assert.equal(lines.some((line) => /^\s*ref\s*:/.test(line)), false, 'ref input');
  const text = lines.join('\n');
  for (const part of ['setup-node', 'npm', 'node ', 'scripts/', './']) assert.equal(text.includes(part), false, 'runs ' + part);
  assert.equal(/\.sh\b/.test(text), false, 'runs .sh');
  t.diagnostic('W3 pass');
});

test('pinned', (t) => {
  const lines = load();
  const mine = lines.find((line) => line.includes('uses: actions/checkout@'));
  const theirs = linesOf(GUARDS).find((line) => line.includes('uses: actions/checkout@'));
  assert.ok(theirs, 'agent-guards.yml checkout line missing');
  assert.equal(mine, theirs);
  t.diagnostic('pinned pass');
});

test('W4', (t) => {
  const lines = load();
  const all = trimmed(lines);
  assert.ok(all.includes('BEFORE: ${{ github.event.before }}'), 'BEFORE env missing');
  assert.ok(all.includes('AFTER: ${{ github.sha }}'), 'AFTER env missing');
  const run = runLines(lines);
  const text = run.join('\n');
  has(text, 'git diff --name-only --no-renames "$BEFORE" "$AFTER" -- agent-team/reviews/', 'git diff');
  has(text, '\'^agent-team/reviews/T-[0-9]{3,}\\.json$\'', 'record regex');
  has(text, '[ "$BEFORE" = "' + ZERO + '" ]', 'zero check');
  const none = lineAt(run, 'echo "no previous commit, nothing to re-run"');
  assert.notEqual(none, -1, 'no previous commit line missing');
  assert.equal(run[none + 1].trim(), 'exit 0');
  const skipped = run.filter((line) => line.includes('skipped: not a review record'));
  assert.deepEqual(skipped.map((line) => line.trim()), ['echo "skipped: not a review record"']);
  assert.equal(run.some((line) => line.includes('echo') && line.includes('$FILE')), false, 'name printed');
  t.diagnostic('W4 pass');
});

test('W5', (t) => {
  const run = runLines(load());
  const text = run.join('\n');
  has(text, 'gh pr list --state open --base master', 'gh pr list');
  has(text, '--json number,headRefName --jq ', 'pr list json');
  has(text, '"task/$ID-"*)', 'branch prefix match');
  has(text, '\'^[0-9]+$\'', 'number regex');
  has(text, '\'^task/T-[0-9]{3,}-[A-Za-z0-9._-]+$\'', 'branch regex');
  has(text, '[ "$MATCHES" -gt 1 ]', 'ambiguity check');
  has(text, 'echo "ambiguous: $ID"', 'ambiguous line');
  const check = lineAt(run, '\'^task/T-[0-9]{3,}-[A-Za-z0-9._-]+$\'');
  assert.ok(check < lineAt(run, 'gh pr view "$NUMBER"'), 'pull request used before its check');
  assert.ok(check < lineAt(run, '--branch "$BRANCH"'), 'branch used before its check');
  t.diagnostic('W5 pass');
});

test('W6', (t) => {
  const run = runLines(load());
  const text = run.join('\n');
  has(text, 'gh run list --workflow auto-merge-gate.yml --branch "$BRANCH" --event pull_request --limit 1 --json databaseId,conclusion,headSha', 'gh run list');
  has(text, 'gh pr view "$NUMBER" --json headRefOid', 'gh pr view');
  has(text, '[ "$CONCLUSION" != "failure" ]', 'failure check');
  has(text, '[ "$RUN_SHA" != "$HEAD_SHA" ]', 'head check');
  for (const part of ['echo "rerun: $RUN_ID $NUMBER"', 'echo "not failed: $NUMBER"', 'echo "stale run: $NUMBER"']) has(text, part, part);
  assert.equal(run.filter((line) => line.includes('gh run rerun')).map((line) => line.trim()).join('|'), 'gh run rerun "$RUN_ID" --failed');
  const idCheck = lineAt(run, 'printf \'%s\\n\' "$RUN_ID" | grep -Eq \'^[0-9]+$\'');
  assert.notEqual(idCheck, -1, 'run id check missing');
  assert.ok(idCheck < lineAt(run, 'gh run rerun'), 'run id used before its check');
  t.diagnostic('W6 pass');
});

test('W7', (t) => {
  const run = runLines(load());
  assert.equal(run.some((line) => line.includes('${{')), false, 'expression inside run');
  for (const part of BANNED) assert.equal(run.some((line) => line.includes(part)), false, 'banned: ' + part);
  assert.equal(run.some((line) => /(^|[^A-Za-z_])eval([^A-Za-z_]|$)/.test(line)), false, 'eval');
  const loose = run.filter((line) => unquotedVars(line) > 0).length;
  assert.equal(loose, 0, 'unquoted variable');
  t.diagnostic('W7 pass');
});

test('W8', (t) => {
  const lines = load();
  assert.ok(lines[0].startsWith('# ') && lines[0].includes('T-100'), 'header line naming T-100 missing');
  const comments = lines.filter((line, i) => i > 0 && (line.trim().startsWith('#') || line.includes(' #')));
  const pin = lines.find((line) => line.includes('uses: actions/checkout@'));
  assert.deepEqual(comments, pin ? [pin] : [], 'comment other than the header and the pinned version');
  t.diagnostic('W8 pass');
});
