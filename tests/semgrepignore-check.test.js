import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APPROVED, checkLines, checkTree, report } from '../scripts/semgrepignore-check.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const NAME = '.semgrepignore';
const LF_TEXT = APPROVED.join('\n') + '\n';
const MESSAGE = 'GUARD FAIL [semgrepignore]: .semgrepignore must hold exactly the approved lines, with no tests/ or test/ entry, and only at the repo root';

function withTree(files, run) {
  const root = mkdtempSync(join(resolve(tmpdir()), 'semgrepignore-check-'));
  try {
    for (const [file, content] of Object.entries(files)) {
      const full = join(root, file);
      if (content === null) {
        mkdirSync(full, { recursive: true });
      } else {
        mkdirSync(dirname(full), { recursive: true });
        writeFileSync(full, content);
      }
    }
    return run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const hitsIn = (files) => withTree(files, (root) => checkTree(root).map((hit) => `${hit.file}:${hit.line}: ${hit.rule}`));
const withLines = (lines) => lines.join('\n') + '\n';

test('a. the real repo root gives no finding', () => {
  const found = checkTree(ROOT).map((hit) => `${hit.file}:${hit.line}: ${hit.rule}`);
  assert.deepEqual(found, [], [MESSAGE, ...found].join('\n'));
});

test('b. the approved lines with LF or CRLF line ends give no finding', () => {
  assert.deepEqual(hitsIn({ [NAME]: LF_TEXT }), []);
  assert.deepEqual(hitsIn({ [NAME]: APPROVED.join('\r\n') + '\r\n' }), []);
});

test('c. a 21st line tests/ gives not approved and tests entry at line 21', () => {
  assert.deepEqual(checkLines(withLines([...APPROVED, 'tests/'])), [
    { line: 21, rule: 'not approved' },
    { line: 21, rule: 'tests entry' },
  ]);
});

for (const entry of ['/tests/', '**/test/**', 'TESTS', ' tests/ ', 'test/*', '**/**/tests/*', '//test', 'test']) {
  test(`d. the extra line ${JSON.stringify(entry)} gives tests entry`, () => {
    assert.deepEqual(checkLines(withLines([...APPROVED, entry])).filter((hit) => hit.rule === 'tests entry'), [{ line: 21, rule: 'tests entry' }]);
  });
}

test('d. lines that only look like tests are not a tests entry', () => {
  for (const entry of ['testsuite/', 'tests.js', 'src/tests/', 'contest/', 'my-tests/']) {
    assert.deepEqual(checkLines(withLines([...APPROVED, entry])), [{ line: 21, rule: 'not approved' }], entry);
  }
});

const notApproved = (text) => checkLines(text).filter((hit) => hit.rule === 'not approved').map((hit) => hit.line);

test('e. a removed line is not approved from its place to the end', () => {
  const lines = APPROVED.filter((line) => line !== 'vendor/');
  assert.deepEqual(notApproved(withLines(lines)), [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
});

test('e. two swapped lines are not approved at both places', () => {
  const lines = [...APPROVED];
  [lines[2], lines[3]] = [lines[3], lines[2]];
  assert.deepEqual(notApproved(withLines(lines)), [3, 4]);
});

test('e. a BOM before line 1 is not approved at line 1', () => {
  assert.deepEqual(notApproved('﻿' + LF_TEXT), [1]);
});

test('e. an added blank line is not approved from its place to the end', () => {
  const lines = [...APPROVED.slice(0, 5), '', ...APPROVED.slice(5)];
  assert.deepEqual(notApproved(withLines(lines)), [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]);
});

test('e. a trailing space on one line is not approved at that line', () => {
  const lines = APPROVED.map((line, index) => (index === 9 ? line + ' ' : line));
  assert.deepEqual(notApproved(withLines(lines)), [10]);
});

test('e. a missing final line feed is fine, a doubled one is an extra line', () => {
  assert.deepEqual(checkLines(APPROVED.join('\n')), []);
  assert.deepEqual(checkLines(LF_TEXT + '\n'), [{ line: 21, rule: 'not approved' }]);
});

test('f. no root file, or a folder named .semgrepignore at the root, gives missing', () => {
  assert.deepEqual(hitsIn({ 'src/a.js': 'const a = 1;\n' }), ['.semgrepignore:0: missing']);
  assert.deepEqual(hitsIn({ [NAME]: null }), ['.semgrepignore:0: missing']);
});

test('g. copies below the root in any case and as a folder give copy, sorted by path', () => {
  assert.deepEqual(hitsIn({
    [NAME]: LF_TEXT,
    'sub/.semgrepignore': LF_TEXT,
    'a/b/.SemgrepIgnore': LF_TEXT,
    'c/.semgrepignore': null,
  }), ['a/b/.SemgrepIgnore:0: copy', 'c/.semgrepignore:0: copy', 'sub/.semgrepignore:0: copy']);
});

test('g. copies under node_modules and .git give nothing', () => {
  assert.deepEqual(hitsIn({
    [NAME]: LF_TEXT,
    'node_modules/x/.semgrepignore': 'tests/\n',
    'src/node_modules/.semgrepignore': 'tests/\n',
    '.git/.semgrepignore': 'tests/\n',
    '.git/deep/.semgrepignore': 'tests/\n',
  }), []);
});

test('g. a folder named like a skipped one is still walked', () => {
  assert.deepEqual(hitsIn({
    [NAME]: LF_TEXT,
    'node_modules-old/.semgrepignore': LF_TEXT,
    '.github/.semgrepignore': LF_TEXT,
  }), ['.github/.semgrepignore:0: copy', 'node_modules-old/.semgrepignore:0: copy']);
});

test('h. a folder link named .semgrepignore gives copy and is not followed', () => {
  withTree({ 'target/.semgrepignore': 'tests/\n' }, (outside) => {
    withTree({ [NAME]: LF_TEXT, 'j/keep.txt': 'x\n' }, (root) => {
      symlinkSync(join(outside, 'target'), join(root, 'j', NAME), 'junction');
      symlinkSync(join(outside, 'target'), join(root, 'k'), 'junction');
      assert.deepEqual(checkTree(root).map((hit) => `${hit.file}:${hit.line}: ${hit.rule}`), ['j/.semgrepignore:0: copy']);
    });
    withTree({ 'src/a.js': 'const a = 1;\n' }, (root) => {
      symlinkSync(join(outside, 'target'), join(root, NAME), 'junction');
      assert.deepEqual(checkTree(root).map((hit) => `${hit.file}:${hit.line}: ${hit.rule}`), ['.semgrepignore:0: missing']);
    });
  });
});

test('h. a file link named .semgrepignore gives copy and is not followed', (t) => {
  withTree({ 'target.txt': 'tests/\n' }, (outside) => {
    withTree({ [NAME]: LF_TEXT, 'j/keep.txt': 'x\n' }, (root) => {
      try {
        symlinkSync(join(outside, 'target.txt'), join(root, 'j', NAME), 'file');
      } catch (error) {
        t.skip(`file symlink not made (${error.code}): this OS user may not create file symlinks`);
        return;
      }
      assert.deepEqual(checkTree(root).map((hit) => `${hit.file}:${hit.line}: ${hit.rule}`), ['j/.semgrepignore:0: copy']);
    });
  });
});

test('h. a file link at the root is missing, not read', (t) => {
  withTree({ 'target.txt': LF_TEXT }, (outside) => {
    withTree({ 'src/a.js': 'const a = 1;\n' }, (root) => {
      try {
        symlinkSync(join(outside, 'target.txt'), join(root, NAME), 'file');
      } catch (error) {
        t.skip(`file symlink not made (${error.code}): this OS user may not create file symlinks`);
        return;
      }
      assert.deepEqual(checkTree(root).map((hit) => `${hit.file}:${hit.line}: ${hit.rule}`), ['.semgrepignore:0: missing']);
    });
  });
});

test('i. report gives no lines and code 0 for no finding', () => {
  assert.deepEqual(report([]), { lines: [], code: 0 });
});

test('i. report gives the message, then one path:line: rule line per finding in order, and code 1', () => {
  assert.deepEqual(report([{ file: NAME, line: 21, rule: 'tests entry' }, { file: 'sub/.semgrepignore', line: 0, rule: 'copy' }]), {
    lines: [MESSAGE, '.semgrepignore:21: tests entry', 'sub/.semgrepignore:0: copy'],
    code: 1,
  });
});

test('j. APPROVED is frozen, holds 20 lines and passes checkLines', () => {
  assert.ok(Object.isFrozen(APPROVED));
  assert.equal(APPROVED.length, 20);
  assert.deepEqual(checkLines(APPROVED.join('\n')), []);
  assert.deepEqual(checkLines(LF_TEXT), []);
});
