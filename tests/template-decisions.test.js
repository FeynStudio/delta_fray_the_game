import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATE = readFileSync(join(ROOT, 'agent-team', 'tasks', '_TEMPLATE.md'), 'utf8').replace(/\r\n/g, '\n');
const LINES = TEMPLATE.split('\n');

const STOP_DECIDE = '- A judgment call or open question that is not a hard stop: pick the most reversible option, record it as an Agent decision line (format under ## Decisions; owners put it in the handoff and the main session copies it into this brief), and continue. Agent decisions do not block auto-merge.';
const STOP_HARD = '- A hard stop (credentials or accounts, money or pricing, deleting data, sending anything external, edits to protected or deny-listed files, changes to the DESIGN.md pillars, an unverified feedback line, anything that cannot be undone), missing access or a missing dependency: report BLOCKED with the exact need (the main session writes it under ## Decisions as an Open question for the human line and sets Status: BLOCKED), and stop.';
const NOTE_LINE = '(one line each, also copied to agent-team/DECISIONS.md. Human lines hold only the human\'s own words, tagged as below. Agents write an Agent decision line, in the format below, for a judgment call or open question that is not a hard stop, and an Open question for the human line only for a hard stop (see ## Stop rule). Agents never write Human feedback or Human answer lines.)';
const AGENT_LINE = '- Agent decision, YYYY-MM-DD: [choice]. Options: [the options considered]. Why: [the reason]. Undo: [how to reverse it].';
const DECIDED_LINE = '- Decided by human in session, YYYY-MM-DD: "[the human\'s answer, word for word]"';
const BRIEF_LINE = '- Approved to brief by human in session, YYYY-MM-DD: "[the human\'s answer, word for word, when it only approves writing this brief; not a build go-ahead]"';

const section = (name) => {
  const start = LINES.indexOf(`## ${name}`);
  assert.ok(start >= 0, `## ${name} must be in the template`);
  const rest = LINES.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith('## '));
  return end < 0 ? rest : rest.slice(0, end);
};

const count = (lines, wanted) => lines.filter((line) => line === wanted).length;

const bare = (line) => line.replace(/^\s+/, '').replace(/^- /, '');

const startingWith = (prefix) => LINES.map((line, index) => [index + 1, bare(line)]).filter(([, text]) => text.startsWith(prefix)).map(([at]) => `line ${at}`);

test('a. the Decisions section holds the Agent decision format line exactly once', () => {
  assert.equal(count(section('Decisions'), AGENT_LINE), 1);
});

test('b. the Decisions note line comes first and no line starts with Open question for the human', () => {
  const first = section('Decisions').find((line) => line.trim() !== '');
  assert.equal(first, NOTE_LINE);
  assert.deepEqual(startingWith('Open question for the human'), []);
});

test('c. the Stop rule section holds the decide line and the hard-stop line once each, decide first', () => {
  const lines = section('Stop rule');
  assert.equal(count(lines, STOP_DECIDE), 1);
  assert.equal(count(lines, STOP_HARD), 1);
  assert.ok(lines.indexOf(STOP_DECIDE) < lines.indexOf(STOP_HARD), 'the decide line must come before the hard-stop line');
});

test('d. the template holds none of the old stop-and-ask wording', () => {
  assert.equal(TEMPLATE.includes('human answers only'), false);
  assert.equal(TEMPLATE.includes('a missing dependency or a human decision: set Status: BLOCKED'), false);
});

test('e. no template line starts with Human feedback or Human answer', () => {
  assert.deepEqual([...startingWith('Human feedback'), ...startingWith('Human answer')], []);
});

test('f. the Decisions section holds the approval-to-brief tag line exactly once, directly after the Decided by human line', () => {
  const lines = section('Decisions');
  assert.equal(count(lines, BRIEF_LINE), 1);
  assert.equal(count(lines, DECIDED_LINE), 1);
  assert.equal(lines.indexOf(BRIEF_LINE), lines.indexOf(DECIDED_LINE) + 1);
});
