import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appendFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const R = 'agent-team/evidence/T-105-scratch';

test('bytes probe', () => {
  const c = process.cwd();
  const f = c.split('\\').join('/');
  const m = '/' + f[0].toLowerCase() + f.slice(2);
  const z = String.fromCharCode(0);
  const parts = [
    ['', 'T105-BYTES-BEGIN\n'],
    ['', 'a\r\n'],
    ['', z + z],
    [f + '/', 'tests/x.js\r\n'],
    [c + '\\', 'tests\\x.js' + z],
    ['file:///' + f + '/', 't.js\r\r\n'],
    [m + '/', 'tests/y.js' + z + '\n'],
    ['', f + '-other/x\r\n'],
    ['', 'T105-BYTES-END\n']
  ];
  const run = Buffer.from(parts.map((p) => p[0] + p[1]).join(''));
  const expected = Buffer.from(parts.map((p) => p[1]).join(''));
  appendFileSync(join(R, 'bytes', 'bytes-test-named-bytes.log'), run);
  writeFileSync(join(R, 'expect-named.bin'), expected);
  assert.ok(run.length > expected.length);
});
