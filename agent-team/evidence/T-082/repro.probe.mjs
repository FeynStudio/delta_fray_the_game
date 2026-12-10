import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as check from '../../../scripts/merge-eligibility.mjs';

const TASKS = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'tasks');
const HEAD = '2'.repeat(40);
const SETTINGS = '{"permissions":{"deny":[]}}';
const NO_RECORD = '- no review record given (--record); review rounds are not read from the brief';
const B6 = 'the brief has a question for the human (human merge)';

const brief = (d, r) => ['# T-999 Probe', 'Status: IN REVIEW', '', '## Decisions', ...d, '', '## Handoff', 'done', '', '## Review', ...r, ''].join('\n');

function record(verdict) {
  const round = { kind: 'review', round: 1, verdict, reviewedCommit: HEAD, codeCommit: HEAD, handoffCheck: 'PASS', date: '2026-12-06' };
  return JSON.stringify({ schema: 1, task: 'T-999', requiredKinds: ['review'], rounds: [round], openQuestions: [] }, null, 2) + '\n';
}

const R1 = ['### Review round 1', '- Verdict: APPROVE', 'Handoff check: PASS, approval withdrawn by the reviewer; do not merge'];
const R2 = ['### Review round 1', '- Verdict: APPROVE'];
const BRIEF_ARGS = ['--changed', 'c', '--brief', 'b'];
const RECORD_ARGS = [...BRIEF_ARGS, '--record', 'T-999.json', '--head', HEAD];

const ROWS = [
  ['F1', BRIEF_ARGS, brief([], R1), record('APPROVE')],
  ['F2', BRIEF_ARGS, brief(['- **Open**', '  **question for the human**: ship it?'], R2), record('APPROVE')],
  ['F3', BRIEF_ARGS, brief(['- Question for the human: ship it?'], R2), record('APPROVE')],
  ['F4', RECORD_ARGS, brief([], R1), record('APPROVE')],
  ['F5', RECORD_ARGS, brief([], R1), record('CHANGES NEEDED')],
  ['F6', RECORD_ARGS, brief(['- Open question for the human: ship it?'], R1), record('APPROVE')],
];

const EXPECTED = {
  F4: { lines: ['ELIGIBLE'], code: 0 },
  F5: { lines: ['NOT ELIGIBLE', '- last review round in the review record is not APPROVE'], code: 1 },
  F6: { lines: ['NOT ELIGIBLE', '- ' + B6], code: 1 },
};

test('repro', (t) => {
  const after = typeof check.checkRecord === 'function';
  for (const [id, argv, b, r] of ROWS) {
    const texts = { c: 'tests/a.test.js\n', b, 'T-999.json': r, settings: SETTINGS };
    const result = check.run(argv, (file) => texts[file], 'settings');
    t.diagnostic(id + ' code ' + result.code + ' ' + JSON.stringify(result.lines));
    if (!after) continue;
    if (id in EXPECTED) assert.deepEqual(result, EXPECTED[id], id);
    else assert.ok(result.code === 1 && result.lines[0] === 'NOT ELIGIBLE' && result.lines.includes(NO_RECORD), id);
  }
});

test('briefs', (t) => {
  if (typeof check.checkBriefQuestions !== 'function') {
    t.diagnostic('no checkBriefQuestions export');
    return;
  }
  const names = readdirSync(TASKS).filter((name) => /^T-.*\.md$/.test(name)).sort();
  const counts = {};
  let flagged = 0;
  for (const name of names) {
    const reasons = check.checkBriefQuestions(readFileSync(join(TASKS, name), 'utf8'));
    if (reasons.length === 0) continue;
    flagged += 1;
    t.diagnostic(name + ' ' + JSON.stringify(reasons));
    for (const reason of reasons) counts[reason] = (counts[reason] ?? 0) + 1;
  }
  t.diagnostic('scanned ' + names.length + ', flagged ' + flagged);
  for (const [reason, count] of Object.entries(counts)) t.diagnostic(count + ' ' + reason);
});
