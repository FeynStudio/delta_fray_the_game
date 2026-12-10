import { test } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBrief, denyPatterns } from '../../../scripts/merge-eligibility.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const TASKS = resolve(HERE, '..', '..', 'tasks');
const TESTS_ONLY = ['tests/a.test.js'];
const NEW_REASONS = [
  'a review round heading or verdict line is outside ## Review',
  'a heading reads Review but is not exactly ## Review',
  'the brief has an HTML comment or a review record inside a code fence',
  'a verdict line in ## Review cannot be read',
];

function brief({ status = 'Status: IN REVIEW', decisionsHeading = '## Decisions', decisions = '', review = '' } = {}) {
  return ['# T-999 Fixture', status, '', '## Context', '', '', decisionsHeading, decisions, '', '## Handoff', 'done', '', '## Review', review, ''].join('\n');
}

const round = (n, verdict) => '### Review round ' + n + '\n- Verdict: ' + verdict + '\n- Notes: none';
const APPROVED = round(1, 'CHANGES NEEDED') + '\n' + round(2, 'APPROVE');
const after = (...lines) => brief({ review: APPROVED + '\n' + lines.join('\n') });
const hidden = (open, close) => brief({ review: round(1, 'APPROVE') + '\n' + round(2, 'CHANGES NEEDED') + '\n' + [open, '### Review round 3', '- Verdict: APPROVE', close].join('\n') });

function denyCase(entry, path) {
  try {
    const patterns = denyPatterns(JSON.stringify({ permissions: { deny: [entry] } }));
    return { throws: false, protected: patterns.some((matches) => matches(path)) };
  } catch (error) {
    return { throws: true, message: error.message };
  }
}

test('repro', (t) => {
  const cases = [
    ['R1', checkBrief(after('## Handoff', '### Review round 3', '- Verdict: CHANGES NEEDED'), TESTS_ONLY)],
    ['R2', checkBrief(after('##  Review', '### Review round 3', '- Verdict: REJECT'), TESTS_ONLY)],
    ['R3', denyCase('Edit( ./scripts/x.mjs)', 'scripts/x.mjs')],
    ['R4', denyCase('Edit(./a.js )', 'a.js')],
    ['R5', checkBrief(brief({ review: APPROVED, decisions: '- Open questions for the human: x' }), TESTS_ONLY)],
    ['R6', checkBrief(brief({ review: APPROVED, decisions: '- **Open question for the human:** x' }), TESTS_ONLY)],
    ['R7', checkBrief(brief({ review: APPROVED, decisionsHeading: '## Decisions (human answers only)', decisions: '- Open question for the human: x' }), TESTS_ONLY)],
    ['R8', checkBrief(after('**Design review round 1**'), TESTS_ONLY)],
    ['R9', checkBrief(after('**Handoff check:** FAIL'), TESTS_ONLY)],
    ['R10', checkBrief(after('- **Verdict:** CHANGES NEEDED'), TESTS_ONLY)],
    ['R11', checkBrief(after('- Verdict : CHANGES NEEDED'), TESTS_ONLY)],
    ['R12', checkBrief(hidden('<!--', '-->'), TESTS_ONLY)],
    ['R13', checkBrief(hidden('```', '```'), TESTS_ONLY)],
    ['R14', checkBrief(brief({ status: 'status: IN REVIEW', review: APPROVED }), TESTS_ONLY)],
  ];
  for (const [id, result] of cases) t.diagnostic(id + ' ' + JSON.stringify(result));
});

test('fix1', (t) => {
  const visible = round(1, 'APPROVE') + '\n' + round(2, 'CHANGES NEEDED');
  const late = (...lines) => checkBrief(brief({ review: visible + '\n' + lines.join('\n') }), TESTS_ONLY);
  const cases = [
    ['F1a', late('## Notes', '````', 'x', '```', '## Review', '### Review round 3', '- Verdict: APPROVE')],
    ['F1b', late('## Notes', '```', 'x', '```js', '## Review', '### Review round 3', '- Verdict: APPROVE')],
    ['F2', late('', '    ## Review', '    ### Review round 3', '    - Verdict: APPROVE')],
    ['F3a', checkBrief(brief({ review: round(1, 'APPROVE') + '\n### Re-review round 2\n- Verdict - CHANGES NEEDED' }), TESTS_ONLY)],
    ['F3b', checkBrief(brief({ review: round(1, 'APPROVE') + '\n### Review​ round 2\n- Ver​dict: CHANGES NEEDED' }), TESTS_ONLY)],
    ['F4a', checkBrief(brief({ review: round(1, 'CHANGES NEEDED') + '\n<?\n' + round(2, 'APPROVE') + '\n?>' }), TESTS_ONLY)],
    ['F4b', checkBrief(brief({ review: round(1, 'CHANGES NEEDED') + '\n<div hidden>\n' + round(2, 'APPROVE') + '\n</div>' }), TESTS_ONLY)],
  ];
  for (const [id, result] of cases) t.diagnostic(id + ' ' + JSON.stringify(result));
});

test('briefs', (t) => {
  const names = readdirSync(TASKS).filter((name) => name.startsWith('T-') && name.endsWith('.md')).sort();
  t.diagnostic('briefs scanned: ' + names.length);
  for (const name of names) {
    const found = checkBrief(readFileSync(join(TASKS, name), 'utf8'), TESTS_ONLY).filter((reason) => NEW_REASONS.includes(reason));
    if (found.length > 0) t.diagnostic(name + ' ' + JSON.stringify(found));
  }
});
