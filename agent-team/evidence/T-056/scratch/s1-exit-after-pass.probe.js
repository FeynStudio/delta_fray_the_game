import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../../../scripts/serve.mjs';

test('a: passes first and names the Node version', async (t) => {
  t.diagnostic(`node ${process.version} on ${process.platform}`);
  const outcome = await startServer('missing-root-for-probe', 0).then((server) => server.close().then(() => 'listened'), () => 'rejected');
  assert.equal(outcome, 'rejected');
});

test('b: the process ends with exit code 1 during the second test', () => {
  process.exit(1);
});

test('c: never runs', () => {
  assert.equal(1, 1);
});
