import { test } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { createServer } from 'node:net';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as baseNoassign from './scratch/base-noassign.mjs';
import * as proposedNoassign from './scratch/proposed-noassign.mjs';
import * as proposed from './proposed/scripts/serve.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

const freePort = () => new Promise((ok, fail) => {
  const holder = createServer();
  holder.once('error', fail);
  holder.listen(0, '127.0.0.1', () => {
    const { port } = holder.address();
    holder.close(() => ok(port));
  });
});

const get = (port, host) => new Promise((ok, fail) => {
  const req = request({ host: '127.0.0.1', port, path: '/index.html', headers: { host }, agent: false }, (res) => {
    res.resume();
    res.on('end', () => ok(res.statusCode));
  });
  req.once('error', fail);
  req.end();
});

const hosts = (port) => [
  ['host=127.0.0.1:undefined', '127.0.0.1:undefined'],
  ['host=localhost:undefined', 'localhost:undefined'],
  ['host=127.0.0.1:unset', '127.0.0.1:unset'],
  ['host=127.0.0.1:UNSET', '127.0.0.1:UNSET'],
  ['host=127.0.0.1:<real port>', `127.0.0.1:${port}`],
];

const runs = [
  ['base-noassign', baseNoassign.startServer, true, [200, 200, 421, 421, 421]],
  ['proposed-noassign', proposedNoassign.startServer, true, [421, 421, 421, 421, 421]],
  ['proposed', proposed.startServer, false, [421, 421, 421, 421, 200]],
];

for (const [name, start, noassign, want] of runs) {
  test(name, async (t) => {
    const asked = noassign ? await freePort() : 0;
    const server = await start(root, asked);
    const port = noassign ? asked : Number(new URL(server.url).port);
    try {
      const got = [];
      for (const [id, host] of hosts(port)) {
        const code = await get(port, host);
        t.diagnostic(`${name} ${id} ${code}`);
        got.push(code);
      }
      assert.deepEqual(got, want);
    } finally {
      await server.close();
    }
  });
}
