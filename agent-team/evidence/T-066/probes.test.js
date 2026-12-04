import { test } from 'node:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { checkTree } from '../../../scripts/child-process.mjs';

const CP = 'child' + '_process';
const SH = 'sh' + 'ell';
const BT = '`';
const EX = 'ex' + 'ec';
const SL = '/';
const BS = '\\';
const IMP = 'import { execFile } from ' + "'node:" + CP + "';\n";
const CALL = "execFile('git', [], { " + SH + ': true });\n';
const REQ = 'const { ' + EX + " } = require('node:" + CP + "');\n" + EX + "('ls');\n";

function withTree(files, run) {
  const root = mkdtempSync(join(resolve(tmpdir()), 'cp-probe-'));
  try {
    for (const [file, content] of Object.entries(files)) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), content);
    }
    return run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const listed = (root) => checkTree(root).findings.map((f) => `${f.file}:${f.line}: ${f.rule}`);

function probe(t, name, file, content) {
  withTree({ [file]: content }, (root) => {
    const found = listed(root);
    t.diagnostic(`${name}: findings ${JSON.stringify(found)}; bad call gets through: ${found.length === 0 ? 'YES' : 'no'}`);
  });
}

test('P1 getter with a computed key', (t) => {
  const head = IMP + "const K = 's' + 'hell';\n";
  probe(t, 'P1 getter', 'tests/p1.mjs', head + "execFile('git', [], { get [K]() { return true; } });\n");
  probe(t, 'P1 control', 'tests/p1.mjs', head + "execFile('git', [], { [K]: true });\n");
});

test('P2 regex read as division holding )', (t) => {
  const make = (cond) => IMP.replace('execFile', 'spawn') + 'const a = 1, b = 2;\n' + "spawn('git', [(() => { " + cond + " return 'x'; })()],\n{ " + SH + ': true });\n';
  probe(t, 'P2 regex holding )', 'tests/p2.mjs', make('if (a) ' + SL + BS + ')' + SL + '.test(b);'));
  probe(t, 'P2 control', 'tests/p2.mjs', make('if (a) b.toString();'));
});

test('P3 regex read as division holding { inside a template body', (t) => {
  const make = (cond) => IMP + 'const a = 1, b = 2;\nconst s = ' + BT + '${(() => { ' + cond + ' return 1; })()}' + BT + ';\n' + CALL + 'const u = ' + BT + 'y' + BT + ';\n';
  probe(t, 'P3 regex holding {', 'tests/p3.mjs', make('if (a) ' + SL + BS + '{x' + SL + '.test(b);'));
  probe(t, 'P3 control', 'tests/p3.mjs', make('if (a) b.toString();'));
  probe(t, 'P3 variant with nothing after the brace, not a probe line', 'tests/p3.mjs', make('if (a) ' + SL + BS + '{' + SL + '.test(b);'));
});

test('P4 regex read as division holding //', (t) => {
  probe(t, 'P4 regex holding //', 'tests/p4.mjs', 'const x = 1, y = 2;\nif (x) ' + SL + 'a' + BS + SL + SL + '.test(y); ' + EX + "('ls');\n");
  probe(t, 'P4 control', 'tests/p4.mjs', 'const x = 1, y = 2;\nif (x) ' + SL + 'a' + SL + '.test(y); ' + EX + "('ls');\n");
});

function divisionProbe(t, label, file, name, left, head, hidden) {
  const make = (lhs) => head + 'const ' + name + ' = 4, k = 4, g = 2;\nconst r = ' + lhs + ' ' + SL + ' g + ' + BT + SL + ' x' + BT + ';\n' + hidden + 'const s = ' + BT + 'y' + BT + ';\n';
  probe(t, label, file, make(left));
  probe(t, label.split(' ')[0] + ' control', file, make('k'));
}

test('P5 division read as a regex after of (.mjs)', (t) => {
  divisionProbe(t, 'P5 after of', 'tests/p5.mjs', 'of', 'of', IMP, CALL);
});

test('P6 division read as a regex after await (.cjs)', (t) => {
  divisionProbe(t, 'P6 after await', 'tests/p6.cjs', 'aw' + 'ait', 'aw' + 'ait', '', REQ);
});

test('P7 division read as a regex after yield (.cjs)', (t) => {
  divisionProbe(t, 'P7 after yield', 'tests/p7.cjs', 'yi' + 'eld', 'yi' + 'eld', '', REQ);
});

test('P8 division read as a regex after a number ending in a dot', (t) => {
  divisionProbe(t, 'P8 after 0.', 'tests/p8.mjs', 'h', '0.', IMP, CALL);
});

test('P9 HTML comment at a line start in .cjs', (t) => {
  probe(t, 'P9 html comment', 'tests/p9.cjs', 'const a = 1;\n' + '<' + '!-- ' + BT + '\n' + REQ + 'const b = 2;\n');
  probe(t, 'P9 control', 'tests/p9.cjs', 'const a = 1;\n' + REQ + 'const b = 2;\n');
});

test('P10 non-array second argument', (t) => {
  const cases = [
    ['call', 'const makeOpts = () => ({ ' + SH + ': true });\n', 'makeOpts()'],
    ['conditional', 'const c = true, a = { ' + SH + ': true }, b = {};\n', 'c ? a : b'],
    ['Object.assign', 'const o = { ' + SH + ': true };\n', 'Object.assign({}, o)'],
  ];
  for (const [label, decl, arg] of cases) {
    probe(t, 'P10 ' + label, 'tests/p10.mjs', IMP + decl + "execFile('git', " + arg + ');\n');
    probe(t, 'P10 ' + label + ' control', 'tests/p10.mjs', IMP + decl + "execFile('git', [], " + arg + ');\n');
  }
});
