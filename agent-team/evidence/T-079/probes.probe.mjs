import { test } from 'node:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findComments } from '../../../scripts/no-comments.mjs';
import { checkTree, findHidden } from '../../../scripts/hidden-code.mjs';

const CR = '\r';
const LF = '\n';
const LS = String.fromCharCode(0x2028);
const PS = String.fromCharCode(0x2029);
const OPEN = '<' + '!--';
const LINE = '/' + '/ a';
const HIT = 'a' + CR + 'b' + LF;
const WINDOWS = process.platform === 'win32';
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

const put = (root, files) => {
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), content);
  }
};
const shown = (found) => (found.length === 0 ? 'not reported' : 'reported ' + found.map((f) => f.file + ':' + f.line + ' ' + f.rule).join(', '));
const tryMake = (job) => {
  try {
    job();
    return 'made';
  } catch (error) {
    return 'not made (' + error.code + ')';
  }
};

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

test('N1 to N5 through findHidden', (t) => {
  for (const [name, text] of CASES.slice(0, 5)) {
    const rules = findHidden(text, 'x.mjs').map((hit) => 'line ' + hit.line + ' ' + hit.rule);
    t.diagnostic(name + ': findHidden ' + (rules.length > 0 ? rules.join(', ') : 'none'));
  }
});

test('P1 to P5: rule (9) filter probes through checkTree', async (t) => {
  t.diagnostic('platform: ' + process.platform);
  await withTemp((root) => {
    put(root, { 'p1/tests/a%2Fb.mjs': HIT, 'p1/tests/a%5Cb.mjs': HIT });
    t.diagnostic('P1 encoded separators: ' + shown(checkTree(join(root, 'p1'))));
    put(root, { 'p2/tests/X.MJS': OPEN + LF, 'p2/tests/y.Cjs': OPEN + LF });
    t.diagnostic('P2 file name case: ' + shown(checkTree(join(root, 'p2'))));
    put(root, { 'p2u/TESTS/a.mjs': HIT, 'p2s/Scripts/a.mjs': HIT });
    t.diagnostic('P2 folder TESTS: ' + shown(checkTree(join(root, 'p2u'))));
    t.diagnostic('P2 folder Scripts: ' + shown(checkTree(join(root, 'p2s'))));
    put(root, { 'longrootfolder/tests/longfoldername/longfilename.mjs': HIT });
    t.diagnostic('P3 long names: ' + shown(checkTree(join(root, 'longrootfolder'))));
    if (WINDOWS) {
      const short = join(root, 'LONGRO~1');
      const present = existsSync(short);
      t.diagnostic('P3 8.3 short form of the root: ' + (present ? 'present' : 'absent'));
      t.diagnostic('P3 8.3 short form of tests/longfoldername: ' + (existsSync(join(root, 'longrootfolder', 'tests', 'LONGFO~1')) ? 'present' : 'absent'));
      if (present) t.diagnostic('P3 root given by its short form: ' + shown(checkTree(short)));
      put(root, { 'p4/tests/c.mjs': 'export const c = 1;' + LF });
      const made = tryMake(() => writeFileSync(join(root, 'p4', 'tests', 'c.mjs:s.mjs'), HIT));
      t.diagnostic('P4 NTFS stream tests/c.mjs:s.mjs ' + made + ': ' + shown(checkTree(join(root, 'p4'))));
    } else {
      t.diagnostic('P3 and P4: not run, not Windows');
    }
    put(root, { 'outside/hit.mjs': HIT, 'outside/dir/hit.mjs': HIT, 'p5/tests/clean.mjs': 'export const a = 1;' + LF });
    const junction = tryMake(() => symlinkSync(join(root, 'outside', 'dir'), join(root, 'p5', 'tests', 'j'), 'junction'));
    const fileLink = tryMake(() => symlinkSync(join(root, 'outside', 'hit.mjs'), join(root, 'p5', 'tests', 'l.mjs'), 'file'));
    t.diagnostic('P5 junction ' + junction + ', file symlink ' + fileLink + ': ' + shown(checkTree(join(root, 'p5'))));
  });
});
