import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { USAGE, checkBrief, checkPaths, denyPatterns, parseArgs, report, run } from '../scripts/merge-eligibility.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REAL = denyPatterns(readFileSync(join(ROOT, '.claude', 'settings.json'), 'utf8'));
const EMPTY = denyPatterns('{"permissions":{"deny":[]}}');
const OFF_LIST = ': not on the auto-merge path list (human merge)';
const PROTECTED = ': protected (deny list in .claude/settings.json)';
const SELF = ': the eligibility check itself (human merge)';
const MONEY = ': payment or money related (human merge)';
const TESTS_ONLY = ['tests/a.test.js'];
const SCRIPTS = ['scripts/x.mjs'];

const one = (path, patterns = EMPTY) => checkPaths(path + '\n', patterns);
const fixture = (texts) => (file) => {
  if (file in texts) return texts[file];
  throw Object.assign(new Error('missing'), { code: 'ENOENT' });
};

function brief({ status = 'Status: IN REVIEW', context = '', review = '', decisions = '' } = {}) {
  return ['# T-999 Fixture', status, '', '## Context', context, '', '## Decisions', decisions, '', '## Handoff', 'done', '', '## Review', review, ''].join('\n');
}

const round = (n, verdict) => '### Review round ' + n + '\n- Verdict: ' + verdict + '\n- Notes: none';
const security = (n, verdict) => '### Security review round ' + n + '\n- Security verdict: ' + verdict;
const APPROVED = round(1, 'CHANGES NEEDED') + '\n' + round(2, 'APPROVE');

test('a. allowed paths give no reason', () => {
  for (const path of ['scripts/x.mjs', 'scripts/x.js', 'tests/deep/y.test.js', 'tests/y.mjs', 'agent-team/FEATURE_MAP.md', 'agent-team/evidence/T-001/a b.png']) {
    assert.deepEqual(one(path, REAL), [], path);
  }
});

test('b. player-facing, protected and top-level paths are off the auto-merge path list', () => {
  const paths = ['src/game.js', 'index.html', 'sim/balance.mjs', 'scenarios/a.json', 'expected/a.json', 'docs/PLAN.md', 'agent-team/design/DESIGN.md', 'agent-team/ROADMAP.md', 'agent-team/evals/cases/x.md', 'agent-team/plans/p.md', 'AGENTS.md', 'package.json', 'package-lock.json', 'scripts/guards.sh', 'scripts/sub/x.mjs', '.github/workflows/a.yml', '.claude/settings.json', 'README.md'];
  for (const path of paths) assert.ok(one(path).includes(path + OFF_LIST), path);
});

test('c. path probes each give at least one reason', () => {
  const probes = ['Scripts/x.mjs', 'SRC/game.js', 'agent-team/DESIGN/x.md', 'agent-team/roadmap.md', 'scripts%2Fx.mjs', 'scripts%5Cx.mjs', 'SCRIPT~1/x.mjs', 'tests/a.js::$DATA', 'tests/a.js:s.js', 'tests/../src/game.js', 'tests/./a.js', '/scripts/x.mjs', 'scripts//x.mjs', 'tests/a.js.', 'tests/a.js '];
  for (const path of probes) assert.notEqual(one(path, REAL).length, 0, JSON.stringify(path));
});

test('d. the deny list in .claude/settings.json protects its Edit entries, compared lower-cased', () => {
  for (const path of ['tests/serve.test.js', 'tests/child-process.test.js', 'scripts/handoff-check.mjs', 'TESTS/Serve.test.js']) {
    assert.ok(one(path, REAL).includes(path + PROTECTED), path);
  }
  assert.deepEqual(one('tests/brief-template.test.js', REAL), []);
  const star = denyPatterns('{"permissions":{"deny":["Edit(./tests/*.test.js)"]}}');
  assert.deepEqual(one('tests/a.test.js', star), ['tests/a.test.js' + PROTECTED]);
  assert.deepEqual(one('tests/sub/a.test.js', star), []);
  const deep = denyPatterns('{"permissions":{"deny":["Edit(./agent-team/evidence/**)"]}}');
  assert.deepEqual(one('agent-team/evidence/T-1/x.txt', deep), ['agent-team/evidence/T-1/x.txt' + PROTECTED]);
  assert.deepEqual(denyPatterns('{"permissions":{"deny":["Read(./tests/**)","Bash(git *)"]}}'), []);
});

test('e. the check itself is human-merged even with an empty deny list', () => {
  for (const path of ['scripts/merge-eligibility.mjs', 'tests/merge-eligibility.test.js']) assert.deepEqual(one(path), [path + SELF]);
});

test('f. payment and money paths are human-merged; display and replay are not', () => {
  for (const path of ['tests/payment.test.js', 'scripts/price-check.mjs', 'agent-team/evidence/T-1/Wallet.txt', 'tests/currency/x.js', 'tests/in-app-purchase.test.js']) {
    assert.deepEqual(one(path), [path + MONEY], path);
  }
  assert.deepEqual(one('tests/display.test.js'), []);
  assert.deepEqual(one('tests/replay.test.js'), []);
});

test('g. unreadable lines, an empty list and CRLF line ends', () => {
  const text = 'tests/a.js\n"tests/\\303\\251.js"\ntests/b\\c.js\ntests/a\tb.js\n\n tests/c.js\n';
  const reasons = checkPaths(text, EMPTY);
  assert.deepEqual(reasons, [2, 3, 4, 6].map((n) => 'path cannot be read safely: line ' + n));
  assert.ok(reasons.every((reason) => !reason.includes('tests/')));
  assert.deepEqual(checkPaths('\n\r\n\n', EMPTY), ['no changed files listed']);
  assert.deepEqual(checkPaths('tests/a.js\r\nagent-team/x.md\r\n', EMPTY), []);
});

test('h. an approved brief in review with tests-only paths gives no reason', () => {
  assert.deepEqual(checkBrief(brief({ review: APPROVED }), TESTS_ONLY), []);
});

test('i. a Status other than IN REVIEW is named in the reason', () => {
  for (const value of ['DONE', 'READY', 'BLOCKED']) {
    assert.deepEqual(checkBrief(brief({ status: 'Status: ' + value, review: APPROVED }), TESTS_ONLY), ['brief Status is ' + value + ', not IN REVIEW']);
  }
  assert.deepEqual(checkBrief(brief({ status: 'Owner role: owner', review: APPROVED }), TESTS_ONLY), ['brief Status is missing, not IN REVIEW']);
});

test('j. the last review round must start with APPROVE', () => {
  const check = (review) => checkBrief(brief({ review }), TESTS_ONLY);
  assert.deepEqual(check('(reviewer fills in)'), ['no review round recorded']);
  assert.deepEqual(check(round(1, 'APPROVE') + '\n' + round(2, 'CHANGES NEEDED')), ['last review round is not APPROVE']);
  assert.deepEqual(check(round(1, 'APPROVED')), ['last review round is not APPROVE']);
  assert.deepEqual(check(round(1, 'APPROVE') + '\n### Review round 2\n- Notes: none'), ['last review round is not APPROVE']);
  assert.deepEqual(check(round(1, 'APPROVE (notes)')), []);
});

test('k. security review: required for scripts/, and its last round must start with APPROVE', () => {
  const check = (review, paths) => checkBrief(brief({ review: APPROVED + review }), paths);
  assert.deepEqual(check('', SCRIPTS), ['security review required (the diff changes scripts/) but none recorded']);
  assert.deepEqual(check('\n' + security(1, 'CHANGES NEEDED'), SCRIPTS), ['last security review is not APPROVE']);
  assert.deepEqual(check('\n' + security(1, 'APPROVE'), SCRIPTS), []);
  assert.deepEqual(check('', TESTS_ONLY), []);
  assert.deepEqual(check('\n' + security(1, 'REJECT'), TESTS_ONLY), ['last security review is not APPROVE']);
});

test('l. a recorded design review makes the change human-merged', () => {
  const review = APPROVED + '\n### Design Review round 1\n- Design verdict: APPROVE';
  assert.deepEqual(checkBrief(brief({ review }), TESTS_ONLY), ['a design review is recorded, so the change is player-facing (human merge)']);
});

test('m. a failed handoff check in Review blocks; a pass or a FAIL line elsewhere does not', () => {
  assert.deepEqual(checkBrief(brief({ review: APPROVED + '\nHandoff check: FAIL, latest code commit is abc1234' }), TESTS_ONLY), ['handoff check failed']);
  assert.deepEqual(checkBrief(brief({ review: APPROVED + '\n- Handoff check: FAIL, latest code commit is abc1234' }), TESTS_ONLY), ['handoff check failed']);
  assert.deepEqual(checkBrief(brief({ review: APPROVED + '\nHandoff check (run-task 7a): PASS, names abc1234' }), TESTS_ONLY), []);
  assert.deepEqual(checkBrief(brief({ review: APPROVED, context: 'Handoff check: FAIL, earlier run' }), TESTS_ONLY), []);
});

test('n. an open question for the human in Decisions blocks; an agent decision does not', () => {
  const QUESTION = 'the brief has a question for the human (human merge)';
  assert.deepEqual(checkBrief(brief({ review: APPROVED, decisions: '- Open question for the human: which one?' }), TESTS_ONLY), [QUESTION]);
  assert.deepEqual(checkBrief(brief({ review: APPROVED, decisions: 'Open question for the human: which one?' }), TESTS_ONLY), [QUESTION]);
  assert.deepEqual(checkBrief(brief({ review: APPROVED, context: '- Open question for the human: which one?' }), TESTS_ONLY), []);
  assert.deepEqual(checkBrief(brief({ review: APPROVED, decisions: '- Agent decision, 2026-12-02: x. Options: x, y. Why: z. Undo: w.' }), TESTS_ONLY), []);
});

test('o. a review round heading outside the Review section does not count', () => {
  assert.deepEqual(checkBrief(brief({ context: round(1, 'APPROVE'), review: '(reviewer fills in)' }), TESTS_ONLY), ['no review round recorded']);
});

test('p. report gives the result lines and exit code', () => {
  assert.deepEqual(report([], true), { lines: ['ELIGIBLE'], code: 0 });
  assert.deepEqual(report([], false), { lines: ['ELIGIBLE (paths only, review records not checked)'], code: 0 });
  const reasons = checkPaths('src/game.js\ntests/payment.test.js\n', EMPTY);
  reasons.push(...checkBrief(brief({ status: 'Status: DONE' }), ['src/game.js']));
  assert.deepEqual(report(reasons, true), {
    lines: ['NOT ELIGIBLE', '- src/game.js' + OFF_LIST, '- tests/payment.test.js' + MONEY, '- brief Status is DONE, not IN REVIEW', '- no review round recorded'],
    code: 1,
  });
});

test('q. parseArgs and run: usage errors, unreadable files, bad settings and full runs', () => {
  const SETTINGS = '{"permissions":{"deny":["Edit(./tests/serve.test.js)"]}}';
  for (const argv of [[], ['--changed'], ['--other', 'x'], ['--changed', 'a', '--changed', 'b']]) {
    assert.equal(parseArgs(argv), null, argv.join(' '));
    assert.deepEqual(run(argv, fixture({}), 'settings'), { lines: [USAGE], code: 2 });
  }
  assert.deepEqual(parseArgs(['--changed', 'c', '--brief', 'b']), { changed: 'c', brief: 'b', settings: undefined });
  assert.deepEqual(run(['--changed', 'c'], fixture({ settings: SETTINGS }), 'settings'), { lines: ['merge-eligibility: cannot read --changed file (ENOENT)'], code: 2 });
  const noCode = () => {
    throw new Error('no code');
  };
  assert.deepEqual(run(['--changed', 'c'], noCode, 'settings'), { lines: ['merge-eligibility: cannot read --changed file (unknown)'], code: 2 });
  assert.deepEqual(run(['--changed', 'c'], fixture({ c: 'tests/a.js\n', settings: '{' }), 'settings'), { lines: ['merge-eligibility: cannot read --settings file (bad settings)'], code: 2 });
  assert.deepEqual(run(['--changed', 'c'], fixture({ c: 'tests/a.js\n', settings: '{"permissions":{}}' }), 'settings'), { lines: ['merge-eligibility: cannot read --settings file (bad settings)'], code: 2 });
  const texts = { c: 'tests/a.test.js\nagent-team/x.md\n', b: brief({ review: APPROVED }), s: SETTINGS, settings: SETTINGS };
  assert.deepEqual(run(['--changed', 'c', '--brief', 'b', '--settings', 's'], fixture(texts), 'settings'), { lines: ['ELIGIBLE'], code: 0 });
  assert.deepEqual(run(['--changed', 'c'], fixture(texts), 'settings'), { lines: ['ELIGIBLE (paths only, review records not checked)'], code: 0 });
  texts.c = 'tests/serve.test.js\nscripts/x.mjs\n';
  assert.deepEqual(run(['--changed', 'c', '--brief', 'b'], fixture(texts), 'settings'), {
    lines: ['NOT ELIGIBLE', '- tests/serve.test.js' + PROTECTED, '- security review required (the diff changes scripts/) but none recorded'],
    code: 1,
  });
});
