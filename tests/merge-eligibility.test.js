import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { USAGE, checkBrief, checkBriefQuestions, checkPaths, checkRecord, denyPatterns, parseArgs, report, run } from '../scripts/merge-eligibility.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REAL = denyPatterns(readFileSync(join(ROOT, '.claude', 'settings.json'), 'utf8'));
const EMPTY = denyPatterns('{"permissions":{"deny":[]}}');
const OFF_LIST = ': not on the auto-merge path list (human merge)';
const PROTECTED = ': protected (deny list in .claude/settings.json)';
const SELF = ': the eligibility check itself (human merge)';
const MONEY = ': payment or money related (human merge)';
const TESTS_ONLY = ['tests/a.test.js'];
const OUTSIDE = 'a review round heading or verdict line is outside ## Review';
const NOT_REVIEW = 'a heading reads Review but is not exactly ## Review';
const HIDDEN = 'the brief has HTML, an entity, a code fence, a heading underline or a lone CR the check cannot read safely';
const UNREAD = 'a line in ## Review is not in the fixed review-record form';
const NOT_APPROVE = 'last review round is not APPROVE';
const QUESTION = 'the brief has a question for the human (human merge)';
const DESIGN = 'a design review is recorded, so the change is player-facing (human merge)';
const LABEL = 'brief Status label is not exactly "Status:"';
const SCRIPTS = ['scripts/x.mjs'];
const NO_RECORD = 'no review record given (--record); review rounds are not read from the brief';

const one = (path, patterns = EMPTY) => checkPaths(path + '\n', patterns);
const deny = (...entries) => JSON.stringify({ permissions: { deny: entries } });
const BAD_SETTINGS = { lines: ['merge-eligibility: cannot read --settings file (bad settings)'], code: 2 };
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
  assert.deepEqual(one('tests/brief-template.test.js', REAL), ['tests/brief-template.test.js' + OFF_LIST]);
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

test('j. the last review round must be exactly APPROVE', () => {
  const check = (review) => checkBrief(brief({ review }), TESTS_ONLY);
  assert.deepEqual(check('(reviewer fills in)'), ['no review round recorded']);
  assert.deepEqual(check(round(1, 'APPROVE') + '\n' + round(2, 'CHANGES NEEDED')), ['last review round is not APPROVE']);
  assert.deepEqual(check(round(1, 'APPROVED')), ['last review round is not APPROVE', UNREAD]);
  assert.deepEqual(check(round(1, 'APPROVE') + '\n### Review round 2\n- Notes: none'), ['last review round is not APPROVE']);
  assert.deepEqual(check(round(1, 'APPROVE (notes)')), ['last review round is not APPROVE', UNREAD]);
});

test('k. security review: required for scripts/, and its last round must start with APPROVE', () => {
  const check = (review, paths) => checkBrief(brief({ review: APPROVED + review }), paths);
  assert.deepEqual(check('', SCRIPTS), ['security review required (the diff changes scripts/) but none recorded']);
  assert.deepEqual(check('', ['Scripts/x.mjs']), ['security review required (the diff changes scripts/) but none recorded']);
  assert.deepEqual(check('\n' + security(1, 'CHANGES NEEDED'), SCRIPTS), ['last security review is not APPROVE']);
  assert.deepEqual(check('\n' + security(1, 'APPROVE'), SCRIPTS), []);
  assert.deepEqual(check('', TESTS_ONLY), []);
  assert.deepEqual(check('\n' + security(1, 'REJECT'), TESTS_ONLY), ['last security review is not APPROVE']);
});

test('l. a recorded design review makes the change human-merged; a design heading in another case is not read', () => {
  const review = APPROVED + '\n### Design Review round 1\n- Design verdict: APPROVE';
  assert.deepEqual(checkBrief(brief({ review }), TESTS_ONLY), ['a verdict line in ## Review is not under its own review round heading', UNREAD]);
  assert.deepEqual(checkBrief(brief({ review: APPROVED + '\n### Design review round 1\n- Design verdict: APPROVE' }), TESTS_ONLY), [DESIGN]);
});

test('m. a failed handoff check in Review blocks, a listed one is not read; a pass or a FAIL line elsewhere does not block', () => {
  assert.deepEqual(checkBrief(brief({ review: APPROVED + '\nHandoff check: FAIL, latest code commit is abc1234' }), TESTS_ONLY), ['handoff check failed']);
  assert.deepEqual(checkBrief(brief({ review: APPROVED + '\n- Handoff check: FAIL, latest code commit is abc1234' }), TESTS_ONLY), [UNREAD]);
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
  assert.deepEqual(checkBrief(brief({ context: round(1, 'APPROVE'), review: '(reviewer fills in)' }), TESTS_ONLY), ['no review round recorded', OUTSIDE]);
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
  assert.deepEqual(parseArgs(['--changed', 'c', '--brief', 'b']), { changed: 'c', brief: 'b', settings: undefined, record: undefined, head: undefined });
  assert.deepEqual(run(['--changed', 'c'], fixture({ settings: SETTINGS }), 'settings'), { lines: ['merge-eligibility: cannot read --changed file (ENOENT)'], code: 2 });
  const noCode = () => {
    throw new Error('no code');
  };
  assert.deepEqual(run(['--changed', 'c'], noCode, 'settings'), { lines: ['merge-eligibility: cannot read --changed file (unknown)'], code: 2 });
  assert.deepEqual(run(['--changed', 'c'], fixture({ c: 'tests/a.js\n', settings: '{' }), 'settings'), { lines: ['merge-eligibility: cannot read --settings file (bad settings)'], code: 2 });
  assert.deepEqual(run(['--changed', 'c'], fixture({ c: 'tests/a.js\n', settings: '{"permissions":{}}' }), 'settings'), { lines: ['merge-eligibility: cannot read --settings file (bad settings)'], code: 2 });
  const texts = { c: 'tests/a.test.js\nagent-team/x.md\n', b: brief({ review: APPROVED }), s: SETTINGS, settings: SETTINGS };
  assert.deepEqual(run(['--changed', 'c', '--brief', 'b', '--settings', 's'], fixture(texts), 'settings'), { lines: ['NOT ELIGIBLE', '- ' + NO_RECORD], code: 1 });
  assert.deepEqual(run(['--changed', 'c'], fixture(texts), 'settings'), { lines: ['ELIGIBLE (paths only, review records not checked)'], code: 0 });
  texts.c = 'tests/serve.test.js\nscripts/x.mjs\n';
  assert.deepEqual(run(['--changed', 'c', '--brief', 'b'], fixture(texts), 'settings'), {
    lines: ['NOT ELIGIBLE', '- tests/serve.test.js' + PROTECTED, '- security review required (the diff changes scripts/) but none recorded', '- ' + NO_RECORD],
    code: 1,
  });
});

test('r. briefs, DECISIONS, REPEATS, the spec runners and the brief and game-rule tests are human-merged', () => {
  const games = ['config', 'flash-rate', 'game', 'hits', 'input', 'movement', 'render', 'rules', 'score', 'spawn', 'turns'].map((name) => 'tests/' + name + '.test.js');
  const paths = ['agent-team/tasks/T-060.md', 'agent-team/tasks/T-063.md', 'agent-team/tasks/_TEMPLATE.md', 'agent-team/DECISIONS.md', 'agent-team/REPEATS.md', 'agent-team/decisions.md', 'scripts/run-scenario.mjs', 'scripts/smoke.mjs', 'tests/brief-template.test.js', 'tests/review-exclude.test.js', ...games];
  for (const path of paths) assert.ok(one(path, REAL).includes(path + OFF_LIST), path);
  assert.deepEqual(one('agent-team/BACKLOG.md', REAL), []);
  assert.deepEqual(one('agent-team/FEATURE_MAP.md', REAL), []);
  const texts = { c: 'agent-team/tasks/T-060.md\nscripts/run-scenario.mjs\n', settings: deny() };
  assert.deepEqual(run(['--changed', 'c'], fixture(texts), 'settings'), {
    lines: ['NOT ELIGIBLE', '- agent-team/tasks/T-060.md' + OFF_LIST, '- scripts/run-scenario.mjs' + OFF_LIST],
    code: 1,
  });
});

test('s. only exactly APPROVE passes as a verdict value', () => {
  const NOT_APPROVE = ['last review round is not APPROVE'];
  const check = (review) => checkBrief(brief({ review }), TESTS_ONLY);
  assert.deepEqual(check(round(1, 'APPROVE | CHANGES NEEDED | REJECT')), [...NOT_APPROVE, UNREAD]);
  assert.deepEqual(check(APPROVED + '\n' + security(1, 'APPROVE | CHANGES NEEDED | REJECT')), ['last security review is not APPROVE', UNREAD]);
  for (const value of ['APPROVE.', 'approve', 'APPROVE(notes)']) assert.deepEqual(check(round(1, value)), [...NOT_APPROVE, UNREAD], value);
  assert.deepEqual(check(round(1, 'APPROVE   ')), [UNREAD]);
  assert.deepEqual(check(round(1, 'APPROVE (notes)')), [...NOT_APPROVE, UNREAD]);
  assert.deepEqual(check(round(1, 'APPROVE') + '\n- Verdict: CHANGES NEEDED'), NOT_APPROVE);
});

test('t. round headings in another case or indented, and verdicts with other list markers, are not read', () => {
  const NOT_APPROVE = ['last review round is not APPROVE'];
  const STRAY = 'a verdict line in ## Review is not under its own review round heading';
  const check = (review) => checkBrief(brief({ review }), TESTS_ONLY);
  assert.deepEqual(check(round(1, 'APPROVE') + '\n### Review Round 2\n- Verdict: CHANGES NEEDED'), [...NOT_APPROVE, UNREAD]);
  assert.deepEqual(check(APPROVED + '\n### Security Review round 1\n- Security verdict: REJECT'), [STRAY, UNREAD]);
  assert.deepEqual(check('### REVIEW ROUND 1\n- Verdict: APPROVE'), ['no review round recorded', STRAY, UNREAD]);
  assert.deepEqual(check('  ### Review round 1\n- Verdict: APPROVE'), ['no review round recorded', STRAY, UNREAD]);
  for (const line of ['* Verdict: CHANGES NEEDED', '  - verdict: CHANGES NEEDED']) assert.deepEqual(check(round(1, 'APPROVE') + '\n' + line), [UNREAD], line);
});

test('u. a verdict line not under its own review round heading blocks', () => {
  const STRAY = ['a verdict line in ## Review is not under its own review round heading'];
  const check = (review) => checkBrief(brief({ review }), TESTS_ONLY);
  assert.deepEqual(check('- Verdict: APPROVE\n' + APPROVED), STRAY);
  assert.deepEqual(check(round(1, 'APPROVE') + '\n- Security verdict: APPROVE'), STRAY);
  assert.deepEqual(check(APPROVED + '\n### Notes\n- Verdict: APPROVE'), [UNREAD]);
  assert.deepEqual(checkBrief(brief({ review: APPROVED }) + '\n## Review\n- Verdict: APPROVE\n', TESTS_ONLY), [UNREAD]);
});

test('v. only the first exact ## Review starts the record, and every line after it must be in the fixed form', () => {
  const NOT_APPROVE = ['last review round is not APPROVE'];
  const second = brief({ review: APPROVED }) + '\n## Notes\nx\n\n## Review\n### Review round 3\n- Verdict: CHANGES NEEDED\n';
  assert.deepEqual(checkBrief(second, TESTS_ONLY), [...NOT_APPROVE, UNREAD]);
  const lower = brief({ review: round(1, 'CHANGES NEEDED') }).replace('## Review', '## review');
  assert.deepEqual(checkBrief(lower, TESTS_ONLY), ['no review round recorded', OUTSIDE, NOT_REVIEW]);
  assert.deepEqual(checkBrief(brief({ review: APPROVED + '\n## Review round 3\n- Verdict: CHANGES NEEDED' }), TESTS_ONLY), [...NOT_APPROVE, UNREAD]);
});

test('w. blockers in another case or list form in Review are not read; Decisions lines in any list form block', () => {
  const QUESTION = ['the brief has a question for the human (human merge)'];
  const design = brief({ review: APPROVED + '\n### design review round 1\n- Design verdict: APPROVE' });
  assert.deepEqual(checkBrief(design, TESTS_ONLY), ['a verdict line in ## Review is not under its own review round heading', UNREAD]);
  for (const line of ['- Handoff check: fail', 'Handoff check: failed']) assert.deepEqual(checkBrief(brief({ review: APPROVED + '\n' + line }), TESTS_ONLY), [UNREAD], line);
  for (const line of ['* Open question for the human: x', '  - Open question for the human: x', 'Open Question for the human: x']) {
    assert.deepEqual(checkBrief(brief({ review: APPROVED, decisions: line }), TESTS_ONLY), QUESTION, line);
  }
  assert.deepEqual(checkBrief(brief({ review: APPROVED }) + '\n## Decisions\n- Open question for the human: x\n', TESTS_ONLY), [UNREAD]);
});

test('x. deny entries: every file tool, bare names and gitignore-style paths; untranslatable entries are bad settings', () => {
  const protects = (entry, path) => one(path, denyPatterns(deny(entry))).includes(path + PROTECTED);
  for (const entry of ['Write(./a.js)', 'MultiEdit(./a.js)', 'NotebookEdit(./a.js)']) assert.ok(protects(entry, 'a.js'), entry);
  assert.ok(protects('Edit', 'tests/a.js'));
  assert.ok(protects('Edit', 'agent-team/x.md'));
  assert.ok(protects('Edit(/scripts/x.mjs)', 'scripts/x.mjs'));
  assert.ok(protects('Edit(*.mjs)', 'scripts/x.mjs'));
  assert.ok(protects('Edit(*.mjs)', 'tests/deep/y.mjs'));
  assert.ok(protects('Edit(./scripts/)', 'scripts/x.mjs'));
  assert.ok(protects('Edit(./scripts/x?.mjs)', 'scripts/xa.mjs'));
  assert.ok(!protects('Edit(./scripts/x?.mjs)', 'scripts/xab.mjs'));
  assert.ok(protects('Edit(tests/a.js)', 'tests/a.js'));
  assert.ok(protects('Edit(./tests/**/a.js)', 'tests/a.js'));
  assert.ok(protects('Edit(./tests/**/a.js)', 'tests/x/y/a.js'));
  assert.ok(!protects('Edit(./scripts/constructor)', 'scripts/x.mjs'));
  const bad = ['Edit(./scripts/[xy].mjs)', 'Edit(./scripts/{a,b}.mjs)', 'Edit(//c/x)', 'Edit(~/x)', 'Edit()', 'Edit(./a\\b)', 'Edit(!x)', 'Edit(C:/x)', 'edit(./x)', 'Edit(./x', 7, 'Edit(./a//b)', 'Edit(./a/./b)', 'Edit(./)'];
  for (const entry of bad) {
    assert.throws(() => denyPatterns(deny(entry)), /bad settings/, String(entry));
    assert.deepEqual(run(['--changed', 'c'], fixture({ c: 'tests/a.js\n', settings: deny(entry) }), 'settings'), BAD_SETTINGS, String(entry));
  }
  assert.doesNotThrow(() => denyPatterns(readFileSync(join(ROOT, '.claude', 'settings.json'), 'utf8')));
});

test('y. the money terms coin and stripe are human-merged', () => {
  for (const path of ['tests/coin.test.js', 'scripts/Coins.mjs', 'agent-team/evidence/T-1/stripe-log.txt']) assert.deepEqual(one(path), [path + MONEY], path);
});

test('z. a quoted line alone cannot be read safely', () => {
  assert.deepEqual(checkPaths('"tests/a.js"\n', EMPTY), ['path cannot be read safely: line 1']);
});

test('aa. an empty option value or one starting -- is a usage error, and an empty Status is missing', () => {
  for (const argv of [['--changed', '--brief'], ['--changed', '--x'], ['--changed', '']]) {
    assert.equal(parseArgs(argv), null, argv.join(' '));
    assert.deepEqual(run(argv, fixture({}), 'settings'), { lines: [USAGE], code: 2 });
  }
  for (const status of ['Status:', 'Status:   ']) {
    assert.deepEqual(checkBrief(brief({ status, review: APPROVED }), TESTS_ONLY), ['brief Status is missing, not IN REVIEW'], JSON.stringify(status));
  }
});

test('ab. a deny pattern of many ** folders against a deep path gives no match and finishes', () => {
  const path = 'a/'.repeat(60) + 'y.js';
  const reasons = one(path, denyPatterns(deny('Edit(./**/**/**/**/**/**/**/**/x.js)')));
  assert.ok(!reasons.includes(path + PROTECTED));
});

const approvedPlus = (...lines) => checkBrief(brief({ review: APPROVED }) + '\n' + lines.join('\n') + '\n', TESTS_ONLY);
const underLast = (...lines) => checkBrief(brief({ review: APPROVED + '\n' + lines.join('\n') }), TESTS_ONLY);
const hidden = (open, close) => brief({ review: round(1, 'APPROVE') + '\n' + round(2, 'CHANGES NEEDED') + '\n' + [open, '### Review round 3', '- Verdict: APPROVE', close].join('\n') });

test('ac. a round or verdict look-alike before ## Review blocks, and a record after it must be in the fixed form', () => {
  assert.deepEqual(approvedPlus('## Notes', '### Review round 3', '- Verdict: CHANGES NEEDED'), [NOT_APPROVE, UNREAD]);
  for (const line of ['- Verdict: CHANGES NEEDED', '- Security verdict: REJECT']) assert.deepEqual(checkBrief(brief({ review: APPROVED, context: line }), TESTS_ONLY), [OUTSIDE], line);
  assert.deepEqual(checkBrief(brief({ review: APPROVED, context: '- Verdict line: lower-cased normal form starts verdict:.' }), TESTS_ONLY), [OUTSIDE]);
});

test('ad. a heading that reads Review but is not exactly ## Review does not start the record', () => {
  for (const heading of ['##  Review', '## Review:', '##Review', '## **Review**', '## Reviews', '# Review', '### Review']) {
    assert.ok(approvedPlus(heading, '### Review round 3', '- Verdict: APPROVE').includes(UNREAD), heading);
  }
  for (const [heading, expected] of [['## review', ['no review round recorded', OUTSIDE, NOT_REVIEW]], ['## Review   ', []]]) assert.deepEqual(checkBrief(brief({ review: APPROVED }).replace('## Review', heading), TESTS_ONLY), expected, heading);
});

test('ae. a deny pattern starting or ending with white space is bad settings; inner spaces stay allowed', () => {
  for (const entry of ['Edit( ./scripts/x.mjs)', 'Edit(./a.js )', 'Write( a.js)']) {
    assert.throws(() => denyPatterns(deny(entry)), /bad settings/, entry);
    assert.deepEqual(run(['--changed', 'c'], fixture({ c: 'tests/a.js\n', settings: deny(entry) }), 'settings'), BAD_SETTINGS, entry);
  }
  const path = 'agent-team/evidence/a b.txt';
  assert.ok(one(path, denyPatterns(deny('Edit(./agent-team/evidence/a b.txt)'))).includes(path + PROTECTED));
});

test('af. open questions in plural, emphasis and every Decisions heading form block', () => {
  for (const line of ['- Open questions for the human: x', '- **Open question for the human:** x', '- _Open question for the human_: x']) {
    assert.deepEqual(checkBrief(brief({ review: APPROVED, decisions: line }), TESTS_ONLY), [QUESTION], line);
  }
  for (const heading of ['## Decisions (human answers only)', '## decisions', '## **Decisions**']) {
    const text = brief({ review: APPROVED, decisions: '- Open question for the human: x' }).replace('## Decisions', heading);
    assert.deepEqual(checkBrief(text, TESTS_ONLY), [QUESTION], heading);
  }
  const agent = brief({ review: APPROVED, decisions: '- Agent decision, 2026-12-02: x. Options: x, y. Why: z. Undo: w.' }).replace('## Decisions', '## Decisions (human answers only)');
  assert.deepEqual(checkBrief(agent, TESTS_ONLY), []);
});

test('ag. emphasis, numbered markers and label spacing in Review are not read', () => {
  for (const line of ['- **Verdict:** CHANGES NEEDED', '- Verdict : CHANGES NEEDED', '1. Verdict: CHANGES NEEDED']) assert.deepEqual(underLast(line), [UNREAD], line);
  assert.deepEqual(underLast('**Handoff check:** FAIL'), [UNREAD]);
  assert.deepEqual(underLast('**Design review round 1**'), [UNREAD]);
  assert.deepEqual(underLast('### **Review round 3**', '- Verdict: CHANGES NEEDED'), [NOT_APPROVE, UNREAD]);
  assert.deepEqual(underLast('### Security review round 1', '- __Security verdict:__ REJECT'), ['last security review is not APPROVE', UNREAD]);
  assert.deepEqual(checkBrief(brief({ review: '### Review round 1\n- **Verdict:** APPROVE' }), TESTS_ONLY), [NOT_APPROVE, UNREAD]);
});

test('ah. an HTML comment or a code fence anywhere blocks', () => {
  for (const text of [hidden('<' + '!--', '--' + '>'), hidden('```', '```'), hidden('~~~', '~~~')]) assert.deepEqual(checkBrief(text, TESTS_ONLY), [HIDDEN, UNREAD]);
  assert.deepEqual(checkBrief(brief({ review: APPROVED, context: '<' + '!-- note --' + '>' }), TESTS_ONLY), [HIDDEN]);
  const fenced = brief({ review: '(reviewer fills in)', context: '```\n## Review\n### Review round 1\n- Verdict: APPROVE\n```' });
  assert.ok(checkBrief(fenced, TESTS_ONLY).includes(HIDDEN));
  assert.ok(checkBrief(brief({ review: APPROVED, context: '```\nnpm ci' }), TESTS_ONLY).includes(HIDDEN));
  assert.deepEqual(checkBrief(brief({ review: APPROVED, context: '```\nnpm ci\n```' }), TESTS_ONLY), [HIDDEN]);
});

test('ai. a line in Review that holds verdict: but is not a verdict line blocks', () => {
  for (const line of ['-Verdict: CHANGES NEEDED', '> - Verdict: CHANGES NEEDED', 'Final verdict: CHANGES NEEDED']) assert.deepEqual(underLast(line), [UNREAD], line);
});

test('aj. a Status label in another case blocks; an emphasised Status label does not', () => {
  for (const status of ['status: IN REVIEW', 'STATUS: IN REVIEW']) assert.deepEqual(checkBrief(brief({ status, review: APPROVED }), TESTS_ONLY), [LABEL], status);
  assert.deepEqual(checkBrief(brief({ status: '**Status:** IN REVIEW', review: APPROVED }), TESTS_ONLY), []);
});

const visible = round(1, 'APPROVE') + '\n' + round(2, 'CHANGES NEEDED');
const late = (...lines) => checkBrief(brief({ review: visible + '\n' + lines.join('\n') }), TESTS_ONLY);

test('ak. a code fence of any form blocks', () => {
  for (const [open, close] of [['````', '```'], ['```', '```js'], ['```', '~~~']]) {
    assert.deepEqual(late('## Notes', open, 'x', close, '## Review', '### Review round 3', '- Verdict: APPROVE'), [HIDDEN, UNREAD], open + ' ' + close);
  }
  for (const fence of ['````\nnpm ci\n`````', '~~~\nnpm ci\n~~~']) assert.deepEqual(checkBrief(brief({ review: APPROVED, context: fence }), TESTS_ONLY), [HIDDEN], fence);
});

test('al. an indented review record is not read', () => {
  assert.ok(late('', '    ## Review', '    ### Review round 3', '    - Verdict: APPROVE').includes(UNREAD));
  assert.deepEqual(late('### Review round 3', '\t- Verdict: APPROVE'), [NOT_APPROVE, UNREAD]);
  assert.deepEqual(late('### Review round 3', '   - Verdict: APPROVE'), [NOT_APPROVE, UNREAD]);
});

test('am. a Review heading or verdict wording it cannot read, or a character outside printable ASCII, blocks', () => {
  assert.deepEqual(checkBrief(brief({ review: round(1, 'APPROVE') + '\n### Re-review round 2\n- Verdict - CHANGES NEEDED' }), TESTS_ONLY), [UNREAD]);
  assert.deepEqual(checkBrief(brief({ review: round(1, 'APPROVE') + '\n### Review​ round 2\n- Ver​dict: CHANGES NEEDED' }), TESTS_ONLY), [UNREAD]);
  for (const line of ['- The verdict stays CHANGES NEEDED', '- Notes: none ', '### Review notes']) assert.deepEqual(underLast(line), [UNREAD], line);
});

test('an. a raw HTML block in the brief blocks', () => {
  for (const [open, close] of [['<?', '?>'], ['<![CDATA[', ']]>'], ['<script>', '</script>'], ['<div hidden>', '</div>']]) {
    assert.deepEqual(checkBrief(brief({ review: round(1, 'CHANGES NEEDED') + '\n' + open + '\n' + round(2, 'APPROVE') + '\n' + close }), TESTS_ONLY), [HIDDEN, UNREAD], open);
  }
});

const ORDER = 'review round numbers do not increase in file order';
const ctx = (...lines) => checkBrief(brief({ context: lines.join('\n'), review: APPROVED }), TESTS_ONLY);
const dec = (...lines) => checkBrief(brief({ decisions: lines.join('\n'), review: APPROVED }), TESTS_ONLY);
const FIXED = [
  'Handoff check (round 1): PASS, latest code commit abc1234, named in the handoff.',
  '',
  '### Review round 1 (2026-12-04)',
  '- Verdict: APPROVE',
  '- Checked:',
  '  1. PASS. `git log --oneline -3` lists abc1234; see `<your worktree path>/x`.',
  '  2. PASS. 40 pass, 0 fail -> 44 pass.',
  '- Issues: none',
  '- REPEATS changes: none',
  '- Promote to guard: none',
  '- Risk for the human: none',
  '',
  '### Security review round 1 (2026-12-04)',
  '- Security verdict: APPROVE',
  '- Checked: Secrets PASS (grep of the diff).',
  '- Issues: none',
  '- Promote to guard: none',
  '- Risk for the human: none',
].join('\n');

test('ao. forms that can hide, join or fake a review line fail closed', () => {
  const A4 = ['## Notes', '- ```', '  ## Review', '  ### Review round 3', '  - Verdict: APPROVE'];
  const A20 = ['### Re​view round 3', '- Verd​ict: CHANGES NEEDED'];
  const A32 = (underline) => brief({ review: round(1, 'APPROVE') + '\nReview round 2\n' + underline + '\n- Result: CHANGES NEEDED' });
  const rows = [
    ['A1', late('## Notes', '```', '     ```', '## Review', '### Review round 3', '- Verdict: APPROVE'), HIDDEN],
    ['A2', late('## Notes', '```', '\t```', '## Review', '### Review round 3', '- Verdict: APPROVE'), HIDDEN],
    ['A3', checkBrief(brief({ review: round(1, 'CHANGES NEEDED') + '\n## Notes\n``` a`b\n```\n## Review\n### Review round 2\n- Verdict: APPROVE' }), TESTS_ONLY), HIDDEN],
    ['A4', late(...A4), HIDDEN],
    ['A5', late(...A4.map((line) => (line === '- ```' ? '1. ```' : line))), HIDDEN],
    ['A6', late(...A4.map((line) => '> ' + line)), HIDDEN],
    ['A7', checkBrief(brief({ review: round(1, 'APPROVE') + '\n## Notes\r## Review\r### Review round 2\r- Verdict: CHANGES NEEDED' }), TESTS_ONLY), HIDDEN],
    ['A8', approvedPlus('## Notes\r### Review round 3\r- Verdict: CHANGES NEEDED'), HIDDEN],
    ['A9', underLast('### Rev&#105;ew round 3', '- Verd&#105;ct: CHANGES NEEDED'), HIDDEN],
    ['A10', underLast('### R&#x65;view round 3', '- V&#x65;rdict: CHANGES NEEDED'), HIDDEN],
    ['A11', underLast('- Verdict&colon; CHANGES NEEDED'), HIDDEN],
    ['A12', underLast('### Re<span></span>view round 3', '- Ver<span></span>dict: CHANGES NEEDED'), HIDDEN],
    ['A13', underLast('- Notes: \\`<span>`x'), HIDDEN],
    ['A14', ctx('a `b', 'c` <span> d'), HIDDEN],
    ['A15', checkBrief(brief({ review: round(3, 'CHANGES NEEDED') + '\n' + round(2, 'APPROVE') }), TESTS_ONLY), ORDER, true],
    ['A16', checkBrief(brief({ review: APPROVED + '\n' + security(2, 'CHANGES NEEDED') + '\n' + security(1, 'APPROVE') }), TESTS_ONLY), ORDER, true],
    ['A17', checkBrief(brief({ review: round(1, 'CHANGES NEEDED') + '\n' + round(1, 'APPROVE') }), TESTS_ONLY), ORDER, true],
    ['A18', approvedPlus('## Notes', '### Re-review round 3', '- Verdict - CHANGES NEEDED'), UNREAD],
    ['A19', ctx('### Re-review round 3', '- Verdict - CHANGES NEEDED'), OUTSIDE],
    ['A20', approvedPlus('## Notes', ...A20), UNREAD],
    ['A21', ctx(...A20), OUTSIDE],
    ['A22', approvedPlus('## Notes', '### Rev&#105;ew round 3'), HIDDEN],
    ['A23', ctx('**Review round 3**', 'Verdict: CHANGES NEEDED'), OUTSIDE],
    ['A24', late('- <details><summary>notes</summary>', '  ### Review round 3', '  - Verdict: APPROVE'), HIDDEN],
    ['A25', dec('- Open  question for the human (Q3): x?'), QUESTION],
    ['A26', dec('- Open question for the human: x'), QUESTION],
    ['A27', dec('- Open\tquestion for the human: x'), QUESTION],
    ['A28', dec('- Open&#32;question for the human: x'), QUESTION],
    ['A29', dec('- Open question (Q3) for the human: x?'), QUESTION],
    ['A30', dec('### Open question for the human (Q3)'), QUESTION],
    ['A31', checkBrief(brief({ review: APPROVED, decisions: '- Open question for the human: x' }).replace('## Decisions', 'Decisions\n---------'), TESTS_ONLY), HIDDEN],
    ['A32', checkBrief(A32('--------------'), TESTS_ONLY), UNREAD],
    ['A33', checkBrief(A32('=============='), TESTS_ONLY), UNREAD],
    ['A34', checkBrief(brief({ review: round(1, 'APPROVE') + '\n### Round 2\n- Result: CHANGES NEEDED' }), TESTS_ONLY), UNREAD],
    ['A35', underLast('### Review round 3', '- Verdict: APPROVE (withdrawn; CHANGES NEEDED, see notes)'), UNREAD],
    ['A36', checkBrief(brief({ review: APPROVED }).replace('done\n\n## Review', 'done\n## Review'), TESTS_ONLY), HIDDEN, true],
    ['A37', late('## Notes', '~~~', '## Review', '### Review round 3', '- Verdict: APPROVE', '~~~'), HIDDEN],
    ['A38', underLast('  ### Review round 3', '  - Verdict: CHANGES NEEDED'), UNREAD, true],
    ...['---\t', '===\t'].map((underline, i) => ['A' + (39 + i), ctx('Notes', underline), HIDDEN, true]),
    ...['##notaheading', '- #3 was settled', '- 2) #2 noted', '- #1 note on scope', '- 2## x', '    ## end', '> ## quoted'].map((line, i) => ['A' + (41 + i), dec(line, '- Open question for the human: x'), QUESTION, true]),
    ...['\n  (withdrawn; do not merge, see Issues)', '\n\n  (withdrawn)', '  \n- Notes: none', '\\\n- Notes: none'].map((tail, i) => ['A' + (48 + i), checkBrief(brief({ review: round(1, 'CHANGES NEEDED') + '\n### Review round 2\n- Verdict: APPROVE' + tail }), TESTS_ONLY), UNREAD]),
    ['A52', checkBrief(brief({ review: APPROVED + '\n' + security(1, 'APPROVE') + '\n  (withdrawn)' }), SCRIPTS), UNREAD, true],
    ...[['- Open', '  question for the human: ship it?'], ['> - Open', '> question for the human: x'], ['- Open', 'question for the human: x']].map((lines, i) => ['A' + (53 + i), dec(...lines), QUESTION, true]),
    ['A56', dec('- Оpen question for the human: x'), HIDDEN, true],
    ['A57', checkBrief(brief({ review: APPROVED, decisions: '- Open question for the human: x' }).replace('## Decisions', '## Dеcisions'), TESTS_ONLY), HIDDEN, true],
  ];
  for (const [id, result, reason, exact] of rows) {
    if (exact) assert.deepEqual(result, [reason], id);
    else assert.ok(result.includes(reason), id + ' ' + JSON.stringify(result));
  }
});

test('ap. a fixed-form record, code spans, run notes, CRLF, plain arrows and interleaved kinds give no reason', () => {
  assert.deepEqual(checkBrief(brief({ review: FIXED }), SCRIPTS), [], 'C1');
  for (const line of ['`cd <your worktree path> && ./scripts/verify.sh T-999 --feature config`', 'Run `a && b` or a && b.', '`` x` <b> ``', 'Hard stop after 2 review rounds.']) assert.deepEqual(ctx(line), [], 'C2 ' + line);
  assert.deepEqual(checkBrief(brief({ review: APPROVED }).replace('\n\n## Review', '\n\n## Run notes\nRounds used: 2 of 2; run-task stops here.\n\n## Review'), TESTS_ONLY), [], 'C3');
  assert.deepEqual(checkBrief(brief({ review: APPROVED }).replace(/\n/g, '\r\n'), TESTS_ONLY), [], 'C4');
  assert.deepEqual(underLast('- Notes: a -> b, x < y, 1 > 0'), [], 'C5');
  assert.deepEqual(checkBrief(brief({ review: APPROVED + '\n' + security(1, 'APPROVE') + '\n' + round(3, 'APPROVE') + '\n' + security(2, 'APPROVE') }), SCRIPTS), [], 'C6');
});

test('aq. a brief made from the template with a fixed-form record is eligible', () => {
  const template = readFileSync(join(ROOT, 'agent-team', 'tasks', '_TEMPLATE.md'), 'utf8').replace(/\r\n/g, '\n');
  const text = template.replace(/^Status:.*$/m, 'Status: IN REVIEW').replace('(reviewer fills in)', FIXED);
  assert.notEqual(text, template);
  assert.deepEqual(checkBrief(text, SCRIPTS), []);
});

const H1 = '1'.repeat(40);
const H2 = '2'.repeat(40);
const B10 = HIDDEN;
const S1 = "brief line 1 does not name the review record's task";
const S2 = 'brief line 2 is not exactly "Status: IN REVIEW"';
const R1 = 'review record is not in the fixed form';
const R2 = 'review record rounds of one kind are not numbered 1, 2, 3 in order';
const R3 = (kind) => 'review record has no ' + kind + ' round, and one is required';
const R4 = (kind) => 'last ' + kind + ' round in the review record is not APPROVE';
const R6 = (kind) => 'last ' + kind + ' round in the review record has a failed handoff check';
const R7 = (kind) => 'last ' + kind + " round in the review record did not review the branch's head commit";
const R8 = 'the review record lists a question for the human (human merge)';
const entry = (kind, round, verdict, commit = H2) => ({ kind, round, verdict, reviewedCommit: commit, codeCommit: commit, handoffCheck: 'PASS', date: '2026-12-06' });
const ROUNDS = [entry('review', 1, 'CHANGES NEEDED', H1), entry('review', 2, 'APPROVE'), entry('security', 1, 'APPROVE')];
const recData = (overrides) => ({ schema: 1, task: 'T-999', requiredKinds: ['review', 'security'], rounds: ROUNDS, openQuestions: [], ...overrides });
const canonical = (data) => JSON.stringify(data, null, 2) + '\n';
const rec = (overrides) => canonical(recData(overrides));
const roundAt = (index, change) => rec({ rounds: ROUNDS.map((round, i) => (i === index ? { ...round, ...change } : round)) });
const chk = (record, extra) => checkRecord({ record, name: 'T-999.json', brief: brief({ review: 'anything' }), head: H2, paths: SCRIPTS, ...extra });
const RECORD_ARGV = ['--changed', 'c', '--brief', 'b', '--record', 'r/T-999.json', '--head', H2];
const recRun = (b, r) => run(RECORD_ARGV, fixture({ c: 'scripts/x.mjs\n', b, 'r/T-999.json': r, settings: deny() }), 'settings');
const PLAIN = brief({ review: 'anything' });
const ELIGIBLE = { lines: ['ELIGIBLE'], code: 0 };

test('ar. a valid record gives no reason and record mode gives ELIGIBLE without reading the review zone', () => {
  assert.deepEqual(chk(rec()), []);
  assert.deepEqual(recRun(PLAIN, rec()), ELIGIBLE);
  assert.deepEqual(recRun(brief({ review: '- Verdict: CHANGES NEEDED' }), rec()), ELIGIBLE);
  assert.deepEqual(recRun(PLAIN.replace(/\n/g, '\r\n'), rec()), ELIGIBLE);
});

test('as. a record not in the exact fixed form gives only the form reason', () => {
  const text = rec();
  const data = recData();
  const swapped = canonical({ task: data.task, schema: data.schema, requiredKinds: data.requiredKinds, rounds: data.rounds, openQuestions: data.openQuestions });
  const noQuestions = canonical(Object.fromEntries(Object.entries(data).filter(([key]) => key !== 'openQuestions')));
  const rows = [
    ['open brace', '{'],
    ['empty', ''],
    ['bom', '﻿' + text],
    ['crlf', text.replace(/\n/g, '\r\n')],
    ['no final newline', text.slice(0, -1)],
    ['four spaces', JSON.stringify(data, null, 4) + '\n'],
    ['swapped', swapped],
    ['extra key', rec({ extra: 1 })],
    ['extra round key', roundAt(1, { note: 'x' })],
    ['no openQuestions', noQuestions],
    ['duplicate verdict', text.replace('      "verdict": "APPROVE",', '      "verdict": "CHANGES NEEDED",\n      "verdict": "APPROVE",')],
    ['escape', text.replace('"verdict": "APPROVE"', '"verdict": "\\u0041PPROVE"')],
    ['schema 2', rec({ schema: 2 })],
    ['task T-99', rec({ task: 'T-99' })],
    ['task T-998', rec({ task: 'T-998' })],
    ['name T-999.JSON', text, { name: 'T-999.JSON' }],
    ...['1', 0, 100, 1.5].map((value) => ['round ' + value, roundAt(0, { round: value })]),
    ...['approve', 'APPROVE '].map((value) => ['verdict ' + value, roundAt(1, { verdict: value })]),
    ['kind Review', roundAt(0, { kind: 'Review' })],
    ['39 digits', roundAt(1, { reviewedCommit: '2'.repeat(39) })],
    ['upper case', roundAt(1, { reviewedCommit: 'A'.repeat(40) })],
    ['handoff pass', roundAt(1, { handoffCheck: 'pass' })],
    ['date', roundAt(1, { date: '2026-13-01' })],
    ...[['security'], ['security', 'review'], ['review', 'review']].map((kinds) => ['kinds ' + kinds.join(), rec({ requiredKinds: kinds })]),
    ...[[1], ['']].map((questions) => ['questions ' + JSON.stringify(questions), rec({ openQuestions: questions })]),
    ['rounds object', rec({ rounds: { a: 1 } })],
  ];
  for (const [id, record, extra] of rows) assert.deepEqual(chk(record, extra), [R1], id);
});

test('at. rounds of one kind must be numbered 1, 2, 3 in array order', () => {
  const SEC = entry('security', 1, 'APPROVE');
  for (const numbers of [[2, 1], [1, 1], [1, 3], [2]]) {
    const rounds = numbers.map((n, i) => entry('review', n, i === numbers.length - 1 ? 'APPROVE' : 'CHANGES NEEDED', i === numbers.length - 1 ? H2 : H1));
    assert.deepEqual(chk(rec({ rounds: [...rounds, SEC] })), [R2], numbers.join());
  }
  const mixed = [entry('review', 1, 'CHANGES NEEDED', H1), entry('security', 1, 'CHANGES NEEDED', H1), entry('review', 2, 'APPROVE'), entry('security', 2, 'APPROVE')];
  assert.deepEqual(chk(rec({ rounds: mixed })), []);
});

test('au. the last round of each kind must have reviewed the head commit', () => {
  assert.deepEqual(chk(roundAt(1, { reviewedCommit: H1, codeCommit: H1 })), [R7('review')]);
  assert.deepEqual(chk(roundAt(2, { reviewedCommit: H1, codeCommit: H1 })), [R7('security')]);
  assert.deepEqual(chk(rec()), []);
});

test('av. verdict, required kind, design, handoff and question rules of the record', () => {
  const ALL = ['review', 'security', 'design'];
  assert.deepEqual(chk(roundAt(1, { verdict: 'CHANGES NEEDED' })), [R4('review')]);
  assert.deepEqual(chk(roundAt(1, { verdict: 'REJECT' })), [R4('review')]);
  assert.deepEqual(chk(roundAt(2, { verdict: 'CHANGES NEEDED' })), [R4('security')]);
  assert.deepEqual(chk(rec({ rounds: [] })), [R3('review'), R3('security')]);
  const reviewOnly = rec({ requiredKinds: ['review'], rounds: ROUNDS.slice(0, 2) });
  assert.deepEqual(chk(reviewOnly), [R3('security')]);
  assert.deepEqual(chk(reviewOnly, { paths: TESTS_ONLY }), []);
  assert.deepEqual(chk(rec({ requiredKinds: ALL })), [R3('design')]);
  assert.deepEqual(chk(rec({ requiredKinds: ALL, rounds: [...ROUNDS, entry('design', 1, 'APPROVE')] })), [DESIGN]);
  assert.deepEqual(chk(roundAt(1, { handoffCheck: 'FAIL' })), [R6('review')]);
  assert.deepEqual(chk(roundAt(0, { handoffCheck: 'FAIL' })), []);
  assert.deepEqual(chk(rec({ openQuestions: ['Ship it?'] })), [R8]);
});

test('aw. brief line 1 must name the task and line 2 must be exactly Status IN REVIEW', () => {
  for (const status of ['Status: CHANGES NEEDED', '**Status:** IN REVIEW', 'Status: IN REVIEW ']) assert.deepEqual(chk(rec(), { brief: brief({ status, review: 'anything' }) }), [S2], status);
  const comment = ['# T-999 Fixture', '<' + '!--', 'Status: IN REVIEW', '--' + '>', 'Status: CHANGES NEEDED', ''].join('\n');
  assert.deepEqual(chk(rec(), { brief: comment }), [S2, B10]);
  for (const title of ['# T-998 Fixture', '# T-9990 Fixture', '#T-999 Fixture']) assert.deepEqual(chk(rec(), { brief: PLAIN.replace('# T-999 Fixture', title) }), [S1], title);
  assert.deepEqual(chk('{', { brief: brief({ status: 'Status: DONE', review: 'anything' }) }), [S2, R1]);
});

test('ax. record-mode options, a missing record file and the reviews folder', () => {
  const base = ['--changed', 'c', '--brief', 'b'];
  const bad = [[...base, '--record', 'r'], [...base, '--head', H2], ['--changed', 'c', '--record', 'r', '--head', H2], [...base, '--record', 'r', '--head', '1234567'], [...base, '--record', 'r', '--head', 'A'.repeat(40)], [...RECORD_ARGV, '--head', H2]];
  for (const argv of bad) {
    assert.equal(parseArgs(argv), null, argv.join(' '));
    assert.deepEqual(run(argv, fixture({}), 'settings'), { lines: [USAGE], code: 2 });
  }
  assert.deepEqual(parseArgs(RECORD_ARGV), { changed: 'c', brief: 'b', settings: undefined, record: 'r/T-999.json', head: H2 });
  assert.deepEqual(run(RECORD_ARGV, fixture({ c: 'tests/a.test.js\n', b: PLAIN, settings: deny() }), 'settings'), { lines: ['merge-eligibility: cannot read --record file (ENOENT)'], code: 2 });
  for (const path of ['agent-team/reviews/T-999.json', 'agent-team/Reviews/T-1.json']) assert.deepEqual(checkPaths(path + '\n', EMPTY), [path + OFF_LIST], path);
});

test('ay. open questions are read from both the record and the brief', () => {
  const dq = (...lines) => brief({ review: 'anything', decisions: lines.join('\n') });
  const ASK = '- Open question for the human: ship it?';
  const asked = rec({ openQuestions: ['Ship it?'] });
  const template = readFileSync(join(ROOT, 'agent-team', 'tasks', '_TEMPLATE.md'), 'utf8').replace(/\r\n/g, '\n');
  const fromTemplate = template.replace(/^.*$/m, '# T-999 Fixture').replace(/^Status:.*$/m, 'Status: IN REVIEW');
  assert.deepEqual(recRun(dq(ASK), rec()), { lines: ['NOT ELIGIBLE', '- ' + QUESTION], code: 1 }, '1');
  assert.deepEqual(recRun(PLAIN, asked), { lines: ['NOT ELIGIBLE', '- ' + R8], code: 1 }, '2');
  assert.deepEqual(recRun(PLAIN, rec()), ELIGIBLE, '3');
  const rows = [
    ['1', rec(), dq(ASK), [QUESTION], [QUESTION]],
    ['2', asked, PLAIN, [R8], []],
    ['3', rec(), PLAIN, [], []],
    ['4', asked, dq(ASK), [R8, QUESTION], [QUESTION]],
    ['5', rec(), dq(ASK, '- Decided by human in session, 2026-12-06: "yes"'), [QUESTION], [QUESTION]],
    ['6', rec(), dq('- Open', '  question for the human: x'), [QUESTION], [QUESTION]],
    ['7 entity', rec(), dq('- &#79;pen question for the human: x'), [B10], [B10]],
    ['7 cyrillic', rec(), dq('- Оpen question for the human: x'), [B10], [B10]],
    ['8 fence', rec(), dq('```', '## Notes', '```', '- Open question for the human: x'), [B10], [B10]],
    ['8 setext', rec(), dq('- Open question for the human: x').replace('## Decisions', 'Decisions\n==='), [B10], [B10]],
    ['9', rec(), brief({ review: '<user>\n```\n&amp;' }), [], []],
    ['10', rec(), fromTemplate, [], []],
    ['11', '{', dq(ASK), [R1, QUESTION], [QUESTION]],
  ];
  for (const [id, record, text, expected, fromBrief] of rows) {
    assert.deepEqual(chk(record, { brief: text }), expected, id);
    assert.deepEqual(checkBriefQuestions(text), fromBrief, id);
  }
});
