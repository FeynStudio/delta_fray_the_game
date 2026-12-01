import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeSync } from 'node:fs';

process.on('exit', (code) => {
  if (code !== 0) writeSync(2, `serve.test.js: test process exit code ${code} after ${Math.round(process.uptime() * 1000)} ms\n`);
});

test('a: passes first', () => {
  assert.equal(1, 1);
});

test('b: the process ends with exit code 1 during the second test', () => {
  process.exit(1);
});
