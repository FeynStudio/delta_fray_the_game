import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../../../scripts/serve.mjs';

test('a: the process ends with exit code 1 during the first test', () => {
  process.exit(1);
});

test('b: never runs', async () => {
  const outcome = await startServer('missing-root-for-probe', 0).then((server) => server.close().then(() => 'listened'), () => 'rejected');
  assert.equal(outcome, 'rejected');
});
