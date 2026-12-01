import { test } from 'node:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { checkTree } from '../../../scripts/child-process.mjs';

const CP = 'child' + '_process';
const SH = 'sh' + 'ell';
const BAD = "import { execFile } from 'node:" + CP + "';\nexecFile('git', [], { " + SH + ': true });\n';

function withTree(files, run) {
  const root = mkdtempSync(join(resolve(tmpdir()), 'cp-probe-'));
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

const listed = (root) => checkTree(root).findings.map((f) => `${f.file}:${f.line}: ${f.rule}`);

function say(t, name, found) {
  t.diagnostic(`${name}: findings ${JSON.stringify(found)}; bad call gets through: ${found.length === 0 ? 'YES' : 'no'}`);
}

test('probe: %2F and %5C in a file name under tests/', (t) => {
  withTree({ 'tests/a%2Fb.js': BAD, 'tests/c%5Cd.mjs': BAD, 'tests/e%2f.js': BAD }, (root) => say(t, 'encoded separators', listed(root)));
});

test('probe: TESTS and Scripts as the folder names on disk', (t) => {
  withTree({ 'TESTS/a.js': BAD }, (root) => say(t, 'TESTS folder', listed(root)));
  withTree({ 'Scripts/a.mjs': BAD }, (root) => say(t, 'Scripts folder', listed(root)));
});

test('probe: the root path given in another letter case', (t) => {
  withTree({ 'tests/a.js': BAD }, (root) => {
    say(t, 'root path upper case', listed(root.toUpperCase()));
    say(t, 'root path lower case', listed(root.toLowerCase()));
  });
});

test('probe: NODE_MODULES under tests/ and a .MJS file', (t) => {
  withTree({ 'tests/NODE_MODULES/p/a.js': BAD }, (root) => say(t, 'NODE_MODULES folder', listed(root)));
  withTree({ 'tests/A.MJS': BAD }, (root) => say(t, '.MJS extension', listed(root)));
  withTree({ 'tests/node_modules/p/a.js': BAD }, (root) => say(t, 'node_modules folder (skipped by design)', listed(root)));
});

test('probe: 8.3 short name of a long file name', (t) => {
  withTree({ 'tests/averylongfilename.test.js': BAD }, (root) => {
    const short = existsSync(join(root, 'tests', 'AVERYL~1.JS'));
    t.diagnostic(`8.3 short name AVERYL~1.JS exists: ${short}`);
    say(t, 'long name reported', listed(root));
  });
});

test('probe: NTFS alternate data stream holding a bad call', (t) => {
  withTree({ 'tests/x.mjs': 'const a = 1;\n' }, (root) => {
    try {
      writeFileSync(join(root, 'tests', 'x.mjs:s.mjs'), BAD);
    } catch (error) {
      t.diagnostic(`stream not made: ${error.code}`);
      return;
    }
    say(t, 'stream x.mjs:s.mjs', listed(root));
  });
});

function linkProbe(t, name, type, targetIsFolder) {
  withTree({ 'tests/a.js': BAD }, (outside) => {
    withTree({ 'tests/ok.js': 'const a = 1;\n' }, (root) => {
      const target = targetIsFolder ? join(outside, 'tests') : join(outside, 'tests', 'a.js');
      try {
        symlinkSync(target, join(root, 'tests', 'l' + (targetIsFolder ? '' : '.js')), type);
      } catch (error) {
        t.diagnostic(`${name}: not made: ${error.code}`);
        return;
      }
      say(t, name, listed(root));
    });
  });
}

test('probe: symbolic links and junctions to a file and to a folder', (t) => {
  linkProbe(t, 'file symlink to a file', 'file', false);
  linkProbe(t, 'dir symlink to a folder', 'dir', true);
  linkProbe(t, 'junction to a folder', 'junction', true);
  linkProbe(t, 'junction to a file', 'junction', false);
});

test('probe round 2: does Node honour a shell option inherited through __proto__', (t) => {
  const run = (options) => {
    const result = spawnSync('ver', [], { encoding: 'utf8', windowsHide: true, ...options });
    return result.error ? `error ${result.error.code} (no shell used)` : `status ${result.status}, output ${result.stdout.trim() ? 'present' : 'empty'} (cmd.exe ran the builtin ver)`;
  };
  t.diagnostic(`own shell option (control): ${run({ [SH]: true })}`);
  t.diagnostic(`no shell option (control): ${run({})}`);
  t.diagnostic(`inherited through __proto__: ${run({ __proto__: { [SH]: true } })}`);
});

test('probe round 2: a regular expression after ) holding a backtick or a comment opener', (t) => {
  const call = "execFile('git', [], { " + SH + ': true });\n';
  const head = "import { execFile } from 'node:" + CP + "';\n";
  withTree({ 'tests/a.js': head + 'if (x) /`/.test(y);\n' + call + call + 'const z = `end`;\n' + call }, (root) => say(t, 'backtick in a regex after )', listed(root)));
  withTree({ 'tests/a.js': head + 'if (x) /\\/*/.test(y);\n' + call + 'const z = 1; /' + '* *' + '/\n' + call }, (root) => say(t, 'comment opener in a regex after )', listed(root)));
});

test('probe round 2: other file extensions Node can run', (t) => {
  withTree({ 'tests/a.ts': BAD, 'tests/b.mts': BAD, 'tests/c.cts': BAD, 'tests/d': BAD }, (root) => say(t, '.ts, .mts, .cts and no extension', listed(root)));
});

test('probe: tests/ itself a junction to a folder with a bad call', (t) => {
  withTree({ 'tests/a.js': BAD }, (outside) => {
    withTree({}, (root) => {
      symlinkSync(join(outside, 'tests'), join(root, 'tests'), 'junction');
      say(t, 'tests/ as a junction', listed(root));
    });
  });
});
