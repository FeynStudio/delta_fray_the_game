import { test } from 'node:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findComments } from '../../../scripts/no-comments.mjs';

const CR = '\r';
const LF = '\n';
const LS = ' ';
const PS = ' ';
const LINE = '/' + '/ a';
const hidden = (n) => '/' + '* hidden *' + '/ globalThis.t079 = ' + n + ';';
const division = (word, n) => ['const ' + word + ' = 4, g = 2;', 'const a = ' + word + ' / g + `/ x`;', hidden(n), 'const b = ``;', ''].join(LF);
const CASES = [
  ['N1', '#!/usr/bin/env node' + CR + hidden(1) + LF],
  ['N2', LINE + LS + hidden(2)],
  ['N3', LINE + PS + hidden(3)],
  ['N4', LINE + CR + hidden(4)],
  ['N5', division('of', 5)],
  ['N6', division('ofs', 6)],
  ['N7', division('await', 7)],
  ['N8', division('yield', 8)],
];

async function withTemp(run) {
  const root = mkdtempSync(join(resolve(tmpdir()), 't079-probe-'));
  try {
    return await run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('N1 to N8: no-comments.mjs and Node on the same text', async (t) => {
  await withTemp(async (root) => {
    for (const [name, text] of CASES) {
      const found = findComments(text, 'js').map((hit) => 'line ' + hit.line + ' ' + JSON.stringify(hit.text));
      const file = join(root, name + '.mjs');
      writeFileSync(file, text);
      globalThis.t079 = undefined;
      let loaded;
      try {
        await import(pathToFileURL(file).href);
        loaded = 'import ok, t079 = ' + globalThis.t079;
      } catch (error) {
        loaded = 'import failed ' + error.name;
      }
      t.diagnostic(name + ': findComments ' + (found.length > 0 ? found.join(' | ') : 'none') + '; ' + loaded);
    }
  });
});
