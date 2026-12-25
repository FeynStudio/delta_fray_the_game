import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const R = 'agent-team/evidence/T-105-scratch';

test('tmp probe', () => {
  mkdirSync(join(R, 'tmpfail', 'tmpfail-config.log.tmp'), { recursive: true });
  assert.ok(true);
});
