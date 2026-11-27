import { test } from 'node:test';
import assert from 'node:assert/strict';

test('a: passes first', () => {
  assert.equal(1, 1);
});

test('b: the process is killed after one timer turn', async () => {
  await new Promise((ok) => setTimeout(ok, 20));
  process.kill(process.pid, 'SIGKILL');
});
