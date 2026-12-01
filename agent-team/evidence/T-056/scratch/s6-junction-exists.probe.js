import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

test('a: a junction whose path already exists makes symlinkSync throw inside the test', () => {
  const parent = mkdtempSync(join(resolve(tmpdir()), 'serve-test-'));
  try {
    mkdirSync(join(parent, 'outside'));
    mkdirSync(join(parent, 'root'));
    symlinkSync(join(parent, 'outside'), join(parent, 'root', 'link-out'), 'junction');
    symlinkSync(join(parent, 'outside'), join(parent, 'root', 'link-out'), 'junction');
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
});

test('b: a later test that passes', () => {
  assert.equal(1, 1);
});
