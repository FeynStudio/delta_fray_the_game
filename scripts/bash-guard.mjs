import { readFileSync } from 'node:fs';

try {
  const { runHook } = await import('./bash-guard-lib.mjs');
  const result = runHook(readFileSync(0, 'utf8'));
  if (result.message !== '') process.stderr.write(result.message + '\n');
  process.exitCode = result.code;
} catch {
  process.exitCode = 2;
}
