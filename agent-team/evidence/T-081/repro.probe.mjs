import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBrief } from '../../../scripts/merge-eligibility.mjs';

const TASKS = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'tasks');
const TESTS_ONLY = ['tests/a.test.js'];
const B6 = 'the brief has a question for the human (human merge)';
const B8 = 'a review round heading or verdict line is outside ## Review';
const B10 = 'the brief has HTML, an entity, a code fence, a heading underline or a lone CR the check cannot read safely';
const B11 = 'a line in ## Review is not in the fixed review-record form';
const B12 = 'review round numbers do not increase in file order';

function brief({ status = 'Status: IN REVIEW', context = '', review = '', decisions = '' } = {}) {
  return ['# T-999 Fixture', status, '', '## Context', context, '', '## Decisions', decisions, '', '## Handoff', 'done', '', '## Review', review, ''].join('\n');
}

const round = (n, verdict) => '### Review round ' + n + '\n- Verdict: ' + verdict + '\n- Notes: none';
const security = (n, verdict) => '### Security review round ' + n + '\n- Security verdict: ' + verdict;
const APPROVED = round(1, 'CHANGES NEEDED') + '\n' + round(2, 'APPROVE');
const check = (text) => checkBrief(text, TESTS_ONLY);
const approvedPlus = (...lines) => check(brief({ review: APPROVED }) + '\n' + lines.join('\n') + '\n');
const underLast = (...lines) => check(brief({ review: APPROVED + '\n' + lines.join('\n') }));
const visible = round(1, 'APPROVE') + '\n' + round(2, 'CHANGES NEEDED');
const late = (...lines) => check(brief({ review: visible + '\n' + lines.join('\n') }));
const ctx = (...lines) => check(brief({ context: lines.join('\n'), review: APPROVED }));
const dec = (...lines) => check(brief({ decisions: lines.join('\n'), review: APPROVED }));
const quoted = (...lines) => late(...lines.map((line) => '> ' + line));

const ROWS = [
  ['A1', () => late('## Notes', '```', '     ```', '## Review', '### Review round 3', '- Verdict: APPROVE'), B10],
  ['A2', () => late('## Notes', '```', '\t```', '## Review', '### Review round 3', '- Verdict: APPROVE'), B10],
  ['A3', () => check(brief({ review: round(1, 'CHANGES NEEDED') + '\n## Notes\n``` a`b\n```\n## Review\n### Review round 2\n- Verdict: APPROVE' })), B10],
  ['A4', () => late('## Notes', '- ```', '  ## Review', '  ### Review round 3', '  - Verdict: APPROVE'), B10],
  ['A5', () => late('## Notes', '1. ```', '  ## Review', '  ### Review round 3', '  - Verdict: APPROVE'), B10],
  ['A6', () => quoted('## Notes', '- ```', '  ## Review', '  ### Review round 3', '  - Verdict: APPROVE'), B10],
  ['A7', () => check(brief({ review: round(1, 'APPROVE') + '\n## Notes\r## Review\r### Review round 2\r- Verdict: CHANGES NEEDED' })), B10],
  ['A8', () => approvedPlus('## Notes\r### Review round 3\r- Verdict: CHANGES NEEDED'), B10],
  ['A9', () => underLast('### Rev&#105;ew round 3', '- Verd&#105;ct: CHANGES NEEDED'), B10],
  ['A10', () => underLast('### R&#x65;view round 3', '- V&#x65;rdict: CHANGES NEEDED'), B10],
  ['A11', () => underLast('- Verdict&colon; CHANGES NEEDED'), B10],
  ['A12', () => underLast('### Re<span></span>view round 3', '- Ver<span></span>dict: CHANGES NEEDED'), B10],
  ['A13', () => underLast('- Notes: \\`<span>`x'), B10],
  ['A14', () => ctx('a `b', 'c` <span> d'), B10],
  ['A15', () => check(brief({ review: round(3, 'CHANGES NEEDED') + '\n' + round(2, 'APPROVE') })), B12, true],
  ['A16', () => check(brief({ review: APPROVED + '\n' + security(2, 'CHANGES NEEDED') + '\n' + security(1, 'APPROVE') })), B12, true],
  ['A17', () => check(brief({ review: round(1, 'CHANGES NEEDED') + '\n' + round(1, 'APPROVE') })), B12, true],
  ['A18', () => approvedPlus('## Notes', '### Re-review round 3', '- Verdict - CHANGES NEEDED'), B11],
  ['A19', () => ctx('### Re-review round 3', '- Verdict - CHANGES NEEDED'), B8],
  ['A20', () => approvedPlus('## Notes', '### Re​view round 3', '- Verd​ict: CHANGES NEEDED'), B11],
  ['A21', () => ctx('### Re​view round 3', '- Verd​ict: CHANGES NEEDED'), B8],
  ['A22', () => approvedPlus('## Notes', '### Rev&#105;ew round 3'), B10],
  ['A23', () => ctx('**Review round 3**', 'Verdict: CHANGES NEEDED'), B8],
  ['A24', () => late('- <details><summary>notes</summary>', '  ### Review round 3', '  - Verdict: APPROVE'), B10],
  ['A25', () => dec('- Open  question for the human (Q3): x?'), B6],
  ['A26', () => dec('- Open question for the human: x'), B6],
  ['A27', () => dec('- Open\tquestion for the human: x'), B6],
  ['A28', () => dec('- Open&#32;question for the human: x'), B6],
  ['A29', () => dec('- Open question (Q3) for the human: x?'), B6],
  ['A30', () => dec('### Open question for the human (Q3)'), B6],
  ['A31', () => check(brief({ review: APPROVED, decisions: '- Open question for the human: x' }).replace('## Decisions', 'Decisions\n---------')), B10],
  ['A32', () => check(brief({ review: round(1, 'APPROVE') + '\nReview round 2\n--------------\n- Result: CHANGES NEEDED' })), B11],
  ['A33', () => check(brief({ review: round(1, 'APPROVE') + '\nReview round 2\n==============\n- Result: CHANGES NEEDED' })), B11],
  ['A34', () => check(brief({ review: round(1, 'APPROVE') + '\n### Round 2\n- Result: CHANGES NEEDED' })), B11],
  ['A35', () => underLast('### Review round 3', '- Verdict: APPROVE (withdrawn; CHANGES NEEDED, see notes)'), B11],
  ['A36', () => check(brief({ review: APPROVED }).replace('done\n\n## Review', 'done\n## Review')), B10, true],
];

test('repro', (t) => {
  const misses = [];
  for (const [id, run, reason, exact] of ROWS) {
    const result = run();
    const ok = exact ? result.length === 1 && result[0] === reason : result.includes(reason);
    if (!ok) misses.push(id);
    t.diagnostic(id + ' ' + (ok ? 'ok' : 'MISS') + ' ' + JSON.stringify(result));
  }
  t.diagnostic('rows ' + ROWS.length + ', missed ' + misses.length + (misses.length ? ': ' + misses.join(' ') : ''));
  assert.deepEqual(misses, []);
});

test('briefs', (t) => {
  const counts = {};
  let flagged = 0;
  const names = readdirSync(TASKS).filter((name) => /^T-.*\.md$/.test(name)).sort();
  for (const name of names) {
    const reasons = checkBrief(readFileSync(resolve(TASKS, name), 'utf8'), TESTS_ONLY).filter((reason) => !reason.startsWith('brief Status'));
    if (reasons.length === 0) continue;
    flagged += 1;
    for (const reason of reasons) counts[reason] = (counts[reason] ?? 0) + 1;
    t.diagnostic(name + ' ' + JSON.stringify(reasons));
  }
  t.diagnostic('briefs scanned ' + names.length + ', flagged ' + flagged);
  for (const [reason, count] of Object.entries(counts)) t.diagnostic(count + ' ' + reason);
});
