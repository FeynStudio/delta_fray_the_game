import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', '..');
const TASKS = join(ROOT, 'agent-team', 'tasks');
const DECISIONS = join(ROOT, 'agent-team', 'DECISIONS.md');
const REASON = 'READY without a tagged human go-ahead';
const AUTO = /^Approval: auto: passes all checks, phase [0-9]+$/;
const REQUEST = /^Approval: human request in session, [0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const TAG = /^- Decided by human in session, ([0-9]{4}-[0-9]{2}-[0-9]{2}): ".+"/;
const DATE = /[0-9]{4}-[0-9]{2}-[0-9]{2}/;
const NAME = /^T-[0-9]{3,}\.md$/i;

const toLines = (text) => text.replace(/\r\n/g, '\n').split('\n');
const firstStarting = (lines, prefix) => lines.find((line) => line.startsWith(prefix));

const isBriefName = (name) => NAME.test(name);

const isReady = (lines) => {
  const status = firstStarting(lines, 'Status:');
  return status !== undefined && status.slice('Status:'.length).trim().toUpperCase().startsWith('READY');
};

const decisionsSection = (lines) => {
  const start = lines.findIndex((line) => line.trimEnd() === '## Decisions');
  if (start < 0) return [];
  const rest = lines.slice(start + 1);
  const next = rest.findIndex((line) => line.startsWith('## '));
  return next >= 0 ? rest.slice(0, next) : rest;
};

const checkBrief = (text, decisionsText) => {
  const lines = toLines(text);
  if (!isReady(lines)) return null;
  const approval = firstStarting(lines, 'Approval:');
  if (approval !== undefined && (AUTO.test(approval.trimEnd()) || REQUEST.test(approval.trimEnd()))) return null;
  const createdLine = firstStarting(lines, 'Created:');
  const createdMatch = createdLine === undefined ? null : createdLine.match(DATE);
  if (createdMatch === null) return REASON;
  const created = createdMatch[0];
  const recorded = new Set(toLines(decisionsText).map((line) => line.trimEnd()));
  const tagged = decisionsSection(lines).some((line) => {
    const match = line.match(TAG);
    return match !== null && match[1] >= created && recorded.has(line.trimEnd().slice(2));
  });
  return tagged ? null : REASON;
};

const DEC = [
  '# Decisions',
  'Decided by human in session, 2026-12-01: "take all recommendations"',
  'Context: fixture.',
  'Decided by human in session, 2026-12-10: "go ahead"',
  'Decided by human in session, 2026-12-1: "short date"',
  'Decided by human in session, 2026/12/10: "slash date"',
  'Approved to brief by human in session, 2026-12-10: "go ahead"',
].join('\n');
const FAILED = 'Approval: human: check a failed, fixture';
const AUTO_LINE = 'Approval: auto: passes all checks, phase 1';
const GO = '- Decided by human in session, 2026-12-10: "go ahead"';
const EARLY = '- Decided by human in session, 2026-12-01: "take all recommendations"';
const BRIEF_LINE = '- Approved to brief by human in session, YYYY-MM-DD: "[the human\'s answer, word for word, when it only approves writing this brief; not a build go-ahead]"';
const BRIEF_GO = '- Approved to brief by human in session, 2026-12-10: "go ahead"';

const brief = ({ status = 'Status: READY', approval = FAILED, created = 'Created: 2026-12-10', decisions = [], goal = [], handoff = [] } = {}) => [
  '# T-999 fixture',
  status,
  approval,
  'Owner role: owner',
  created,
  '',
  '## Goal',
  'fixture goal',
  ...goal,
  ...(decisions === null ? [] : ['', '## Decisions', ...decisions]),
  '',
  '## Handoff',
  ...handoff,
  '(owner fills in)',
].filter((line) => line !== null).join('\n');

test('DRAFT with a failed check passes', () => {
  assert.equal(checkBrief(brief({ status: 'Status: DRAFT' }), DEC), null);
});

test('DONE with a failed check passes', () => {
  assert.equal(checkBrief(brief({ status: 'Status: DONE' }), DEC), null);
});

test('IN REVIEW with a failed check passes', () => {
  assert.equal(checkBrief(brief({ status: 'Status: IN REVIEW' }), DEC), null);
});

test('READY with the auto form passes', () => {
  assert.equal(checkBrief(brief({ approval: AUTO_LINE }), DEC), null);
  assert.equal(checkBrief(brief({ approval: 'Approval: auto: passes all checks, phase 12  ' }), DEC), null);
});

test('READY with the human-request form passes', () => {
  assert.equal(checkBrief(brief({ approval: 'Approval: human request in session, 2026-12-10' }), DEC), null);
});

test('READY with a failed check and no Decisions section fails', () => {
  assert.equal(checkBrief(brief({ decisions: null }), DEC), REASON);
  assert.equal(checkBrief(brief({ decisions: [] }), DEC), REASON);
});

test('READY with a tag dated on Created and in DECISIONS passes', () => {
  assert.equal(checkBrief(brief({ decisions: [GO] }), DEC), null);
  assert.equal(checkBrief(brief({ decisions: [GO + '   '] }), DEC), null);
});

test('READY with a tag dated after Created passes', () => {
  assert.equal(checkBrief(brief({ created: 'Created: 2026-12-05', decisions: [GO] }), DEC), null);
});

test('READY with a tag dated before Created fails', () => {
  assert.equal(checkBrief(brief({ decisions: [EARLY] }), DEC), REASON);
});

test('READY with a tag missing from DECISIONS fails', () => {
  assert.equal(checkBrief(brief({ decisions: ['- Decided by human in session, 2026-12-10: "not recorded"'] }), DEC), REASON);
  assert.equal(checkBrief(brief({ decisions: [GO + ' (extra text)'] }), DEC), REASON);
});

test('READY with a tag outside the Decisions section fails', () => {
  assert.equal(checkBrief(brief({ goal: [GO] }), DEC), REASON);
  assert.equal(checkBrief(brief({ handoff: [GO] }), DEC), REASON);
  assert.equal(checkBrief(brief({ decisions: null, handoff: [GO] }), DEC), REASON);
});

test('READY with a tag and no Created line fails', () => {
  assert.equal(checkBrief(brief({ created: null, decisions: [GO] }), DEC), REASON);
  assert.equal(checkBrief(brief({ created: 'Created: unknown', decisions: [GO] }), DEC), REASON);
});

test('READY with no Approval line fails', () => {
  assert.equal(checkBrief(brief({ approval: null }), DEC), REASON);
});

test('READY with the auto form missing its phase fails', () => {
  assert.equal(checkBrief(brief({ approval: 'Approval: auto: passes all checks' }), DEC), REASON);
  assert.equal(checkBrief(brief({ approval: 'Approval: auto: passes all checks, phase ' }), DEC), REASON);
  assert.equal(checkBrief(brief({ approval: 'Approval: auto: passes all checks, phase 1 but check a failed' }), DEC), REASON);
});

test('READY in lower case or with trailing text is checked', () => {
  assert.equal(checkBrief(brief({ status: 'Status: ready' }), DEC), REASON);
  assert.equal(checkBrief(brief({ status: 'Status:   Ready (resumed)' }), DEC), REASON);
  assert.equal(checkBrief(brief({ status: 'Status: READY (resumed)', approval: AUTO_LINE }), DEC), null);
});

test('CRLF briefs are read as LF', () => {
  const crlf = (text) => text.replace(/\n/g, '\r\n');
  assert.equal(checkBrief(crlf(brief({ decisions: [GO] })), crlf(DEC)), null);
  assert.equal(checkBrief(crlf(brief({ decisions: null })), crlf(DEC)), REASON);
});

test('a tag with a malformed date does not count', () => {
  assert.equal(checkBrief(brief({ created: 'Created: 2026-12-01', decisions: ['- Decided by human in session, 2026-12-1: "short date"'] }), DEC), REASON);
  assert.equal(checkBrief(brief({ created: 'Created: 2026-12-01', decisions: ['- Decided by human in session, 2026/12/10: "slash date"'] }), DEC), REASON);
});

test('brief names', () => {
  assert.deepEqual(['T-086.md', 't-086.md', 'T-086.MD', 'T-1000.md'].filter((name) => !isBriefName(name)), []);
  assert.deepEqual(['_TEMPLATE.md', 'T-86.md', 'T-086.md.bak', 'T-086-notes.md', 'T-086 .md', 'T-086%2Emd'].filter(isBriefName), []);
});

test('every READY brief in agent-team/tasks has an auto form or a tagged human go-ahead', (t) => {
  const decisionsText = readFileSync(DECISIONS, 'utf8');
  const names = readdirSync(TASKS).filter(isBriefName).sort();
  const texts = names.map((name) => readFileSync(join(TASKS, name), 'utf8'));
  const ready = texts.filter((text) => isReady(toLines(text))).length;
  const failing = names.flatMap((name, index) => {
    const reason = checkBrief(texts[index], decisionsText);
    return reason === null ? [] : [`${name}: ${reason}`];
  });
  t.diagnostic(`checked ${names.length} briefs, ${ready} with Status READY`);
  assert.deepEqual(failing, []);
});

test('READY with only an approval-to-brief tag fails', () => {
  assert.equal(checkBrief(brief({ decisions: [BRIEF_GO] }), DEC), REASON);
});

test('READY with an approval-to-brief tag and a tagged go-ahead passes', () => {
  assert.equal(checkBrief(brief({ decisions: [BRIEF_GO, GO] }), DEC), null);
});

test('near variants of the approval-to-brief tag do not count', () => {
  const variants = [
    '- approved to brief by human in session, 2026-12-10: "go ahead"',
    '- Approved to brief, Decided by human in session, 2026-12-10: "go ahead"',
    '- Decided by human in session (approved to brief), 2026-12-10: "go ahead"',
  ];
  for (const line of variants) {
    assert.equal(checkBrief(brief({ decisions: [line] }), `${DEC}\n${line.slice(2)}`), REASON, line);
  }
});

test('the template\'s approval-to-brief line is refused as a go-ahead', () => {
  const template = readFileSync(join(TASKS, '_TEMPLATE.md'), 'utf8');
  const section = decisionsSection(toLines(template));
  assert.equal(section.filter((line) => line === BRIEF_LINE).length, 1);
  const filled = BRIEF_LINE.replace('YYYY-MM-DD', '2026-12-10').replace(/\[[^\]]*\]/, 'go ahead');
  assert.equal(checkBrief(brief({ decisions: [filled] }), `${DEC}\n${filled.slice(2)}`), REASON);
});
