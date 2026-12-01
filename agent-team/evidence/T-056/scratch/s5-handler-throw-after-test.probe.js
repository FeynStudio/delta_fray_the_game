import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';

test('a: a request handler reads server.address().port after close, after the test has ended', async () => {
  const seen = [];
  const server = createServer({ requireHostHeader: false }, async (req, res) => {
    await new Promise((ok) => setTimeout(ok, 200));
    const own = server.address().port;
    res.end(String(own));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const { port } = server.address();
  const req = request({ host: '127.0.0.1', port, path: '/', agent: false });
  req.on('error', (error) => seen.push(error.code));
  req.end();
  await new Promise((ok) => setTimeout(ok, 30));
  server.closeAllConnections();
  server.close();
  assert.ok(seen.length >= 0);
});

test('b: a later test that waits past the rejection', async () => {
  await new Promise((ok) => setTimeout(ok, 400));
  assert.equal(1, 1);
});
