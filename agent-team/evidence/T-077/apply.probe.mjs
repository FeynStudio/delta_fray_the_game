import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPaths, denyPatterns } from '../../../scripts/merge-eligibility.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..', '..');
const read = (path) => readFileSync(path, 'utf8');

const W = 'git -C C:/Projects/my_ai_agent_company/.worktrees/product-a/*';
const BROAD = 'Bash(' + W + ' *)';
const OLD_MERGE = 'Bash(git -C * merge *)';
const NEW_ALLOW = [
  'Bash(git fetch origin)', 'Bash(git remote get-url origin)',
  'Bash(gh pr list --head * --state open)', 'Bash(gh pr create --base master --head task/* --title * --body *)', 'Bash(gh pr create --base master --head bookkeeping/* --title * --body *)',
  ...['status *', 'diff *', 'log *', 'show *', 'rev-parse *', 'merge-base *', 'ls-files *', 'check-attr *', 'hash-object *', 'branch --show-current', 'worktree list*',
    'add *', 'commit -m *', 'checkout -- *', 'fetch origin', 'push -u origin task/*', 'push -u origin bookkeeping/*'].map((tail) => 'Bash(' + W + ' ' + tail + ')')
];
const NEW_DENY = [
  'Bash(git -C * pull)', 'Bash(git -C * pull -*)', 'Bash(git -C * pull origin*)', 'Bash(git -C * rebase)', 'Bash(git -C * rebase -*)', 'Bash(git -C * rebase origin*)', 'Bash(git -C * rebase master*)', 'Bash(git -C * rebase main*)',
  'Bash(git -C * merge)', 'Bash(git -C * merge -*)', 'Bash(git -C * merge origin*)', 'Bash(git -C * merge master*)', 'Bash(git -C * merge main*)',
  'Bash(git -C * -c *)', 'Bash(git -C * --config-env*)', 'Bash(git -C * config -*)', 'Bash(git -C * config remote.*)', 'Bash(git -C * config alias.*)',
  'Bash(git -C * config core.*)', 'Bash(git -C * config url.*)', 'Bash(git -C * config credential*)', 'Bash(git -C * config include*)', 'Bash(git -C * config push.*)',
  'Bash(git -C * push -f*)', 'Bash(git -C * push -d*)', 'Bash(git -C * push --*)', 'Bash(git -C * push -uf*)', 'Bash(git -C * push -ud*)',
  'Bash(git -C * push -u -*)', 'Bash(git -C * push -u origin * -*)',
  ...['m', 'H', 'r', 't', 'b'].map((letter) => 'Bash(git -C * push *:' + letter + '*)'), 'Bash(git -C * push * +*)',
  'Bash(git push -*)', 'Bash(git push origin * -*)',
  ...['m', 'H', 'r', 't', 'b'].map((letter) => 'Bash(git push *:' + letter + '*)'), 'Bash(git push * +*)',
  'Bash(git *--output*)', 'Bash(git *--no-index*.env*)', 'Bash(git *--no-index*secrets/*)',
  'Bash(gh *--admin*)', 'Bash(gh *--label*)', 'Bash(gh * -l*)', 'Bash(gh *--body-file*)', 'Bash(gh * -F*)', 'Bash(gh *--repo*)',
  'Bash(gh * -R*)', 'Bash(gh *--web*)', 'Bash(gh * -w*)', 'Bash(gh *--recover*)', 'Bash(gh api*)', 'Bash(gh auth*)',
  'Bash(gh gist*)', 'Bash(gh release*)', 'Bash(gh ext*)', 'Bash(gh alias*)', 'Bash(gh pr edit*)', 'Bash(gh pr review*)',
  'Bash(gh label*)', 'Bash(gh repo*)', 'Bash(gh workflow*)', 'Bash(gh secret*)'
];
const without = (list, entry) => {
  assert.equal(list.filter((item) => item === entry).length, 1);
  return list.filter((item) => item !== entry);
};

const OLD_STEP_2 = '2. Build on a branch named task/T-###-short-name. Never on main.';
const NEW_STEP_2 = '2. Build on a branch named task/T-###-short-name, cut from origin/master after `git fetch origin`. Never commit on master.';
const STEP_5 = '5. Only the human merges, deploys, sends anything external, or deletes data.';
const STEP_6 = '6. No change reaches master except through a pull request that the human merges with a merge commit, never squash. Agents may push only task/* and bookkeeping/* branches and open pull requests for them; that is not "sending anything external". Agents never push to master, never merge and never force-push.';
const STEP_7 = '7. Bookkeeping (agent-team/ briefs, DECISIONS, REPEATS, BACKLOG and logs) is committed on the rolling branch bookkeeping/YYYY-MM-DD in the worktree .worktrees/product-a/bookkeeping, never on master, and stays there until its pull request is merged.';
const BLOCKED_PREFIX = '- Stop and write BLOCKED in the brief';
const PR_RULE = '- Every change, bookkeeping included, reaches master only through a pull request the human merges. Never commit on master, push to master, merge, or force-push.';

test('settings', (t) => {
  const base = JSON.parse(read(join(ROOT, '.claude', 'settings.json')));
  const proposedText = read(join(HERE, 'proposed', 'settings.json'));
  const proposed = JSON.parse(proposedText);
  assert.deepEqual(Object.keys(proposed), Object.keys(base));
  assert.deepEqual(Object.keys(proposed.permissions), Object.keys(base.permissions));
  assert.deepEqual(proposed.permissions.additionalDirectories, base.permissions.additionalDirectories);
  assert.equal(NEW_ALLOW.length, 22);
  assert.equal(NEW_DENY.length, 69);
  assert.deepEqual(proposed.permissions.allow, [...without(base.permissions.allow, BROAD), ...NEW_ALLOW]);
  assert.deepEqual(proposed.permissions.deny, [...without(base.permissions.deny, OLD_MERGE), ...NEW_DENY]);
  const baseText = read(join(ROOT, '.claude', 'settings.json'));
  assert.equal(proposedText.endsWith('\n'), baseText.endsWith('\n'));
  assert.equal(baseText.includes('\r'), false);
  assert.equal(proposedText.includes('\r'), false);
  const kept = baseText.split('\n').filter((line) => !line.includes(JSON.stringify(BROAD)) && !line.includes(JSON.stringify(OLD_MERGE)));
  assert.equal(kept.length, baseText.split('\n').length - 2);
  const proposedLines = proposedText.split('\n');
  let at = 0;
  for (const line of kept) {
    at = proposedLines.indexOf(line, at);
    assert.notEqual(at, -1, 'base line missing or out of order');
    at += 1;
  }
  const baseNormal = denyPatterns(baseText);
  let proposedNormal;
  assert.doesNotThrow(() => {
    proposedNormal = denyPatterns(proposedText);
  });
  const editPaths = base.permissions.deny
    .map((entry) => entry.match(/^Edit\((.*)\)$/))
    .filter((match) => match !== null)
    .map((match) => match[1].replace(/^\.\//, ''));
  const paths = [...editPaths, 'AGENTS.md', 'src/game.js', 'agent-team/tasks/T-077.md', 'tests/a.test.js'];
  for (const path of paths) {
    assert.deepEqual(checkPaths(path + '\n', proposedNormal), checkPaths(path + '\n', baseNormal));
  }
  t.diagnostic('settings: allow -1 +' + NEW_ALLOW.length + ', deny -1 +' + NEW_DENY.length + ', base lines kept ' + kept.length + ', paths compared ' + paths.length);
});

test('agents', (t) => {
  const baseText = read(join(ROOT, 'AGENTS.md'));
  const proposedText = read(join(HERE, 'proposed', 'AGENTS.md'));
  const lines = (text) => text.split('\n').map((line) => line.replace(/\r$/, ''));
  const base = lines(baseText);
  const proposed = lines(proposedText);
  const expected = [...base];
  const step2 = expected.indexOf(OLD_STEP_2);
  assert.notEqual(step2, -1);
  expected[step2] = NEW_STEP_2;
  const step5 = expected.indexOf(STEP_5);
  assert.notEqual(step5, -1);
  expected.splice(step5 + 1, 0, STEP_6, STEP_7);
  const blocked = expected.findIndex((line) => line.startsWith(BLOCKED_PREFIX));
  assert.notEqual(blocked, -1);
  expected.splice(blocked + 1, 0, PR_RULE);
  assert.deepEqual(proposed, expected);
  assert.equal(proposed.filter((line) => line === STEP_5).length, 1);
  assert.equal(proposedText.includes('\r\n'), baseText.includes('\r\n'));
  t.diagnostic('agents: base lines ' + base.length + ', proposed lines ' + proposed.length);
});
