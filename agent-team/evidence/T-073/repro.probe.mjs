import { test } from 'node:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { checkTree } from '../../../scripts/child-process.mjs';

const CP = 'child' + '_process';
const SH = 'sh' + 'ell';
const BAD = 'import { execFile } from ' + "'node:" + CP + "';\n" + "execFile('git', [], { " + SH + ': true });\n';
const NAMES = ['scripts/a.ts', 'scripts/run', 'tests/b.MTS', 'tests/deep/c.Cts', 'tests/.hidden', 'tests/a.js'];

for (const name of NAMES) {
  test(`probe ${name}`, (t) => {
    const root = mkdtempSync(join(resolve(tmpdir()), 'probe-'));
    try {
      mkdirSync(dirname(join(root, name)), { recursive: true });
      writeFileSync(join(root, name), BAD);
      const lines = checkTree(root).findings.map((f) => `${f.file}:${f.line}: ${f.rule}`);
      t.diagnostic(`${name} findings: ${lines.length === 0 ? 'none' : lines.join(', ')}`);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
}
