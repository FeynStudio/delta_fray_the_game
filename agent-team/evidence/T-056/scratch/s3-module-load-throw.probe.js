import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../../../../scripts/serve.mjs';

throw new Error('probe: the test file failed while it was loading');

test('a: never registered', async () => {
  const outcome = await startServer('missing-root-for-probe', 0).then((server) => server.close().then(() => 'listened'), () => 'rejected');
  assert.equal(outcome, 'rejected');
});
