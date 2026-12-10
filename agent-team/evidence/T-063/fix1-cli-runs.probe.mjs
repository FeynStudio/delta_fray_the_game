import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..', '..');
const SCRIPT = join(ROOT, 'scripts', 'merge-eligibility.mjs');
const SETTINGS = join(ROOT, '.claude', 'settings.json');
const USAGE = 'usage: node scripts/merge-eligibility.mjs --changed <file> [--brief <file>] [--settings <file>]';
const PATHS_ONLY = 'ELIGIBLE (paths only, review records not checked)';
const OFF_LIST = ': not on the auto-merge path list (human merge)';
const BRIEF = ['# T-999 Fixture', 'Status: IN REVIEW', '', '## Decisions', '', '## Review', '### Review round 1', '- Verdict: APPROVE', ''].join('\n');
const TEMPLATE_BRIEF = ['# T-999 Fixture', 'Status: IN REVIEW', '', '## Decisions', '', '## Review', '### Review round 1', '- Verdict: APPROVE | CHANGES NEEDED | REJECT', ''].join('\n');

function start(t, script, args) {
  let result;
  try {
    result = { code: 0, out: execFileSync(process.execPath, [script, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) };
  } catch (error) {
    result = { code: error.status, out: error.stdout };
  }
  t.diagnostic('exit ' + result.code + ': ' + result.out.trimEnd().split('\n').join(' | '));
  return result;
}

function withTemp(body) {
  const dir = mkdtempSync(join(resolve(tmpdir()), 'merge-eligibility-'));
  try {
    const put = (name, text) => {
      writeFileSync(join(dir, name), text);
      return join(dir, name);
    };
    body(dir, put);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('no arguments gives the usage line and exit 2', (t) => {
  assert.deepEqual(start(t, SCRIPT, []), { code: 2, out: USAGE + '\n' });
});

test('a missing changed file gives the ENOENT line and exit 2', (t) => {
  withTemp((dir) => {
    assert.deepEqual(start(t, SCRIPT, ['--changed', join(dir, 'none.txt')]), { code: 2, out: 'merge-eligibility: cannot read --changed file (ENOENT)\n' });
  });
});

test('an eligible brief and list give ELIGIBLE, and the list alone gives the paths-only line', (t) => {
  withTemp((dir, put) => {
    const changed = put('changed.txt', 'tests/a.test.js\nagent-team/FEATURE_MAP.md\n');
    const brief = put('brief.md', BRIEF);
    assert.deepEqual(start(t, SCRIPT, ['--changed', changed, '--brief', brief]), { code: 0, out: 'ELIGIBLE\n' });
    assert.deepEqual(start(t, SCRIPT, ['--changed', changed]), { code: 0, out: PATHS_ONLY + '\n' });
  });
});

test('a list with src/game.js is not eligible, and a lone copy of the script with --settings agrees', (t) => {
  withTemp((dir, put) => {
    const changed = put('changed.txt', 'src/game.js\n');
    const expected = { code: 1, out: 'NOT ELIGIBLE\n- src/game.js' + OFF_LIST + '\n' };
    assert.deepEqual(start(t, SCRIPT, ['--changed', changed]), expected);
    copyFileSync(SCRIPT, join(dir, 'merge-eligibility.mjs'));
    copyFileSync(SETTINGS, join(dir, 'settings.json'));
    assert.deepEqual(start(t, join(dir, 'merge-eligibility.mjs'), ['--changed', changed, '--settings', join(dir, 'settings.json')]), expected);
  });
});

test('the default settings protect tests/serve.test.js', (t) => {
  withTemp((dir, put) => {
    const changed = put('changed.txt', 'tests/serve.test.js\n');
    assert.deepEqual(start(t, SCRIPT, ['--changed', changed]), { code: 1, out: 'NOT ELIGIBLE\n- tests/serve.test.js: protected (deny list in .claude/settings.json)\n' });
  });
});

test('fix1: an untranslatable deny entry gives the bad-settings line and exit 2', (t) => {
  withTemp((dir, put) => {
    const changed = put('changed.txt', 'tests/a.test.js\n');
    const settings = put('settings.json', JSON.stringify({ permissions: { deny: ['Edit(./scripts/[xy].mjs)'] } }));
    assert.deepEqual(start(t, SCRIPT, ['--changed', changed, '--settings', settings]), { code: 2, out: 'merge-eligibility: cannot read --settings file (bad settings)\n' });
  });
});

test('fix1: another brief and the scenario runner are human-merged', (t) => {
  withTemp((dir, put) => {
    const changed = put('changed.txt', 'agent-team/tasks/T-060.md\nscripts/run-scenario.mjs\n');
    assert.deepEqual(start(t, SCRIPT, ['--changed', changed]), {
      code: 1,
      out: 'NOT ELIGIBLE\n- agent-team/tasks/T-060.md' + OFF_LIST + '\n- scripts/run-scenario.mjs' + OFF_LIST + '\n',
    });
  });
});

test('fix1: an unfilled template verdict is not APPROVE', (t) => {
  withTemp((dir, put) => {
    const changed = put('changed.txt', 'tests/a.test.js\n');
    const brief = put('brief.md', TEMPLATE_BRIEF);
    assert.deepEqual(start(t, SCRIPT, ['--changed', changed, '--brief', brief]), { code: 1, out: 'NOT ELIGIBLE\n- last review round is not APPROVE\n' });
  });
});

test('fix1 real repo: the T-057 merge list with the T-057 brief, without it, and without its two human-merge paths', (t) => {
  const changed = join(HERE, 't057-changed.txt');
  const tooling = join(HERE, 'fix1-t057-tooling.txt');
  const brief = join(ROOT, 'agent-team', 'tasks', 'T-057.md');
  const pathReasons = '- agent-team/tasks/_TEMPLATE.md' + OFF_LIST + '\n- tests/brief-template.test.js' + OFF_LIST + '\n';
  assert.deepEqual(start(t, SCRIPT, ['--changed', changed, '--brief', brief]), { code: 1, out: 'NOT ELIGIBLE\n' + pathReasons + '- brief Status is DONE, not IN REVIEW\n' });
  assert.deepEqual(start(t, SCRIPT, ['--changed', changed]), { code: 1, out: 'NOT ELIGIBLE\n' + pathReasons });
  assert.deepEqual(start(t, SCRIPT, ['--changed', tooling]), { code: 0, out: PATHS_ONLY + '\n' });
});
