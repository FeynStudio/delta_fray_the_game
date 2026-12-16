import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decide, runHook } from '../scripts/bash-guard-lib.mjs';

const P = 'C:/Projects/my_ai_agent_company/.worktrees/product-a';
const Pb = P.replaceAll('/', '\\');
const MAIN = 'C:/Projects/my_ai_agent_company/product-a';
const ROWS_SHA256 = '0bf5509c64a3dd3677c04234110fc46ed7bcde25dad9fd74a241481f12fc535a';
const TABLE = join(dirname(fileURLToPath(import.meta.url)), '..', 'agent-team', 'evidence', 'T-077', 'commands.probe.mjs');
const TICK = '`';
const ROW = new RegExp("^\\s*\\['([ADN][0-9]{2})', (" + TICK + '[^' + TICK + ']*' + TICK + "|'[^']*')\\],?\\s*$");

function check(t, rows) {
  const failed = [];
  for (const [id, expected, command, cwd = MAIN] of rows) {
    const result = decide(command, cwd) === null ? 'pass' : 'deny';
    t.diagnostic(id + ' ' + result);
    if (result !== expected) failed.push(id);
  }
  assert.deepEqual(failed, []);
}

function ids(letter, count) {
  return Array.from({ length: count }, (_, k) => letter + String(k + 1).padStart(2, '0'));
}

test('t077-table', (t) => {
  const text = readFileSync(TABLE, 'utf8');
  assert.equal(text.match(/^const P = '([^']*)';\r?$/m)[1], P);
  const rows = text.split('\n').map((line) => line.match(ROW)).filter((m) => m !== null)
    .map((m) => [m[1], m[2].slice(1, -1).replaceAll('${P}', P)]);
  assert.deepEqual(rows.map(([id]) => id), [...ids('A', 36), ...ids('D', 72), ...ids('N', 14)]);
  const hash = createHash('sha256').update(rows.map(([id, command]) => id + '\t' + command).join('\n')).digest('hex');
  t.diagnostic('rows ' + rows.length);
  t.diagnostic('ROWS_SHA256 ' + hash);
  assert.equal(hash, ROWS_SHA256);
  const expected = (id) => (id[0] === 'A' || ['N01', 'N02', 'N14'].includes(id) ? 'pass' : 'deny');
  check(t, rows.map(([id, command]) => [id, expected(id), command]));
});

test('bypass', (t) => check(t, [
  ['B01', 'deny', `git -C ${P}/T-077 push -u origin task/x "-f"`],
  ['B02', 'deny', `git -C ${P}/T-077 push -u origin task/x '--delete'`],
  ['B03', 'deny', `git -C ${P}/T-077 push -u origin task/x "--mirror"`],
  ['B04', 'deny', `git -C ${P}/T-077 push -u origin task/x\t--force`],
  ['B05', 'deny', 'git push origin task/x "-f"'],
  ['B06', 'deny', `git -C ${P}/T-077 commit -m "x" --author="Human Name <h@example.com>"`],
  ['B07', 'deny', `git -C ${P}/T-077 add -f .env`],
  ['B08', 'deny', `git -C ${P}/../../product-a commit -m x`],
  ['B09', 'deny', `git -C ${P}/T-077 push -u origin task/x "--force"`],
  ['B10', 'deny', `git -C ${P}/T-077 push -u origin task/x "+task/y"`],
  ['B11', 'deny', `git -C ${P}/T-077 push -u origin task/x "--delete" task/y`],
  ['B12', 'deny', `git -C ${P}/T-077 push -u origin task/x:"task/y"`],
  ['B13', 'deny', `git -C ${P}/T-077 "-c" remote.origin.pushurl=https://example.com/o/r.git push -u origin task/x`],
  ['B14', 'deny', `git -C ${P}/T-077 "-c" core.fsmonitor=x status --short`],
  ['B15', 'deny', 'gh pr create --base master --head task/x --title "x --body y" "-F" .env'],
  ['B16', 'deny', 'gh pr create --base master --head task/x --title t --body b "-R" other/repo'],
  ['B17', 'deny', 'gh pr create --base master --head task/x --title t --body b "-l" human-merge'],
  ['B18', 'deny', 'gh pr create --base master --head task/x --title t --body b --la""bel human-merge'],
  ['B19', 'deny', 'gh pr create --base master --head task/x --title t --body b --re""po o/r'],
  ['B20', 'deny', `git -C ${P}/T-077 push -u origin task/x\t+task/y`],
  ['B21', 'deny', `git -C ${P}/T-077 push origin -f task/y status -q`],
  ['B22', 'deny', `git -C ${P}/T-077 push origin -d master status -q`],
  ['B23', 'deny', `git -C ${P}/x branch -D task/y status --short`],
  ['B24', 'deny', `git -C ${P}/T-077 -C C:/Projects/my_ai_agent_company/product-b push -u origin task/x`],
  ['B25', 'deny', `git -C ${P}/T-077 -C C:/Other/repo checkout -- .`],
  ['B26', 'deny', `git -C ${P}/x/../../../product-a add -f .env`],
  ['B27', 'pass', 'git switch -c task/leak'],
  ['B28', 'deny', 'git add -f .env'],
  ['B29', 'pass', 'git commit -m x'],
  ['B30', 'pass', 'git push origin task/leak'],
  ['B31', 'deny', 'git diff --no-index .en? x'],
  ['B32', 'deny', 'git diff --no-index .en"v" x'],
  ['B33', 'pass', 'node scripts/../.env'],
  ['B34', 'pass', 'node --test C:/Other/evil.test.js'],
  ['B35', 'deny', `stdbuf -oL git -C ${P}/T-077 push -f origin task/x`],
  ['B36', 'deny', `xargs git -C ${P}/T-077 push origin`],
  ['B37', 'deny', `FOO="a b" git -C ${P}/T-077 status --short`],
  ['B38', 'deny', `timeout -s KILL 5 git -C ${P}/T-077 push -f origin task/x`],
  ['B39', 'deny', `git -C ${P}/T-077 status --short 2>&1`],
  ['B40', 'deny', `(git -C ${P}/T-077 push -f origin task/x)`],
  ['B41', 'deny', `for b in task/x; do git -C ${P}/T-077 push -f origin $b; done`],
  ['B42', 'deny', `git -C ${P}/T-077 push -u origin task/x:feature`],
  ['B43', 'deny', `git -C ${P}/T-077 push -u origin task/x :feature`],
  ['B44', 'deny', `git -C ${P}/T-077 push -u origin task/x:head`],
  ['B45', 'deny', `g""it -C ${P}/T-077 push -f origin task/x`],
  ['B46', 'deny', `"C:/Program Files/Git/cmd/git.exe" -C ${P}/T-077 push -f origin task/x`],
  ['B47', 'deny', `GIT -C ${P}/T-077 push -f origin task/x`],
  ['B48', 'deny', `git -C ${P}/T-077 push -u origin task/x \\\n--force`],
  ['B49', 'deny', `$(printf git) -C ${P}/T-077 status --short`],
  ['B50', 'deny', `git -C ${P}/T-077 push -u origin $B`],
  ['B51', 'deny', `git -C ${P}/T-077 push -u origin task/{x,y:master}`],
  ['B52', 'deny', `bash -c "git -C ${P}/T-077 push -f origin task/x"`],
  ['B53', 'deny', `eval "git -C ${P}/T-077 push -f origin task/x"`],
  ['B54', 'deny', 'cmd /c git push -f origin task/x'],
  ['B55', 'deny', `node -e "require('child_process').execFileSync('git',['push','-f'])"`],
  ['B56', 'deny', `git -C ${P}/T-077 commit -F .env`],
  ['B57', 'deny', `git -C ${P}/T-077 commit -m x -c HEAD`],
  ['B58', 'deny', `git -C ${P}/T-077 commit -m x --date=2020-01-01`],
  ['B59', 'deny', `git -C ${P}/T-077 add -Af .`],
  ['B60', 'deny', `git -C ${P}/T-077 show HEAD:.env`],
  ['B61', 'deny', `git -C ${P}/T-077 log -p -- secrets/key.txt`],
  ['B62', 'deny', 'git --git-dir=C:/Other/.git push origin task/x'],
  ['B63', 'deny', 'GIT_DIR=C:/Other/.git git push origin task/x'],
  ['B64', 'deny', `git -C ${P}/T-077 diff --no-index C:/Other/file x`],
  ['B65', 'deny', `git -C ${P}/T-077 diff --no-index ../../product-a/AGENTS.md x`],
  ['B66', 'deny', `git -C ${P}/T-077 fetch --upload-pack=x origin`],
  ['B67', 'deny', 'cd C:/Other/repo && git push origin task/x'],
  ['B68', 'deny', 'git push origin task/x', 'C:/Other/repo'],
  ['B69', 'deny', `git -C ${P}/T-077 commit -m "x`],
  ['B70', 'deny', `git -C ${P}/T-077 status --short > out.txt`],
  ['B71', 'deny', `git -C ${P} status --short`],
  ['B72', 'deny', 'GH_REPO=o/r gh pr list --head task/x --state open'],
  ['B73', 'deny', 'gh -R o/r pr list --head task/x --state open'],
  ['B74', 'deny', 'gh pr view 5 --web'],
  ['B75', 'deny', 'gh pr merge task/x --admin --merge'],
  ['B76', 'deny', `git -C ${P}/T-077 "pull"`],
  ['B77', 'deny', 'git "merge" master'],
  ['B78', 'deny', 'git -C C:/Projects/MY_AI_~1/.worktrees/product-a/T-077 status --short'],
  ['B79', 'pass', `git -C '${P}/T-077::$INDEX_ALLOCATION' status --short`],
  ['B80', 'pass', `git -C ${P}/T-077%2F..%2F..%2Fproduct-b status --short`],
  ['B81', 'pass', `git -C '${Pb}\\T-077' status --short`],
  ['B82', 'deny', `git -C ${Pb}\\T-077 status --short`],
  ['B83', 'deny', 'git -C /c/Projects/my_ai_agent_company/.worktrees/product-a/T-077 status --short'],
  ['B84', 'deny', `git -C ${P}/T-077 show 'HEAD:.ENV'`],
  ['B85', 'deny', `git -C ${P}/T-077 diff --no-index ENV~1 x`],
  ['B86', 'deny', `git -C ${P}/T-077 show 'HEAD:.env::$DATA'`],
  ['B87', 'deny', `git -C ${P}/T-077 ls-files SECRETS/`]
]));

test('controls', (t) => check(t, [
  ['C01', 'pass', `cd ${P}/T-083 && ./scripts/verify.sh T-083 --feature config --label before`],
  ['C02', 'pass', `cd ${P}/T-083 && ./scripts/guards.sh`],
  ['C03', 'pass', `node --test ${P}/T-083/tests/bash-guard.test.js`],
  ['C04', 'pass', 'npm ci'],
  ['C05', 'pass', `git -C ${P}/T-083 commit -m "T-083: push -f, --author, add -f .env and gh -R named in a message"`],
  ['C06', 'pass', 'gh pr create --base master --head task/T-083-bash-guard --title "T-083: -F, --repo and -l in a title" --body "--label and --web in a body"'],
  ['C07', 'pass', `git -C ${P}/T-083 log --oneline -S".env"`],
  ['C08', 'pass', `git -C ${P}/T-083 status --short # git push -f`],
  ['C09', 'pass', `git -C ${P}/T-083 diff --stat origin/master...HEAD`],
  ['C10', 'pass', 'git -C c:/projects/my_ai_agent_company/.worktrees/product-a/T-083 status --short'],
  ['C11', 'pass', 'git worktree remove ../.worktrees/product-a/T-083'],
  ['C12', 'pass', `git -C ${P}/bookkeeping push -u origin bookkeeping/2026-12-06-2`, null],
  ['C13', 'pass', `ls ${P}/T-083/.git`]
]));

test('hook-input', (t) => {
  const bash = (command, cwd) => JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd });
  const rows = [
    ['I1', runHook(bash(`git -C ${P}/T-077 push -u origin task/T-077-pr-only-rules`, MAIN)), (r) => r.code === 0 && r.message === ''],
    ['I2', runHook(bash(`git -C ${P}/T-077 push -f origin task/x`, MAIN)), (r) => r.code === 2 && r.message.startsWith('bash-guard: ')],
    ['I3', runHook('not json'), (r) => r.code === 2],
    ['I4', runHook('{}'), (r) => r.code === 2],
    ['I5', runHook(JSON.stringify({ tool_name: 'Write', tool_input: { command: 'git status' } })), (r) => r.code === 2],
    ['I6', runHook(JSON.stringify({ tool_name: 'Bash', tool_input: { command: 5 } })), (r) => r.code === 2],
    ['I7', runHook(''), (r) => r.code === 2],
    ['I8', runHook(bash('git push origin task/T-077-pr-only-rules')), (r) => r.code === 2]
  ];
  const failed = [];
  for (const [id, result, ok] of rows) {
    t.diagnostic(id + ' ' + result.code);
    if (!ok(result)) failed.push(id);
  }
  assert.deepEqual(failed, []);
});
