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

test('exact-form', (t) => {
  const W = 'C:/Projects/my_ai_agent_company/product-a';
  const FILE = { isFile: () => true, size: 80 };
  const DIR = { isFile: () => false, size: 0 };
  const BIG = { isFile: () => true, size: 600 };
  const T1 = `${P}/T-1/.git`;
  const T1_TEXT = `gitdir: ${W}/.git/worktrees/T-1`;
  const anyFile = () => FILE;
  const echo = (file) => `gitdir: ${W}/.git/worktrees/` + file.slice(P.length + 1, -5) + '\n';
  const onlyT1 = (file) => (file === T1 ? FILE : undefined);
  const missing = () => undefined;
  const folder = (file) => (file === T1 ? DIR : undefined);
  const big = (file) => (file === T1 ? BIG : undefined);
  const text = (value) => () => value;
  const broken = () => {
    throw new Error('EPERM');
  };
  const rows = [
    ['X01', 'pass', `git -C ${P}/T-1 apply agent-team/evidence/x.diff`],
    ['X02', 'deny', `git -C ${P}/T-1\${IFS}--work-tree=$PWD apply agent-team/evidence/x.diff`],
    ['X03', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/x.diff\t--unsafe-paths`],
    ['X04', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/x.diff>out`],
    ['X05', 'deny', `git -C ${P}/T-1\${IFS}--work-tree=$PWD checkout -- src`],
    ['X06', 'deny', `git -C ${P}/T-1\t--work-tree=. add -A`],
    ['X07', 'deny', `git -C ${P}/../../product-a add x`],
    ['X08', 'pass', `git -C ${P}/T-1 merge refs/remotes/origin/master`],
    ['X09', 'pass', `git -C ${P}/T-094-r1 apply agent-team/evidence/T-094/neg-1.diff`],
    ['X10', 'pass', `git -C ${P}/T-089-review-1 apply agent-team/evidence/T-089/scratch/n1.diff`],
    ['X11', 'pass', `git -C ${P}/bookkeeping apply agent-team/evidence/none.diff`],
    ['X12', 'pass', `git -C ${P}/T-106 merge refs/remotes/origin/master`],
    ['X13', 'pass', `git -C ${P}/T-068 merge refs/remotes/origin/master`],
    ['X14', 'deny', `git -C ${P}/../../product-a apply agent-team/evidence/x.diff`],
    ['X15', 'deny', `git -C ${P}/T-094/../../../product-a apply agent-team/evidence/x.diff`],
    ['X16', 'deny', `git -C ${P}/T-094 apply agent-team/evidence/../../x.diff`],
    ['X17', 'deny', `git -C ${P}/T-094 apply agent-team/evidence/x.diff --unsafe-paths`],
    ['X18', 'deny', `git -C ${P}/T-094 apply agent-team/evidence/x.diff --directory=../../product-a`],
    ['X19', 'deny', `git -C ${P}/T-094 apply agent-team/evidence/x.diff D:/outside/y.diff`],
    ['X20', 'deny', `git -C ${P}/T-094 apply agent-team/evidence/x.diff -- y.diff`],
    ['X21', 'deny', `git -C ${P}/T-094 --work-tree=${W} apply agent-team/evidence/x.diff`],
    ['X22', 'deny', `git -C ${P}/T-094 --git-dir=${W}/.git apply agent-team/evidence/x.diff`],
    ['X23', 'deny', `git -C ${P}/T-094 apply agent-team/evidence/x.diff$IFS--unsafe-paths`],
    ['X24', 'deny', `git -C ${P}/T-094/src apply agent-team/evidence/x.diff`],
    ['X25', 'deny', `git -C ${P}/T-094 apply agent-team/evidence/x.diff --index`],
    ['X26', 'deny', `git -C ${P}/T-094 apply agent-team/evidence/x.diff --cached`],
    ['X27', 'deny', `git -C ${P}/T-094 status --short && git -C ${P}/T-094 apply agent-team/evidence/x.diff --unsafe-paths`],
    ['X28', 'deny', `git -C ${P}/T-094 apply -- agent-team/evidence/x.diff`],
    ['X29', 'deny', `git -C ${P}/T-094 apply D:/outside/x.diff`],
    ['X30', 'deny', `git -C ${P}/T-094 apply ../x.diff`],
    ['X31', 'deny', `git -C ${W} apply agent-team/evidence/x.diff`],
    ['X32', 'deny', `git -C ${P}/T-094 apply --unsafe-paths agent-team/evidence/x.diff`],
    ['X33', 'deny', `git -C ${P}/T-094 apply 'agent-team/evidence/x.diff'`],
    ['X34', 'pass', 'git apply agent-team/evidence/x.diff'],
    ['X35', 'deny', `git -C ${P}/T-094 apply --check agent-team/evidence/x.diff`],
    ['X36', 'deny', `git -C ${P}/T-094 am agent-team/evidence/x.patch`],
    ['X37', 'deny', `git -C ${P}/$WT apply agent-team/evidence/x.diff`],
    ['X38', 'deny', `git -C ${P}/T-1 apply\tagent-team/evidence/x.diff`],
    ['X39', 'deny', `git -C ${P}/T-1\tapply agent-team/evidence/x.diff`],
    ['X40', 'deny', `git -C ${P}/T-1\\src apply agent-team/evidence/x.diff`],
    ['X41', 'deny', `git -C ${P}/T-1\\\\src apply agent-team/evidence/x.diff`],
    ['X42', 'deny', `git -C '${P}/T-1\\src' apply agent-team/evidence/x.diff`],
    ['X43', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/x.diff>${W}/.claude/settings.json`],
    ['X44', 'deny', `git -C ${P}/T-1 apply <agent-team/evidence/x.diff`],
    ['X45', 'deny', `git -C ${P}/ apply agent-team/evidence/x.diff`],
    ['X46', 'deny', `git -C ${P}/. apply agent-team/evidence/x.diff`],
    ['X47', 'deny', `git -C ${P}/.. apply agent-team/evidence/x.diff`],
    ['X48', 'deny', `git -C "${P}/.. " apply agent-team/evidence/x.diff`],
    ['X49', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/..`],
    ['X50', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/T-1/..`],
    ['X51', 'deny', `git -C ${P}/T-094 --bare apply agent-team/evidence/x.diff`],
    ['X52', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/*.diff`],
    ['X53', 'deny', `git -C ${P}/T-1 apply 'agent-team/evidence/x.diff::$DATA'`],
    ['X54', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/x.diff\n`],
    ['X55', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/x.diff\ngit -C ${P}/T-1 apply agent-team/evidence/y.diff`],
    ['X56', 'deny', `git -C ${P}/T-1 APPLY agent-team/evidence/x.diff`],
    ['X57', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/x.patch`],
    ['X58', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/x.diff `],
    ['X59', 'deny', ` git -C ${P}/T-1 apply agent-team/evidence/x.diff`],
    ['X60', 'deny', 'git -C c:/projects/my_ai_agent_company/.worktrees/product-a/T-1 apply agent-team/evidence/x.diff'],
    ['X61', 'deny', `git -C ${P}/T-106 --work-tree=${W} merge refs/remotes/origin/master`],
    ['X62', 'deny', `git -C ${P}/T-106 --git-dir=${W}/.git merge refs/remotes/origin/master`],
    ['X63', 'deny', `git -C ${P}/T-106 commit -m x merge refs/remotes/origin/master`],
    ['X64', 'deny', `git -C ${P}/T-106\\..\\..\\..\\product-a merge refs/remotes/origin/master`],
    ['X65', 'deny', `git -C ${P}/T-$X merge refs/remotes/origin/master`],
    ['X66', 'deny', `git -C ${P}/T-$(pwd) merge refs/remotes/origin/master`],
    ['X67', 'deny', `git -C ${P}/T-${TICK}pwd${TICK} merge refs/remotes/origin/master`],
    ['X68', 'deny', `git -C ${P}/T-106/sub merge refs/remotes/origin/master`],
    ['X69', 'deny', `git -C ${P}/T-106 status --short && git -C ${P}/T-106 --work-tree=${W} merge refs/remotes/origin/master`],
    ['X70', 'deny', `git -C ${W} merge refs/remotes/origin/master`],
    ['X71', 'deny', `git -C ${P}/bookkeeping merge refs/remotes/origin/master`],
    ['X72', 'deny', `git -C ${P}/T-106 merge origin/master`],
    ['X73', 'deny', `git -C ${P}/T-106 merge master`],
    ['X74', 'deny', `git -C ${P}/T-106 merge --no-ff refs/remotes/origin/master`],
    ['X75', 'deny', `git -C ${P}/T-106 merge --abort`],
    ['X76', 'deny', `git -C ${P}/T-106/../bookkeeping merge refs/remotes/origin/master`],
    ['X77', 'deny', 'git merge refs/remotes/origin/master'],
    ['X78', 'deny', `git -C ${P}/T-106 -c core.editor=x merge refs/remotes/origin/master`],
    ['X79', 'deny', `git -C ${P}/T-106 merge refs/remotes/origin/master refs/remotes/origin/task/T-999-x`],
    ['X80', 'deny', `git -C ${P}/T-106 merge refs/remotes/origin/task/T-999-x`],
    ['X81', 'deny', `git -C ${P}/T-106 merge refs/heads/master`],
    ['X82', 'deny', `git -C ${P}/t-106 merge refs/remotes/origin/master`],
    ['X83', 'deny', `git -C ${Pb}\\T-106 merge refs/remotes/origin/master`],
    ['X84', 'deny', `git -C "${P}/T-106" merge refs/remotes/origin/master`],
    ['X85', 'deny', `git -C ${P}/T-106 merge refs/remotes/origin/master~3`],
    ['X86', 'deny', `git -C ${P}/T-106 merge refs/remotes/origin/main`],
    ['X87', 'deny', `git -C ${P}/T-106-review-1 merge refs/remotes/origin/master`],
    ['X88', 'deny', `git -C ${P}/T- merge refs/remotes/origin/master`],
    ['X89', 'deny', `git -C ${P}/T-106 merge\trefs/remotes/origin/master`],
    ['X90', 'deny', `git -C ${P}/T-106 merge refs/remotes/origin/master\n`],
    ['Y01', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/x.diff`, missing],
    ['Y02', 'deny', `git -C ${P}/T-1 merge refs/remotes/origin/master`, missing],
    ['Y03', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/x.diff`, folder],
    ['Y04', 'deny', `git -C ${P}/T-1 merge refs/remotes/origin/master`, folder],
    ['Y05', 'pass', `git -C ${P}/T-1 apply agent-team/evidence/x.diff`, onlyT1],
    ['Y06', 'pass', `git -C ${P}/T-1 merge refs/remotes/origin/master`, onlyT1],
    ['Y07', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/x.diff`, broken],
    ['Y08', 'deny', `git -C ${P}/T-1 merge refs/remotes/origin/master`, broken],
    ['Y09', 'deny', `git -C ${P}/T-9999 merge refs/remotes/origin/master`, onlyT1],
    ['Y10', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/x.diff`, onlyT1, text('gitdir: C:/Projects/my_ai_agent_company/.git\n')],
    ['Y11', 'deny', `git -C ${P}/T-1 merge refs/remotes/origin/master`, onlyT1, text(`gitdir: ${W}/.git\n`)],
    ['Y12', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/x.diff`, onlyT1, text(`gitdir: ${W}/.git/worktrees/T-2\n`)],
    ['Y13', 'deny', `git -C ${P}/T-1 merge refs/remotes/origin/master`, onlyT1, text(T1_TEXT + ' extra\n')],
    ['Y14', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/x.diff`, onlyT1, text('')],
    ['Y15', 'pass', `git -C ${P}/T-1 apply agent-team/evidence/x.diff`, onlyT1, text(T1_TEXT + '\n')],
    ['Y16', 'pass', `git -C ${P}/T-1 merge refs/remotes/origin/master`, onlyT1, text(T1_TEXT + '\r\n')],
    ['Y17', 'pass', `git -C ${P}/T-1 apply agent-team/evidence/x.diff`, onlyT1, text(T1_TEXT.toUpperCase() + '\n')],
    ['Y18', 'deny', `git -C ${P}/T-1 merge refs/remotes/origin/master`, big, text(T1_TEXT + '\n')],
    ['Y19', 'deny', `git -C ${P}/T-1 apply agent-team/evidence/x.diff`, onlyT1, broken],
    ['Y20', 'deny', `git -C ${P}/T-1 merge refs/remotes/origin/master`, onlyT1, text(T1_TEXT + '\n\n')],
    ['Z01', 'pass', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`],
    ['Z02', 'pass', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ scripts/guards.sh`],
    ['Z03', 'pass', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ index.html`],
    ['Z04', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-106/proposed/ scripts/verify.sh`],
    ['Z05', 'deny', `git -C ${P}/bookkeeping checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`],
    ['Z06', 'deny', `git -C ${P}/T-105-review checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`],
    ['Z07', 'deny', `git -C ${P}/T-105 checkout-index --force --all --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`],
    ['Z08', 'deny', `git -C ${P}/T-105 checkout-index --force -a --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`],
    ['Z09', 'deny', `git -C ${P}/T-105 checkout-index --force --stdin --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`],
    ['Z10', 'deny', `git -C ${P}/T-105 checkout-index --force --temp --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`],
    ['Z11', 'deny', `git -C ${P}/T-105 checkout-index --force -u --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`],
    ['Z12', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh scripts/guards.sh`],
    ['Z13', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh\tscripts/guards.sh`],
    ['Z14', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ ../x`],
    ['Z15', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ /x`],
    ['Z16', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ C:/x`],
    ['Z17', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ .github/workflows/agent-guards.yml`],
    ['Z18', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ .env`],
    ['Z19', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ secrets/a`],
    ['Z20', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ a/../b`],
    ['Z21', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/ scripts/verify.sh`],
    ['Z22', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed scripts/verify.sh`],
    ['Z23', 'deny', `git -C ${P}/T-105 checkout-index -f --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`],
    ['Z24', 'deny', `git -C ${P}/T-105 checkout-index  --force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`],
    ['Z25', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh `],
    ['Z26', 'deny', `git -C ${P}/T-105 checkout-index\t--force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`],
    ['Z27', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh\n`],
    ['Z28', 'deny', `git -C ${P}/T-105 CHECKOUT-INDEX --force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`],
    ['Z29', 'deny', `git -C ${Pb}\\T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`],
    ['Z30', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh;id`],
    ['Z31', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`, missing],
    ['Z32', 'deny', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`, anyFile, text(`gitdir: ${W}/.git/worktrees/T-106\n`)],
    ['Z33', 'pass', `git -C ${P}/T-105 checkout-index --force --prefix=agent-team/evidence/T-105/proposed/ scripts/verify.sh`, anyFile, text(`gitdir: ${W}/.git/worktrees/T-105\n`)]
  ];
  const failed = [];
  for (const [id, expected, command, stat = anyFile, read = echo] of rows) {
    const reason = decide(command, MAIN, stat, read);
    const result = reason === null ? 'pass' : 'deny';
    t.diagnostic(id + ' ' + result + ' ' + (reason === null ? '-' : reason));
    if (result !== expected) failed.push(id);
  }
  assert.deepEqual(failed, []);
});
