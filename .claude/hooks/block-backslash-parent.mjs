import { readFileSync } from 'node:fs';
const input = JSON.parse(readFileSync(0, 'utf8'));
const command = input.tool_input?.command ?? '';
if (/git\s+-C\b.*\.\.\\/s.test(command)) {
  process.stderr.write('Blocked: git -C with a ..\\ path. Use the full path.\n');
  process.exit(2);
}