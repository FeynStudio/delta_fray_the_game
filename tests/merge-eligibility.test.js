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
const OUTSIDE = 'a review round heading or verdict line is outside ## Review';
const NOT_REVIEW = 'a heading reads Review but is not exactly ## Review';
const HIDDEN = 'the brief has an HTML comment or a review record inside a code fence';
const UNREAD = 'a verdict line in ## Review cannot be read';
const NOT_APPROVE = 'last review round is not APPROVE';
const QUESTION = 'the brief has a question for the human (human merge)';
const DESIGN = 'a design review is recorded, so the change is player-facing (human merge)';
const LABEL = 'brief Status label is not exactly "Status:"';
const SCRIPTS = ['scripts/x.mjs'];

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
  assert.deepEqual(check('', ['Scripts/x.mjs']), ['security review required (the diff changes scripts/) but none recorded']);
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

test('s. only APPROVE or APPROVE (notes) passes as a verdict value', () => {
  const NOT_APPROVE = ['last review round is not APPROVE'];
  const check = (review) => checkBrief(brief({ review }), TESTS_ONLY);
  assert.deepEqual(check(round(1, 'APPROVE | CHANGES NEEDED | REJECT')), NOT_APPROVE);
  assert.deepEqual(check(APPROVED + '\n' + security(1, 'APPROVE | CHANGES NEEDED | REJECT')), ['last security review is not APPROVE']);
  for (const value of ['APPROVE.', 'approve', 'APPROVE(notes)']) assert.deepEqual(check(round(1, value)), NOT_APPROVE, value);
  assert.deepEqual(check(round(1, 'APPROVE   ')), []);
  assert.deepEqual(check(round(1, 'APPROVE (notes)')), []);
  assert.deepEqual(check(round(1, 'APPROVE') + '\n- Verdict: CHANGES NEEDED'), NOT_APPROVE);
});

test('t. round headings in any case or indented, and verdicts with any list marker', () => {
  const NOT_APPROVE = ['last review round is not APPROVE'];
  const check = (review) => checkBrief(brief({ review }), TESTS_ONLY);
  assert.deepEqual(check(round(1, 'APPROVE') + '\n### Review Round 2\n- Verdict: CHANGES NEEDED'), NOT_APPROVE);
  assert.deepEqual(check(APPROVED + '\n### Security Review round 1\n- Security verdict: REJECT'), ['last security review is not APPROVE']);
  assert.deepEqual(check('### REVIEW ROUND 1\n- Verdict: APPROVE'), []);
  assert.deepEqual(check('  ### Review round 1\n- Verdict: APPROVE'), []);
  for (const line of ['* Verdict: CHANGES NEEDED', '  - verdict: CHANGES NEEDED']) assert.deepEqual(check(round(1, 'APPROVE') + '\n' + line), NOT_APPROVE, line);
});

test('u. a verdict line not under its own review round heading blocks', () => {
  const STRAY = ['a verdict line in ## Review is not under its own review round heading'];
  const check = (review) => checkBrief(brief({ review }), TESTS_ONLY);
  assert.deepEqual(check('- Verdict: APPROVE\n' + APPROVED), STRAY);
  assert.deepEqual(check(round(1, 'APPROVE') + '\n- Security verdict: APPROVE'), STRAY);
  assert.deepEqual(check(APPROVED + '\n### Notes\n- Verdict: APPROVE'), STRAY);
  assert.deepEqual(checkBrief(brief({ review: APPROVED }) + '\n## Review\n- Verdict: APPROVE\n', TESTS_ONLY), STRAY);
});

test('v. every Review section is read, a lower-case heading too, and a ## round heading stays inside Review', () => {
  const NOT_APPROVE = ['last review round is not APPROVE'];
  const second = brief({ review: APPROVED }) + '\n## Notes\nx\n\n## Review\n### Review round 3\n- Verdict: CHANGES NEEDED\n';
  assert.deepEqual(checkBrief(second, TESTS_ONLY), NOT_APPROVE);
  const lower = brief({ review: round(1, 'CHANGES NEEDED') }).replace('## Review', '## review');
  assert.deepEqual(checkBrief(lower, TESTS_ONLY), NOT_APPROVE);
  assert.deepEqual(checkBrief(brief({ review: APPROVED + '\n## Review round 3\n- Verdict: CHANGES NEEDED' }), TESTS_ONLY), NOT_APPROVE);
});

test('w. blockers in any case and list form, and in every Decisions section', () => {
  const QUESTION = ['the brief has a question for the human (human merge)'];
  const design = brief({ review: APPROVED + '\n### design review round 1\n- Design verdict: APPROVE' });
  assert.deepEqual(checkBrief(design, TESTS_ONLY), ['a design review is recorded, so the change is player-facing (human merge)']);
  for (const line of ['- Handoff check: fail', 'Handoff check: failed']) assert.deepEqual(checkBrief(brief({ review: APPROVED + '\n' + line }), TESTS_ONLY), ['handoff check failed'], line);
  for (const line of ['* Open question for the human: x', '  - Open question for the human: x', 'Open Question for the human: x']) {
    assert.deepEqual(checkBrief(brief({ review: APPROVED, decisions: line }), TESTS_ONLY), QUESTION, line);
  }
  assert.deepEqual(checkBrief(brief({ review: APPROVED }) + '\n## Decisions\n- Open question for the human: x\n', TESTS_ONLY), QUESTION);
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

test('ac. a review round heading or verdict line outside ## Review blocks', () => {
  assert.deepEqual(approvedPlus('## Notes', '### Review round 3', '- Verdict: CHANGES NEEDED'), [OUTSIDE]);
  for (const line of ['- Verdict: CHANGES NEEDED', '- Security verdict: REJECT']) assert.deepEqual(checkBrief(brief({ review: APPROVED, context: line }), TESTS_ONLY), [OUTSIDE], line);
  assert.deepEqual(checkBrief(brief({ review: APPROVED, context: '- Verdict line: lower-cased normal form starts verdict:.' }), TESTS_ONLY), []);
});

test('ad. a heading that reads Review but is not exactly ## Review blocks', () => {
  for (const heading of ['##  Review', '## Review:', '##Review', '## **Review**', '## Reviews', '# Review', '### Review']) {
    assert.ok(approvedPlus(heading, '### Review round 3', '- Verdict: APPROVE').includes(NOT_REVIEW), heading);
  }
  for (const heading of ['## review', '## Review   ']) assert.deepEqual(checkBrief(brief({ review: APPROVED }).replace('## Review', heading), TESTS_ONLY), [], heading);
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

test('ag. emphasis, numbered markers and label spacing in Review are read', () => {
  for (const line of ['- **Verdict:** CHANGES NEEDED', '- Verdict : CHANGES NEEDED', '1. Verdict: CHANGES NEEDED']) assert.deepEqual(underLast(line), [NOT_APPROVE], line);
  assert.deepEqual(underLast('**Handoff check:** FAIL'), ['handoff check failed']);
  assert.deepEqual(underLast('**Design review round 1**'), [DESIGN]);
  assert.deepEqual(underLast('### **Review round 3**', '- Verdict: CHANGES NEEDED'), [NOT_APPROVE]);
  assert.deepEqual(underLast('### Security review round 1', '- __Security verdict:__ REJECT'), ['last security review is not APPROVE']);
  assert.deepEqual(checkBrief(brief({ review: '### Review round 1\n- **Verdict:** APPROVE' }), TESTS_ONLY), []);
});

test('ah. an HTML comment or a review record inside a code fence blocks', () => {
  for (const text of [hidden('<!--', '-->'), hidden('```', '```'), hidden('~~~', '~~~')]) assert.deepEqual(checkBrief(text, TESTS_ONLY), [HIDDEN]);
  assert.deepEqual(checkBrief(brief({ review: APPROVED, context: '<!-- note -->' }), TESTS_ONLY), [HIDDEN]);
  const fenced = brief({ review: '(reviewer fills in)', context: '```\n## Review\n### Review round 1\n- Verdict: APPROVE\n```' });
  assert.ok(checkBrief(fenced, TESTS_ONLY).includes(HIDDEN));
  assert.ok(checkBrief(brief({ review: APPROVED, context: '```\nnpm ci' }), TESTS_ONLY).includes(HIDDEN));
  assert.deepEqual(checkBrief(brief({ review: APPROVED, context: '```\nnpm ci\n```' }), TESTS_ONLY), []);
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

test('ak. a fence line that does not close the open fence exactly blocks', () => {
  for (const [open, close] of [['````', '```'], ['```', '```js'], ['```', '~~~']]) {
    assert.deepEqual(late('## Notes', open, 'x', close, '## Review', '### Review round 3', '- Verdict: APPROVE'), [HIDDEN], open + ' ' + close);
  }
  for (const fence of ['````\nnpm ci\n`````', '~~~\nnpm ci\n~~~']) assert.deepEqual(checkBrief(brief({ review: APPROVED, context: fence }), TESTS_ONLY), [], fence);
});

test('al. a review record in an indented code block blocks', () => {
  assert.ok(late('', '    ## Review', '    ### Review round 3', '    - Verdict: APPROVE').includes(HIDDEN));
  assert.deepEqual(late('### Review round 3', '\t- Verdict: APPROVE'), [HIDDEN]);
  assert.deepEqual(late('### Review round 3', '   - Verdict: APPROVE'), []);
});

test('am. a Review heading or verdict wording it cannot read, or a character outside printable ASCII, blocks', () => {
  assert.deepEqual(checkBrief(brief({ review: round(1, 'APPROVE') + '\n### Re-review round 2\n- Verdict - CHANGES NEEDED' }), TESTS_ONLY), [UNREAD]);
  assert.deepEqual(checkBrief(brief({ review: round(1, 'APPROVE') + '\n### Review​ round 2\n- Ver​dict: CHANGES NEEDED' }), TESTS_ONLY), [UNREAD]);
  for (const line of ['- The verdict stays CHANGES NEEDED', '- Notes: none ', '### Review notes']) assert.deepEqual(underLast(line), [UNREAD], line);
});

test('an. a raw HTML block in the brief blocks', () => {
  for (const [open, close] of [['<?', '?>'], ['<![CDATA[', ']]>'], ['<script>', '</script>'], ['<div hidden>', '</div>']]) {
    assert.deepEqual(checkBrief(brief({ review: round(1, 'CHANGES NEEDED') + '\n' + open + '\n' + round(2, 'APPROVE') + '\n' + close }), TESTS_ONLY), [HIDDEN], open);
  }
});
