import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkText, checkTree, report, run, RULE_NAMES } from '../scripts/evidence-deletes.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MESSAGE = 'GUARD FAIL [evidence-deletes]: A *.test.js under agent-team/evidence/ may delete only a folder it made with mkdtempSync under the OS temp dir; list a delete command in the brief instead';
const EV = 'agent-team/evidence/T-999/';
const HEAD = [
  "import { mkdtempSync, rmSync, unlinkSync, rmdirSync } from 'node:fs';",
  "import * as fsp from 'node:fs/promises';",
  "import os, { tmpdir } from 'node:os';",
  "import { join, resolve } from 'node:path';",
].join('\n') + '\n';
const HEAD_LINES = 4;
const DECL = "const T = mkdtempSync(join(tmpdir(), 'x-'));\n";
const BAD = "rmSync('x.txt');\n";
const GOOD_CALLS = ["rmSync(T, { recursive: true, force: true });", "rmSync(join(T, 'a', 'b.txt'));", 'await fsp.rm(T);'];
const GRANDFATHERED = 'agent-team/evidence/T-060/scratch/serve.test.js';

function withTree(files, body) {
  const root = mkdtempSync(join(resolve(tmpdir()), 'evidence-deletes-'));
  try {
    for (const [file, content] of Object.entries(files)) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), content);
    }
    return body(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const lines = (root) => checkTree(root).map((f) => `${f.file}:${f.line}: ${f.rule}`);
const found = (files) => withTree(files, lines);
const deletesAt = (...at) => at.map((line) => ({ line, rule: 'delete' }));

test('a. the T-060 shape: a cleanup test deleting a file next to itself gives one delete finding and run fails with the message first', () => {
  const text = [
    "import { rmSync } from 'node:fs';",
    "import { dirname, join } from 'node:path';",
    "import { fileURLToPath } from 'node:url';",
    "rmSync(join(dirname(fileURLToPath(import.meta.url)), 'exit.test.js'));",
    '',
  ].join('\n');
  const file = EV + 'scratch/controls/cleanup.test.js';
  withTree({ [file]: text }, (root) => {
    assert.deepEqual(lines(root), [file + ':4: delete']);
    const result = run(root);
    assert.equal(result.code, 1);
    assert.deepEqual(result.lines, [MESSAGE, file + ':4: delete']);
  });
  assert.deepEqual(RULE_NAMES, ['delete', 'link', 'read']);
});

test('b. deletes of a literal, another name, .., a nested literal, a member, a parameter, an unclosed or split call, ?. or a comment before ( are findings', () => {
  const bad = [
    "rmSync('x.txt');",
    'unlinkSync(ROOT);',
    "rmdirSync(join(T, '..'));",
    "fs.rmSync(join(T, 'a/b'));",
    'await rm(repo.root, { recursive: true });',
    'unlink(p);',
    'rmSync(T',
    "rmSync\n('x.txt');",
    "rmSync /" + "* c *" + "/ ('x.txt');",
    "rmSync?.('x.txt');",
    'const del = unlinkSync;',
    "rmSync`x`;",
  ];
  for (const line of bad) {
    assert.deepEqual(checkText(HEAD + DECL + line + '\n'), deletesAt(HEAD_LINES + 2), line);
  }
});

test('c. a temp name from each of the four tmpdir forms passes; other roots, a reassignment or an own tmpdir fail', () => {
  const calls = GOOD_CALLS.join('\n') + '\n';
  for (const base of ['tmpdir()', 'os.tmpdir()', 'resolve(tmpdir())', 'resolve(os.tmpdir())']) {
    assert.deepEqual(checkText(HEAD + `const T = mkdtempSync(join(${base}, 'x-'));\n` + calls), [], base);
  }
  const variants = [
    ["mkdtempSync(join(ROOT, 'x'))", "const T = mkdtempSync(join(ROOT, 'x'));\n"],
    ["mkdtempSync('x')", "const T = mkdtempSync('x');\n"],
    ['reassigned', DECL + "T = 'y';\n"],
    ['own tmpdir', DECL + "const tmpdir = () => '.';\n"],
  ];
  for (const [name, decl] of variants) {
    const first = HEAD_LINES + decl.split('\n').length;
    assert.deepEqual(checkText(HEAD + decl + calls), deletesAt(first, first + 1, first + 2), name);
  }
});

test('d. only names ending .test.js in any case are checked, and node_modules is skipped', () => {
  const files = {
    [EV + 'x.mjs']: BAD,
    [EV + 'x.test.mjs']: BAD,
    [EV + 'test.js.txt']: BAD,
    [EV + 'node_modules/pkg/y.test.js']: BAD,
    [EV + 'up/X.TEST.JS']: BAD,
  };
  assert.deepEqual(found(files), [EV + 'up/X.TEST.JS:1: delete']);
});

test('e. a junction or a symbolic link under agent-team/evidence/ is a link finding and is not followed', (t) => {
  withTree({ 'outside/bad.test.js': BAD, [EV + 'keep.txt']: 'x\n' }, (root) => {
    const skipped = [];
    const expected = [];
    try {
      symlinkSync(join(root, 'outside'), join(root, EV + 'linked'), 'junction');
      expected.push(EV + 'linked:0: link');
    } catch (error) {
      skipped.push(`junction not made (${error.code}): this OS user may not create junctions`);
    }
    try {
      symlinkSync(join(root, 'outside', 'bad.test.js'), join(root, EV + 'l.test.js'), 'file');
      expected.unshift(EV + 'l.test.js:0: link');
    } catch (error) {
      skipped.push(`file symlink not made (${error.code}): this OS user may not create file symlinks`);
    }
    if (expected.length === 0) {
      t.skip(skipped.join('; '));
      return;
    }
    for (const reason of skipped) t.diagnostic(reason);
    assert.deepEqual(lines(root), expected.sort());
  });
});

test('f. a grandfathered file passes only with its pinned bytes at its pinned path', () => {
  const bytes = readFileSync(join(ROOT, GRANDFATHERED));
  assert.ok(checkText(bytes.toString('utf8')).length > 0);
  assert.deepEqual(found({ [GRANDFATHERED]: bytes }), []);
  const changed = Buffer.from(bytes);
  changed[changed.length - 1] = changed[changed.length - 1] === 32 ? 33 : 32;
  assert.ok(found({ [GRANDFATHERED]: changed }).length > 0);
  const moved = found({ [EV + 'serve.test.js']: bytes });
  assert.ok(moved.length > 0);
  assert.ok(moved.every((line) => line.startsWith(EV + 'serve.test.js:')));
});

test('g. the real tree gives exit 0 and no lines', () => {
  assert.deepEqual(run(ROOT), { lines: [], code: 0 });
});

test('h. output drops control characters and never holds the temp-dir path', () => {
  const printed = report([{ file: 'agent-team/evidence/a\u0007b\u007f.test.js', line: 3, rule: 'delete' }]);
  assert.deepEqual(printed, { lines: [MESSAGE, 'agent-team/evidence/ab.test.js:3: delete'], code: 1 });
  withTree({ [EV + 'a.test.js']: HEAD + DECL + 'rmSync(T + "x");\n' }, (root) => {
    const result = run(root);
    assert.equal(result.code, 1);
    assert.ok(result.lines.every((line) => !line.includes(root) && !line.includes(tmpdir())));
  });
});
