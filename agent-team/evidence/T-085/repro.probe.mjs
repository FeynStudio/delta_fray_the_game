import { test } from 'node:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { checkTree } from '../../../scripts/child-process.mjs';

const FIXTURES = [
  ['P1', String.raw`'tasklist'`],
  ['P2', String.raw`'TASKLIST'`],
  ['P3', String.raw`'tasklist.exe'`],
  ['P4', String.raw`'C:\\Windows\\System32\\tasklist.exe'`],
  ['P5', String.raw`'c:\\windows\\system32\\tasklist.exe'`],
  ['P6', String.raw`'C:/Windows/System32/tasklist.exe'`],
  ['P7', String.raw`'C:%5CWindows%5CSystem32%5Ctasklist.exe'`],
  ['P8', String.raw`'C:\\Windows\\SYSTEM~1\\tasklist.exe'`],
  ['P9', String.raw`'TASKLI~1.EXE'`],
  ['P10', String.raw`'tasklist.exe::$DATA'`],
  ['P11', String.raw`'C:\\Windows\\System32\\tasklist.exe::$DATA'`],
  ['P12', String.raw`'C:\\link\\tasklist.exe'`],
  ['P13', String.raw`'\\\\?\\C:\\Windows\\System32\\tasklist.exe'`],
  ['P14', String.raw`'tasklist.'`],
  ['P15', String.raw`'tasklist '`],
  ['P16', String.raw`'task\x6cist'`],
  ['P17', String.raw`'git'`],
];

for (const [name, command] of FIXTURES) {
  test(name, (t) => {
    const root = mkdtempSync(join(resolve(tmpdir()), 't085-'));
    try {
      mkdirSync(join(root, 'tests'));
      writeFileSync(join(root, 'tests', 'a.js'), "import { execFile } from 'node:child_process';\nexecFile(" + command + ', []);\n');
      const lines = checkTree(root).findings.map((f) => `${f.file}:${f.line}: ${f.rule}`);
      t.diagnostic(`${name}: ${lines.length === 0 ? 'none' : lines.join(', ')}`);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
