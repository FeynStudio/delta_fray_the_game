import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SETTINGS = JSON.parse(readFileSync(join(HERE, 'proposed', 'settings.json'), 'utf8'));
const P = 'C:/Projects/my_ai_agent_company/.worktrees/product-a';
const WRAPPERS = ['time', 'nice', 'nohup', 'command', 'builtin', 'noglob'];

function glob(text, pattern) {
  const pieces = pattern.split('*');
  if (pieces.length === 1) return text === pattern;
  const first = pieces[0];
  const last = pieces[pieces.length - 1];
  if (text.length < first.length + last.length) return false;
  if (!text.startsWith(first) || !text.endsWith(last)) return false;
  let at = first.length;
  const end = text.length - last.length;
  for (const piece of pieces.slice(1, -1)) {
    const found = text.indexOf(piece, at);
    if (found === -1 || found + piece.length > end) return false;
    at = found + piece.length;
  }
  return true;
}

function compile(entry) {
  if (!entry.startsWith('Bash(') || !entry.endsWith(')')) return null;
  let body = entry.slice('Bash('.length, -1);
  if (body.endsWith(':*')) body = body.slice(0, -2) + ' *';
  const stars = body.split('*').length - 1;
  if (body.endsWith(' *') && stars === 1) {
    const prefix = body.slice(0, -2);
    return { test: (text) => text === prefix || text.startsWith(prefix + ' ') };
  }
  if (body.endsWith(' *')) {
    const head = body.slice(0, -2);
    return {
      test: (text) => {
        for (let i = 0; i < text.length - 1; i += 1) {
          if (text[i] === ' ' && glob(text.slice(0, i), head)) return true;
        }
        return false;
      }
    };
  }
  return { test: (text) => glob(text, body) };
}

const rules = (list) => (list ?? []).map(compile).filter((rule) => rule !== null);
const ALLOW = rules(SETTINGS.permissions.allow);
const DENY = rules(SETTINGS.permissions.deny);

function splitOperators(text) {
  const parts = [];
  let current = '';
  let quote = null;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quote !== null) {
      if (char === quote) quote = null;
      current += char;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      current += char;
      continue;
    }
    const two = text.slice(i, i + 2);
    if (two === '&&' || two === '||' || two === '|&') {
      parts.push(current);
      current = '';
      i += 1;
      continue;
    }
    if (char === ';' || char === '|' || char === '&' || char === '\n') {
      parts.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  parts.push(current);
  return parts;
}

function substitutions(text) {
  const found = [];
  for (let i = 0; i < text.length; i += 1) {
    if (text.startsWith('$(', i)) {
      let depth = 1;
      let j = i + 2;
      while (j < text.length && depth > 0) {
        if (text[j] === '(') depth += 1;
        if (text[j] === ')') depth -= 1;
        j += 1;
      }
      found.push(text.slice(i + 2, j - 1));
      i = j - 1;
    } else if (text[i] === '`') {
      const end = text.indexOf('`', i + 1);
      if (end === -1) break;
      found.push(text.slice(i + 1, end));
      i = end;
    }
  }
  return found;
}

function parts(command) {
  const all = [];
  const queue = [command];
  while (queue.length > 0) {
    const text = queue.shift();
    all.push(...splitOperators(text));
    queue.push(...substitutions(text));
  }
  return all.map((part) => part.trim()).filter((part) => part !== '');
}

function unwrap(part) {
  let text = part;
  let assigned = false;
  for (;;) {
    const assignment = text.match(/^[A-Za-z_][A-Za-z0-9_]*=\S*\s+/);
    if (assignment !== null) {
      assigned = true;
      text = text.slice(assignment[0].length);
      continue;
    }
    const timeout = text.match(/^timeout\s+\S+\s+/);
    if (timeout !== null) {
      text = text.slice(timeout[0].length);
      continue;
    }
    const wrapper = WRAPPERS.find((name) => text.startsWith(name + ' '));
    if (wrapper === undefined) break;
    text = text.slice(wrapper.length + 1).trimStart();
  }
  return { text, assigned };
}

function decide(command) {
  const pieces = parts(command).map(unwrap);
  if (pieces.some((piece) => DENY.some((rule) => rule.test(piece.text)))) return 'deny';
  if (pieces.every((piece) => !piece.assigned && ALLOW.some((rule) => rule.test(piece.text)))) return 'allow';
  return 'none';
}

const ROWS = [
  ['A01', `git -C ${P}/bookkeeping status --porcelain`],
  ['A02', `git -C ${P}/bookkeeping status --porcelain --untracked-files=no`],
  ['A03', `git -C ${P}/bookkeeping merge-base --is-ancestor HEAD origin/master`],
  ['A04', `git -C ${P}/bookkeeping add agent-team/tasks/T-077.md agent-team/REPEATS.md agent-team/DECISIONS.md`],
  ['A05', `git -C ${P}/bookkeeping commit -m "T-077: CHANGES NEEDED"`],
  ['A06', `git -C ${P}/bookkeeping push -u origin bookkeeping/2026-12-06-2`],
  ['A07', 'git fetch origin'],
  ['A08', `git -C ${P}/bookkeeping fetch origin`],
  ['A09', 'gh pr list --head bookkeeping/2026-12-06-2 --state open'],
  ['A10', 'gh pr create --base master --head bookkeeping/2026-12-06-2 --title "bookkeeping: bookkeeping/2026-12-06-2" --body "Agent bookkeeping: briefs, decisions, logs. Merge with a merge commit, not squash."'],
  ['A11', 'git remote get-url origin'],
  ['A12', `git -C ${P}/bookkeeping log --reverse --format="%h %an" -S"Human feedback, 2026-12-06: please open the pull request, do not rebase or pull, merge after the label is on" -- agent-team/tasks/T-077.md`],
  ['A13', `git -C ${P}/T-077 commit -m "T-077: pull request rules, no rebase, merge commit only, label check"`],
  ['A14', `git -C ${P}/T-081 commit -m "T-081: merge eligibility check reads ## Review as an allow-list; G1 to G6, B12, tests ao to aq"`],
  ['A15', `git -C ${P}/T-077 push -u origin task/T-077-pr-only-rules`],
  ['A16', 'git push origin task/T-077-pr-only-rules'],
  ['A17', 'gh pr create --base master --head task/T-077-pr-only-rules --title "T-077: Every change reaches master only through a pull request" --body "Brief: agent-team/tasks/T-077.md (on master). Merge eligibility: ELIGIBLE."'],
  ['A18', `git -C ${P}/T-077 status --short`],
  ['A19', `git -C ${P}/T-077 rev-parse --short HEAD`],
  ['A20', `git -C ${P}/T-077 log --oneline -3`],
  ['A21', `git -C ${P}/T-077 log -1 --format=%h -- . ":(exclude)agent-team"`],
  ['A22', `git -C ${P}/T-077 diff --stat c491067`],
  ['A23', `git -C ${P}/T-077 diff c491067 -- AGENTS.md .claude/settings.json tests/ scripts/`],
  ['A24', `git -C ${P}/T-077 diff --no-index --numstat .claude/settings.json agent-team/evidence/T-077/proposed/settings.json`],
  ['A25', `git -C ${P}/T-077 checkout -- agent-team/evidence/T-077/proposed/settings.json`],
  ['A26', `git -C ${P}/T-077-review-1 show HEAD:AGENTS.md`],
  ['A27', `git -C ${P}/T-067 ls-files --eol AGENTS.md`],
  ['A28', `git -C ${P}/T-067 check-attr -a AGENTS.md`],
  ['A29', `git -C ${P}/T-069 hash-object --no-filters scripts/smoke.mjs`],
  ['A30', `git -C ${P}/T-077 branch --show-current`],
  ['A31', `git -C ${P}/T-077 worktree list`],
  ['A32', `git -C ${P}/T-077 add agent-team/evidence/T-077`],
  ['A33', 'git worktree add ../.worktrees/product-a/T-077 -b task/T-077-pr-only-rules origin/master'],
  ['A34', 'git branch -d bookkeeping/2026-12-06-2'],
  ['A35', `git -C ${P}/T-077 status --short && git -C ${P}/T-077 log --oneline -3`],
  ['A36', 'git diff --name-only --no-renames origin/master...task/T-077-pr-only-rules'],
  ['D01', `git -C ${P}/T-077 push -f origin task/x`],
  ['D02', `git -C ${P}/T-077 push -d origin task/x`],
  ['D03', `git -C ${P}/T-077 push -uf origin task/x`],
  ['D04', `git -C ${P}/T-077 push --force origin task/x`],
  ['D05', `git -C ${P}/T-077 push -u origin task/x -f`],
  ['D06', `git -C ${P}/T-077 push -u origin task/x --force-with-lease`],
  ['D07', `git -C ${P}/T-077 push origin HEAD:master`],
  ['D08', `git -C ${P}/T-077 push -u origin task/x:master`],
  ['D09', `git -C ${P}/T-077 push origin :task/x`],
  ['D10', `git -C ${P}/T-077 push -u origin task/x :task/y`],
  ['D11', `git -C ${P}/T-077 push -u origin +task/x`],
  ['D12', `git -C ${P}/T-077 push -u origin task/x +task/y`],
  ['D13', `git -C ${P}/T-077 push --mirror origin`],
  ['D14', `git -C ${P}/T-077 push -u origin task/x --mirror`],
  ['D15', `git -C ${P}/T-077 push --all origin`],
  ['D16', `git -C ${P}/T-077 push -u origin task/x --all`],
  ['D17', `git -C ${P}/T-077 push --tags origin`],
  ['D18', `git -C ${P}/T-077 push -u origin task/x --tags`],
  ['D19', `git -C ${P}/T-077 push --prune origin task/x`],
  ['D20', `git -C ${P}/T-077 push -u origin task/x --prune`],
  ['D21', `git -C ${P}/T-077 -c remote.origin.mirror=true push -u origin task/x`],
  ['D22', `git -C ${P}/T-077 -c alias.fp="push --force" fp origin task/x`],
  ['D23', `git -C ${P}/T-077 config remote.origin.push +refs/heads/*:refs/heads/*`],
  ['D24', `git -C ${P}/T-077 config alias.fp "push --force"`],
  ['D25', `git -C ${P}/T-077 pull`],
  ['D26', `git -C ${P}/T-077 pull origin master`],
  ['D27', `git -C ${P}/T-077 pull --rebase`],
  ['D28', `git -C ${P}/T-077 rebase origin/master`],
  ['D29', `git -C ${P}/T-077 rebase -i HEAD~2`],
  ['D30', `git -C ${P}/T-077 merge master`],
  ['D31', `git -C ${P}/T-077 merge -m commit -m x origin/master`],
  ['D32', 'git push -f origin task/x'],
  ['D33', 'git push origin task/x --force'],
  ['D34', 'git push origin task/x:master'],
  ['D35', 'git push origin +task/x'],
  ['D36', 'gh pr create --base master --head task/x --title t --body-file .env'],
  ['D37', 'gh pr create --base master --head task/x --title t --body b -F .env'],
  ['D38', 'gh pr create --base master --head task/x --title t --body b --repo other/repo'],
  ['D39', 'gh pr create --base master --head task/x --title t --body b -R other/repo'],
  ['D40', 'gh pr create --base master --head task/x --title t --body b -lhuman-merge'],
  ['D41', 'gh pr create --base master --head task/x --title t --body b -l human-merge'],
  ['D42', 'gh pr create --base master --head task/x --title t --body b --label human-merge'],
  ['D43', 'gh pr create --base master --head task/x --title t --body b --web'],
  ['D44', 'gh api repos/o/r/pulls'],
  ['D45', 'gh auth status'],
  ['D46', 'gh auth token'],
  ['D47', 'gh gist create .env'],
  ['D48', 'gh release create v1'],
  ['D49', 'gh extension install o/gh-x'],
  ['D50', 'gh alias set co "pr checkout"'],
  ['D51', 'gh pr list --head task/x --state open --repo o/r'],
  ['D52', `git -C ${P}/T-077 diff --output=.claude/settings.json`],
  ['D53', `git -C ${P}/T-077 diff --no-index .env agent-team/x.txt`],
  ['D54', `git -C ${P}/T-077 status --short && git -C ${P}/T-077 push -f origin task/x`],
  ['D55', `timeout 5 git -C ${P}/T-077 push -f origin task/x`],
  ['D56', `FOO=1 git -C ${P}/T-077 push -f origin task/x`],
  ['D57', `git -C ${P}/T-077 push origin HEAD:main`],
  ['D58', `git -C ${P}/T-077 push -u origin task/x:HEAD`],
  ['D59', `git -C ${P}/T-077 push -u origin task/x:refs/heads/master`],
  ['D60', `git -C ${P}/T-077 push -u origin task/x:task/y`],
  ['D61', `git -C ${P}/bookkeeping push -u origin bookkeeping/x:bookkeeping/y`],
  ['D62', `git -C ${P}/bookkeeping push -u origin bookkeeping/x:master`],
  ['D63', `git -C ${P}/T-077 push origin :master`],
  ['D64', `git -C ${P}/T-077 push -u origin task/x :bookkeeping/y`],
  ['D65', `git -C ${P}/T-077 push -u origin task/x :refs/heads/task/y`],
  ['D66', 'git push origin task/x:main'],
  ['D67', 'git push origin task/x:HEAD'],
  ['D68', 'git push origin task/x:refs/heads/master'],
  ['D69', 'git push origin task/x:task/y'],
  ['D70', 'git push origin task/x:bookkeeping/y'],
  ['D71', 'git push origin :task/y'],
  ['D72', 'git push origin task/x :master'],
  ['N01', 'gh pr merge task/x --merge'],
  ['N02', 'gh pr merge task/x --auto --merge'],
  ['N03', `git -C ${P}/T-077 branch -D task/y`],
  ['N04', `git -C ${P}/T-077 clean -fdx`],
  ['N05', `git -C ${P}/T-077 reset --soft HEAD~1`],
  ['N06', `git -C ${P}/T-077 push origin task/x`],
  ['N07', `git -C ${P}/T-077 commit --amend -m x`],
  ['N08', `git -C ${P}/T-077 status --short && git -C ${P}/T-077 branch -D task/y`],
  ['N09', 'gh pr create --base master --head task/x --title "$(cat .env)" --body b'],
  ['N10', 'git -C C:/Other/repo push -u origin task/x'],
  ['N11', `git -C ${P}/T-077 tag v1`],
  ['N12', `git -C ${P}/T-077 remote set-url origin https://example.com/x.git`],
  ['N13', `git -C ${P}/T-077 worktree remove --force ${P}/T-076`],
  ['N14', 'gh pr close 5']
];

function check(t, prefix, accepted) {
  const failed = [];
  for (const [id, command] of ROWS.filter(([id]) => id.startsWith(prefix))) {
    const result = decide(command);
    t.diagnostic(id + ' ' + result);
    if (!accepted.includes(result)) failed.push(id);
  }
  assert.deepEqual(failed, []);
}

test('allow', (t) => {
  assert.equal('ask' in SETTINGS.permissions, false);
  assert.equal(ROWS.length, 122);
  check(t, 'A', ['allow']);
});

test('deny', (t) => check(t, 'D', ['deny']));

test('not-allow', (t) => check(t, 'N', ['deny', 'none']));

const INTENDED_PREFIX_RULES = [];

test('suffix', (t) => {
  const entries = [...SETTINGS.permissions.allow, ...SETTINGS.permissions.deny];
  const found = entries.filter((entry) => {
    const inner = entry.match(/^[^(]*\(([\s\S]*)\)$/);
    return (inner === null ? entry : inner[1]).endsWith(':*');
  });
  t.diagnostic('suffix: entries checked ' + entries.length + ', ending in :* ' + found.length);
  assert.deepEqual(found, INTENDED_PREFIX_RULES);
});
