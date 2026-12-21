import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FROZEN_EVIDENCE, checkTree, findHidden, report } from '../scripts/hidden-code.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MESSAGE = 'GUARD FAIL [hidden-code]: Use LF or CRLF line ends only (no lone CR, U+2028 or U+2029) and no HTML comment markers in .js, .mjs or .cjs files';
const CR = '\r';
const LF = '\n';
const LS = String.fromCharCode(0x2028);
const PS = String.fromCharCode(0x2029);
const OPEN = '<' + '!--';
const CLOSE = '--' + '>';
const HIT = 'a' + CR + 'b' + LF;
const LONE = (file) => ({ file, line: 1, rule: 'lone-cr' });

function withTree(files, run) {
  const root = mkdtempSync(join(resolve(tmpdir()), 'hidden-code-'));
  try {
    for (const [file, content] of Object.entries(files)) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), content);
    }
    return run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('findHidden reports a lone CR, U+2028 and U+2029 in any file', () => {
  const text = 'a' + CR + LF + 'b' + CR + 'c' + LS + 'd' + LF + 'e' + PS + LF + 'f' + CR;
  const expected = [
    { line: 2, rule: 'lone-cr' },
    { line: 2, rule: 'u2028' },
    { line: 3, rule: 'u2029' },
    { line: 4, rule: 'lone-cr' },
  ];
  for (const name of ['x.sh', 'x.txt', 'x.mjs', 'x']) {
    assert.deepEqual(findHidden(text, name), expected, name);
    assert.deepEqual(findHidden('a' + LF + 'b' + CR + LF + 'c' + CR + LF + LF, name), [], name);
  }
});

test('findHidden reports HTML comment markers only in .js, .mjs and .cjs in any case', () => {
  const text = 'a ' + OPEN + 'b' + LF + 'b' + CLOSE + 'c';
  const both = [{ line: 1, rule: 'html-open' }, { line: 2, rule: 'html-close' }];
  for (const name of ['x.js', 'x.MJS', 'x.Cjs']) assert.deepEqual(findHidden(text, name), both, name);
  for (const name of ['x.sh', 'x.json', 'x.ts']) assert.deepEqual(findHidden(text, name), [], name);
});

test('checkTree walks scripts/, tests/, src/, sim/, index.html and agent-team/evidence/ scripts, and nothing else', () => {
  const files = {
    'scripts/a.mjs': HIT,
    'tests/deep/er/b.js': HIT,
    'src/c.js': HIT,
    'sim/d.mjs': HIT,
    'index.html': HIT,
    'agent-team/evidence/T-900/a.mjs': HIT,
    'agent-team/evidence/T-900/b.sh': HIT,
    'agent-team/evidence/T-001/c.html': HIT,
    'agent-team/evidence/T-900/e.CJS': HIT,
    'agent-team/x.mjs': HIT,
    'agent-team/evidence/T-900/d.txt': HIT,
    'agent-team/evidence/node_modules/p/x.js': HIT,
    'docs/x.js': HIT,
    'tests/node_modules/p/x.js': HIT,
  };
  withTree(files, (root) => {
    assert.deepEqual(checkTree(root, []), [
      LONE('agent-team/evidence/T-001/c.html'),
      LONE('agent-team/evidence/T-900/a.mjs'),
      LONE('agent-team/evidence/T-900/b.sh'),
      LONE('agent-team/evidence/T-900/e.CJS'),
      LONE('index.html'),
      LONE('scripts/a.mjs'),
      LONE('sim/d.mjs'),
      LONE('src/c.js'),
      LONE('tests/deep/er/b.js'),
    ]);
  });
});

test('index.html is checked for line breaks only', () => {
  withTree({ 'index.html': 'a ' + OPEN + ' b ' + CLOSE + LF }, (root) => assert.deepEqual(checkTree(root, []), []));
  withTree({ 'index.html': HIT }, (root) => assert.deepEqual(checkTree(root, []), [LONE('index.html')]));
});

test('checkTree reports links without following them', (t) => {
  const files = { 'outside/hit.mjs': HIT, 'outside/dir/hit.mjs': HIT, 'repo/tests/clean.mjs': 'export const a = 1;' + LF };
  withTree(files, (root) => {
    const repo = join(root, 'repo');
    symlinkSync(join(root, 'outside', 'dir'), join(repo, 'tests', 'j'), 'junction');
    const expected = [{ file: 'tests/j', line: 0, rule: 'link' }];
    try {
      symlinkSync(join(root, 'outside', 'hit.mjs'), join(repo, 'tests', 'l.mjs'), 'file');
      expected.push({ file: 'tests/l.mjs', line: 0, rule: 'link' });
    } catch (error) {
      t.diagnostic(`file symlink not made (${error.code}): this OS user may not create file symlinks`);
    }
    assert.deepEqual(checkTree(repo), expected);
  });
});

test('checkTree drops only the exact frozen evidence hits', () => {
  const file = 'agent-team/evidence/T-900/a.mjs';
  const frozen = [file + ':1: lone-cr', 'scripts/a.mjs:1: lone-cr', 'index.html:1: lone-cr'];
  withTree({ [file]: HIT }, (root) => assert.deepEqual(checkTree(root, frozen), []));
  withTree({ [file]: LF + HIT }, (root) => assert.deepEqual(checkTree(root, frozen), [{ file, line: 2, rule: 'lone-cr' }]));
  withTree({ 'scripts/a.mjs': HIT, 'index.html': HIT }, (root) => assert.deepEqual(checkTree(root, frozen), [LONE('index.html'), LONE('scripts/a.mjs')]));
});

test('report gives the message and one line per finding', () => {
  assert.deepEqual(report([]), { lines: [], code: 0 });
  const found = [{ file: 'scripts/a.mjs', line: 1, rule: 'lone-cr' }, { file: 'src/b.js', line: 0, rule: 'link' }];
  assert.deepEqual(report(found), { lines: [MESSAGE, 'scripts/a.mjs:1: lone-cr', 'src/b.js:0: link'], code: 1 });
});

test('the checked files of this repo have no hidden code outside the frozen list', () => {
  const found = checkTree(ROOT);
  assert.deepEqual(found, [], report(found).lines.join(LF));
});

test('every frozen evidence hit is still found', () => {
  const all = report(checkTree(ROOT, [])).lines;
  assert.notEqual(FROZEN_EVIDENCE.length, 0);
  assert.deepEqual(FROZEN_EVIDENCE.filter((entry) => !all.includes(entry)), []);
});
