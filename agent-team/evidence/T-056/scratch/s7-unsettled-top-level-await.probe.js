import { test } from 'node:test';
import assert from 'node:assert/strict';

await new Promise(() => {});

test('a: never registered', () => {
  assert.equal(1, 1);
});
