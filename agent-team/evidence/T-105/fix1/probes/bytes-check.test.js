import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const R = 'agent-team/evidence/T-105-scratch';

const check = (name, bin) => {
  const c = process.cwd();
  const f = c.split('\\').join('/');
  const m = '/' + f[0].toLowerCase() + f.slice(2);
  const log = readFileSync(join(R, 'bytes', name));
  const expected = readFileSync(join(R, bin));
  const begin = Buffer.from('T105-BYTES-BEGIN\n');
  const end = Buffer.from('T105-BYTES-END\n');
  const a = log.indexOf(begin);
  assert.ok(a >= 0);
  assert.equal(log.indexOf(begin, a + 1), -1);
  const b = log.indexOf(end, a);
  assert.ok(b >= 0);
  assert.equal(log.indexOf(end, b + 1), -1);
  const span = log.subarray(a, b + end.length);
  assert.ok(span.equals(expected));
  assert.equal(log.indexOf(Buffer.from(f + '/')), -1);
  assert.equal(log.indexOf(Buffer.from(c + '\\')), -1);
  assert.equal(log.indexOf(Buffer.from(m + '/')), -1);
};

test('run log bytes', () => {
  check('bytes-config.log', 'expect-run.bin');
});

test('named log bytes', () => {
  check('bytes-test-named-bytes.log', 'expect-named.bin');
});
