import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const R = 'agent-team/evidence/T-105-scratch';

test('bytes2 run log', () => {
  const c = process.cwd();
  const f = c.split('\\').join('/');
  const m = '/' + f[0].toLowerCase() + f.slice(2);
  const log = readFileSync(join(R, 'bytes2', 'bytes2-config.log'));
  const expected = readFileSync(join(R, 'expect-run2.bin'));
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
  assert.equal(log.indexOf(Buffer.from('file:///' + f + '/')), -1);
});
