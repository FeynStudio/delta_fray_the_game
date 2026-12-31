import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('npm test runs only tests/*.test.js', () => {
  const { scripts } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(scripts.test, 'node --test tests/*.test.js');
});

test('every unit test file is directly in tests/', () => {
  const files = readdirSync(join(ROOT, 'tests'), { recursive: true }).filter((name) => name.endsWith('.test.js'));
  assert.ok(files.length > 0, 'no *.test.js found in tests/');
  assert.deepEqual(files.filter((name) => /[\\/]/.test(name)), []);
});
