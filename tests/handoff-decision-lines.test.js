import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const MESSAGE = 'write the judgment call as "- Agent decision, YYYY-MM-DD: [choice]. Options: [...]. Why: [...]. Undo: [...]." (agent-team/tasks/_TEMPLATE.md ## Decisions)';

const FROZEN = [
  'agent-team/evidence/T-047/handoff.md',
  'agent-team/evidence/T-051/handoff.md',
  'agent-team/evidence/T-052/handoff.md',
  'agent-team/evidence/T-053/handoff.md',
  'agent-team/evidence/T-054/handoff.md',
  'agent-team/evidence/T-056/handoff.md',
  'agent-team/evidence/T-057/handoff.md',
  'agent-team/evidence/T-060/handoff.md',
  'agent-team/evidence/T-063/fix1-handoff.md',
  'agent-team/evidence/T-063/handoff.md',
  'agent-team/evidence/T-064/handoff.md',
  'agent-team/evidence/T-066/handoff.md',
  'agent-team/evidence/T-069/handoff.md',
  'agent-team/evidence/T-070/handoff.md',
  'agent-team/evidence/T-071/handoff.md',
  'agent-team/evidence/T-072/handoff.md',
  'agent-team/evidence/T-073/handoff.md',
  'agent-team/evidence/T-075/handoff.md',
  'agent-team/evidence/T-077/handoff.md',
  'agent-team/evidence/T-079/handoff.md',
  'agent-team/evidence/T-080/handoff.md',
  'agent-team/evidence/T-081/handoff.md',
  'agent-team/evidence/T-083/handoff.md',
  'agent-team/evidence/T-086/handoff.md',
  'agent-team/evidence/T-088/handoff.md',
  'agent-team/evidence/T-091/handoff.md',
  'agent-team/evidence/T-101/handoff.md',
  'agent-team/evidence/T-107/handoff.md',
  'agent-team/evidence/T-136/handoff.md',
  'agent-team/tasks/T-001.md',
  'agent-team/tasks/T-002.md',
  'agent-team/tasks/T-003.md',
  'agent-team/tasks/T-004.md',
  'agent-team/tasks/T-005.md',
  'agent-team/tasks/T-007.md',
  'agent-team/tasks/T-012.md',
  'agent-team/tasks/T-016.md',
  'agent-team/tasks/T-017.md',
  'agent-team/tasks/T-018.md',
  'agent-team/tasks/T-022.md',
  'agent-team/tasks/T-023.md',
  'agent-team/tasks/T-026.md',
  'agent-team/tasks/T-027.md',
  'agent-team/tasks/T-028.md',
  'agent-team/tasks/T-030.md',
  'agent-team/tasks/T-037.md',
  'agent-team/tasks/T-038.md',
  'agent-team/tasks/T-039.md',
  'agent-team/tasks/T-040.md',
  'agent-team/tasks/T-041.md',
  'agent-team/tasks/T-042.md',
  'agent-team/tasks/T-046.md',
  'agent-team/tasks/T-047.md',
  'agent-team/tasks/T-051.md',
  'agent-team/tasks/T-052.md',
  'agent-team/tasks/T-053.md',
  'agent-team/tasks/T-054.md',
  'agent-team/tasks/T-056.md',
  'agent-team/tasks/T-057.md',
  'agent-team/tasks/T-060.md',
  'agent-team/tasks/T-063.md',
  'agent-team/tasks/T-064.md',
  'agent-team/tasks/T-066.md',
  'agent-team/tasks/T-069.md',
  'agent-team/tasks/T-070.md',
  'agent-team/tasks/T-071.md',
  'agent-team/tasks/T-072.md',
  'agent-team/tasks/T-073.md',
  'agent-team/tasks/T-075.md',
  'agent-team/tasks/T-076.md',
  'agent-team/tasks/T-079.md',
  'agent-team/tasks/T-080.md',
  'agent-team/tasks/T-081.md',
  'agent-team/tasks/T-083.md',
  'agent-team/tasks/T-088.md',
  'agent-team/tasks/T-091.md',
  'agent-team/tasks/T-101.md',
  'agent-team/tasks/T-107.md',
];

const PREFIX = /^(?:[ \t>*+#_-]|[0-9]+[.)])*/;
const TASK_DIR = /^T-[0-9]{3,}$/;
const BRIEF = /^T-[0-9]{3,}\.md$/;

const lines = (text) => text.replace(/\r\n/g, '\n').split('\n');

const isFlagged = (line) => {
  const rest = line.replace(PREFIX, '').toLowerCase();
  return rest.startsWith('owner choice') || rest.startsWith('owner decision');
};

const flaggedLines = (text) => lines(text).map((line, index) => [index + 1, line]).filter(([, line]) => isFlagged(line)).map(([at]) => at);

const handoffSection = (text) => {
  let inside = false;
  return lines(text).map((line) => {
    if (line === '## Handoff') {
      inside = true;
      return '';
    }
    if (line.startsWith('## ')) inside = false;
    return inside ? line : '';
  }).join('\n');
};

const dirents = (dir) => readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.name !== 'node_modules');

const checkedFiles = (root) => {
  const found = [];
  const evidence = join(root, 'agent-team', 'evidence');
  for (const folder of dirents(evidence)) {
    if (!folder.isDirectory() || !TASK_DIR.test(folder.name)) continue;
    for (const file of dirents(join(evidence, folder.name))) {
      const name = file.name.toLowerCase();
      if (file.isFile() && (name.endsWith('handoff.md') || name.endsWith('handoff.txt'))) found.push(`agent-team/evidence/${folder.name}/${file.name}`);
    }
  }
  for (const file of dirents(join(root, 'agent-team', 'tasks'))) {
    if (file.isFile() && BRIEF.test(file.name)) found.push(`agent-team/tasks/${file.name}`);
  }
  return found.sort();
};

const flaggedIn = (root, path) => {
  const text = readFileSync(join(root, ...path.split('/')), 'utf8');
  return flaggedLines(path.startsWith('agent-team/tasks/') ? handoffSection(text) : text);
};

const findings = (root, frozen) => checkedFiles(root).filter((path) => !frozen.includes(path)).flatMap((path) => flaggedIn(root, path).map((at) => `${path}:${at}: ${MESSAGE}`));

const withTree = (files, work) => {
  const base = mkdtempSync(join(resolve(tmpdir()), 'handoff-decision-'));
  try {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(base, path)), { recursive: true });
      writeFileSync(join(base, path), text);
    }
    mkdirSync(join(base, 'agent-team', 'evidence'), { recursive: true });
    mkdirSync(join(base, 'agent-team', 'tasks'), { recursive: true });
    return work(base);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
};

test('flagged lines', () => {
  const flagged = ['- Owner choices:', '  - Owner choice: x', '### Owner choices', '**Owner choice**:', '1. Owner decision:', '> - Owner decisions: y', '\t+ OWNER CHOICE z', '_Owner choice_', '12) Owner choice', '- 2. Owner decision'];
  const clean = ['- Agent decision, 2026-12-23: a. Options: a, b. Why: c. Undo: d.', 'the owner chose X', 'Owner role: owner', '- Deviations: none', '- Owner: choice', 'Ownerchoice', '- 3x Owner choice', '(Owner choice)'];
  for (const line of flagged) assert.equal(isFlagged(line), true, `must be flagged: ${line}`);
  for (const line of clean) assert.equal(isFlagged(line), false, `must pass: ${line}`);
  assert.deepEqual(flaggedLines([...clean, ...flagged].join('\r\n')), flagged.map((_, index) => clean.length + index + 1));
});

test('handoff section only', () => {
  const brief = ['# T-999 x', '## Decisions', '- Owner choice: before', '## Handoff', '- Status: DONE', '- Owner choices: inside', '### Owner decision', '## Review', '- Owner choice: after', '## Handoff ', '- Owner choice: not a Handoff heading'].join('\n');
  assert.deepEqual(flaggedLines(handoffSection(brief)), [6, 7]);
  assert.deepEqual(flaggedLines(handoffSection('## Handoff\n- Owner choice: last')), [2]);
});

test('file selection', () => {
  const files = {
    'agent-team/evidence/T-901/handoff.md': '- Status: DONE\n- Owner choices: a\n',
    'agent-team/evidence/T-901/precheck.txt': '- Owner choices: not a handoff file\n',
    'agent-team/evidence/T-901/sub/handoff.md': '- Owner choices: not directly in the task folder\n',
    'agent-team/tasks/T-901.md': '# T-901\n## Context\n- Owner choice: outside\n## Handoff\n- Agent decision, 2026-12-24: a. Options: a, b. Why: c. Undo: d.\n',
    'agent-team/tasks/T-902.md': '# T-902\r\n## Handoff\r\n- Status: DONE\r\n- Owner choice: inside\r\n## Review\r\n',
    'agent-team/tasks/_TEMPLATE.md': '## Handoff\n- Owner choice: template\n',
  };
  withTree(files, (base) => {
    assert.deepEqual(checkedFiles(base), ['agent-team/evidence/T-901/handoff.md', 'agent-team/tasks/T-901.md', 'agent-team/tasks/T-902.md']);
    assert.deepEqual(findings(base, []), [`agent-team/evidence/T-901/handoff.md:2: ${MESSAGE}`, `agent-team/tasks/T-902.md:4: ${MESSAGE}`]);
    assert.deepEqual(findings(base, ['agent-team/tasks/T-902.md']), [`agent-team/evidence/T-901/handoff.md:2: ${MESSAGE}`]);
  });
});

test('probes', (t) => {
  const line = '- Owner choices: probe\n';
  const files = {
    'agent-team/evidence/t-133/handoff.md': line,
    'agent-team/evidence/T-903/HANDOFF.MD': line,
    'agent-team/evidence/T-904/handoff%2Emd': line,
    'outside/handoff.md': line,
  };
  withTree(files, (base) => {
    symlinkSync(join(base, 'outside'), join(base, 'agent-team', 'evidence', 'T-905'), 'junction');
    mkdirSync(join(base, 'agent-team', 'evidence', 'T-906'));
    let fileLink = true;
    try {
      symlinkSync(join(base, 'outside', 'handoff.md'), join(base, 'agent-team', 'evidence', 'T-906', 'handoff.md'), 'file');
    } catch (error) {
      fileLink = false;
      t.diagnostic(`file symlink probe not run: ${error.code}`);
    }
    const found = findings(base, []);
    for (const entry of found) t.diagnostic(`reported: ${entry.split(':')[0]}`);
    assert.deepEqual(found, [`agent-team/evidence/T-903/HANDOFF.MD:1: ${MESSAGE}`]);
    t.diagnostic(`not reported: t-133 folder, handoff%2Emd, junction T-905${fileLink ? ', file symlink T-906' : ''}`);
  });
});

test('no new owner choice lines in this repo', () => {
  const found = findings(ROOT, FROZEN);
  assert.deepEqual(found, [], found.join('\n'));
});

test('every frozen file still holds a flagged line', () => {
  assert.deepEqual(FROZEN, [...new Set(FROZEN)].sort(), 'FROZEN must be sorted with no repeats');
  const checked = new Set(checkedFiles(ROOT));
  const stale = FROZEN.filter((path) => !checked.has(path) || flaggedIn(ROOT, path).length === 0);
  assert.deepEqual(stale, [], stale.map((path) => `${path}: no flagged line left; remove it from FROZEN`).join('\n'));
});
