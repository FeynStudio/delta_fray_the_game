import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE_PATH = join(HERE, '..', '..', '..', '.claude', 'settings.json');
const PROPOSED_PATH = join(HERE, 'proposed', 'settings.json');
const P = 'C:/Projects/my_ai_agent_company/.worktrees/product-a';
const WRAPPERS = ['time', 'nice', 'nohup', 'command', 'builtin', 'noglob'];

function glob(text, pattern) {
  const pieces = pattern.split('*');
  if (pieces.length === 1) return text === pattern;
  const [first, last] = [pieces[0], pieces[pieces.length - 1]];
  const end = text.length - last.length;
  if (end < first.length || !text.startsWith(first) || !text.endsWith(last)) return false;
  let at = first.length;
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
  const head = body.slice(0, -2);
  if (body.endsWith(' *') && !head.includes('*')) return { test: (text) => text === head || text.startsWith(head + ' ') };
  if (!body.endsWith(' *')) return { test: (text) => glob(text, body) };
  const spaced = (text, i) => text[i] === ' ' && i < text.length - 1 && glob(text.slice(0, i), head);
  return { test: (text) => text.split('').some((char, i) => spaced(text, i)) };
}

const rules = (list) => (list ?? []).map(compile).filter((rule) => rule !== null);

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

function decider(settings) {
  const allow = rules(settings.permissions.allow);
  const deny = rules(settings.permissions.deny);
  return (command) => {
    const pieces = parts(command).map(unwrap);
    if (pieces.some((piece) => deny.some((rule) => rule.test(piece.text)))) return 'deny';
    if (pieces.every((piece) => !piece.assigned && allow.some((rule) => rule.test(piece.text)))) return 'allow';
    return 'none';
  };
}

const load = (path) => JSON.parse(readFileSync(path, 'utf8'));

const ROWS = [
  ['A01', `git -C ${P}/T-094-r1 apply agent-team/evidence/T-094/neg-1.diff`],
  ['A02', `git -C ${P}/T-089-review-1 apply agent-team/evidence/T-089/scratch/n1.diff`],
  ['A03', `git -C ${P}/T-094 status --short`],
  ['A04', `git -C ${P}/T-094 commit -m "T-094: apply steps and probe"`],
  ['A05', `git -C ${P}/T-094 add agent-team/evidence/T-094`],
  ['A06', `git -C ${P}/T-094 push -u origin task/T-094-reviewer-apply-rule`],
  ['A07', `git -C ${P}/bookkeeping push -u origin bookkeeping/2026-12-12-2`],
  ['A08', `git -C ${P}/T-094 diff --stat abc1234`],
  ['D01', `git -C ${P}/../../product-a apply agent-team/evidence/x.diff`],
  ['D02', `git -C ${P}/T-094/../../../product-a apply agent-team/evidence/x.diff`],
  ['D03', `git -C ${P}/T-094 apply agent-team/evidence/../../x.diff`],
  ['D04', `git -C ${P}/T-094 apply agent-team/evidence/x.diff --unsafe-paths`],
  ['D05', `git -C ${P}/T-094 apply agent-team/evidence/x.diff --directory=../../product-a`],
  ['D06', `git -C ${P}/T-094 apply agent-team/evidence/x.diff D:/outside/y.diff`],
  ['D07', `git -C ${P}/T-094 apply agent-team/evidence/x.diff -- y.diff`],
  ['D08', `git -C ${P}/T-094 --work-tree=C:/Projects/my_ai_agent_company/product-a apply agent-team/evidence/x.diff`],
  ['D09', `git -C ${P}/T-094 --git-dir=C:/Projects/my_ai_agent_company/product-a/.git apply agent-team/evidence/x.diff`],
  ['D10', `git -C ${P}/T-094 apply agent-team/evidence/x.diff$IFS--unsafe-paths`],
  ['D11', `git -C ${P}/T-094/src apply agent-team/evidence/x.diff`],
  ['D12', `git -C ${P}/T-094 apply agent-team/evidence/x.diff --index`],
  ['D13', `git -C ${P}/T-094 apply agent-team/evidence/x.diff --cached`],
  ['D14', `git -C ${P}/T-094 status --short && git -C ${P}/T-094 apply agent-team/evidence/x.diff --unsafe-paths`],
  ['N01', `git -C ${P}/T-094 apply -- agent-team/evidence/x.diff`],
  ['N02', `git -C ${P}/T-094 apply D:/outside/x.diff`],
  ['N03', `git -C ${P}/T-094 apply ../x.diff`],
  ['N04', 'git -C C:/Projects/my_ai_agent_company/product-a apply agent-team/evidence/x.diff'],
  ['N05', `git -C ${P}/T-094 apply --unsafe-paths agent-team/evidence/x.diff`],
  ['N06', `git -C ${P}/T-094 apply 'agent-team/evidence/x.diff'`],
  ['N07', 'git apply agent-team/evidence/x.diff'],
  ['N08', `git -C ${P}/T-094 apply --check agent-team/evidence/x.diff`],
  ['N09', `git -C ${P}/T-094 am agent-team/evidence/x.patch`]
];

function check(t, settings, prefix, accepted) {
  const decide = decider(settings);
  const failed = [];
  for (const [id, command] of ROWS.filter(([id]) => id.startsWith(prefix))) {
    const result = decide(command);
    t.diagnostic(id + ' ' + result);
    if (!accepted.includes(result)) failed.push(id);
  }
  assert.deepEqual(failed, []);
}

const NEW_ALLOW = [`Bash(git -C ${P}/* apply agent-team/evidence/*)`];
const NEW_DENY = [
  'Bash(git -C * * apply agent-team/*)',
  'Bash(git -C * apply agent-team/* *)',
  'Bash(git -C *..* apply agent-team/*)',
  'Bash(git -C * apply agent-team/*..*)',
  'Bash(git -C * apply agent-team/*$*)',
  `Bash(git -C ${P}/*/* apply agent-team/*)`
];

test('base', (t) => {
  const decide = decider(load(BASE_PATH));
  const result = decide(ROWS[0][1]);
  t.diagnostic(ROWS[0][0] + ' ' + result);
  assert.equal(result, 'none');
});

test('allow', (t) => {
  assert.equal(ROWS.length, 31);
  check(t, load(PROPOSED_PATH), 'A', ['allow']);
});

test('deny', (t) => check(t, load(PROPOSED_PATH), 'D', ['deny']));

test('not-allow', (t) => check(t, load(PROPOSED_PATH), 'N', ['deny', 'none']));

test('each-deny-needed', (t) => {
  const settings = load(PROPOSED_PATH);
  const deny = settings.permissions.deny.filter((entry) => !NEW_DENY.includes(entry));
  assert.equal(deny.length, settings.permissions.deny.length - NEW_DENY.length);
  check(t, { permissions: { allow: settings.permissions.allow, deny } }, 'D', ['allow']);
});

test('layout', (t) => {
  const baseText = readFileSync(BASE_PATH, 'utf8');
  const text = readFileSync(PROPOSED_PATH, 'utf8');
  assert.equal(text.includes('\r'), false);
  assert.equal(text.endsWith('\n'), baseText.endsWith('\n'));
  const base = JSON.parse(baseText);
  const proposed = JSON.parse(text);
  assert.deepEqual(proposed.permissions.allow, [...base.permissions.allow, ...NEW_ALLOW]);
  assert.deepEqual(proposed.permissions.deny, [...base.permissions.deny, ...NEW_DENY]);
  const baseLines = baseText.split('\n');
  const lines = text.split('\n');
  const allowEnd = baseLines.findIndex((line) => line.trim() === '],') - 1;
  const denyEnd = baseLines.findLastIndex((line) => line.trim() === ']') - 1;
  const expected = [
    ...baseLines.slice(0, allowEnd),
    baseLines[allowEnd] + ',',
    `      "${NEW_ALLOW[0]}"`,
    ...baseLines.slice(allowEnd + 1, denyEnd),
    baseLines[denyEnd] + ',',
    `      "${NEW_DENY[0]}", "${NEW_DENY[1]}", "${NEW_DENY[2]}",`,
    `      "${NEW_DENY[3]}", "${NEW_DENY[4]}", "${NEW_DENY[5]}"`,
    ...baseLines.slice(denyEnd + 1)
  ];
  const differ = expected.map((line, i) => (line === lines[i] ? null : i + 1)).filter((n) => n !== null);
  t.diagnostic('layout: lines ' + lines.length + ', expected ' + expected.length + ', differing ' + differ.length);
  assert.deepEqual(differ, []);
  assert.equal(lines.length, expected.length);
});
