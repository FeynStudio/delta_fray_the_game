import { test } from 'node:test';
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { checkTree, KNOWN_WORKSPACE_FILES } from '../../../scripts/home-paths.mjs';

const COLON = ':';
const HIT = 'file' + COLON + '///C' + COLON + '/x/y.js' + COLON + '1\n';
const CLEAN = 'clean\n';
const EV = 'agent-team/evidence/T-999/';
const WINDOWS = process.platform === 'win32';

function withRoot(run) {
  const root = mkdtempSync(join(resolve(tmpdir()), 't091-probe-'));
  try {
    return run(root);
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
const attempt = (job, done) => {
  try {
    job();
    return done;
  } catch (error) {
    return 'refused (' + error.code + ')';
  }
};
const shown = (found) => (found.length === 0 ? 'not reported' : 'reported ' + found.map((f) => f.kind + ' in ' + f.file + ':' + f.line).join(', '));
const probe = (t, label, files) => withRoot((root) => {
  put(root, files);
  t.diagnostic(label + ': ' + shown(checkTree(root)));
});

test('P1 encoded separators', (t) => {
  probe(t, 'P1 root file named with %2F for each slash', { ['agent-team%2Fevidence%2FT-999%2Fa.txt']: HIT });
  probe(t, 'P1 folder evidence%5CT-999 holding a.txt', { ['agent-team/evidence%5CT-999/a.txt']: HIT });
  probe(t, 'P1 file address with %3A for the colon, in an in-scope file', { [EV + 'a.txt']: 'file' + COLON + '///C%3A/x\n' });
  probe(t, 'P1 drive path written C%3A%5Cx, in an in-scope file', { [EV + 'a.txt']: 'C%3A%5Cx\n' });
});

test('P2 case variants', (t) => {
  t.diagnostic('platform: ' + process.platform + (WINDOWS ? ' (case-insensitive folders, so each variant is probed alone)' : ''));
  probe(t, 'P2 AGENT-TEAM/EVIDENCE/T-999/A.TXT', { 'AGENT-TEAM/EVIDENCE/T-999/A.TXT': HIT });
  const listed = KNOWN_WORKSPACE_FILES[0];
  probe(t, 'P2 first listed path with its file name upper-cased', { [dirname(listed) + '/' + basename(listed).toUpperCase()]: HIT });
  probe(t, 'P2 extension .TXT', { [EV + 'a.TXT']: HIT });
  for (const [label, name] of [['P2 trailing dot .txt.', 'a.txt.'], ['P2 trailing space .txt ', 'a.txt ']]) {
    withRoot((root) => {
      mkdirSync(join(root, EV), { recursive: true });
      const made = attempt(() => writeFileSync(join(root, EV, name), HIT), 'written');
      t.diagnostic(label + ' ' + made + ': ' + shown(checkTree(root)));
    });
  }
});

test('P3 long names and 8.3 short names', (t) => {
  withRoot((root) => {
    put(root, { ['longrootfoldername/' + EV + 'longfilenameforprobe.txt']: HIT });
    t.diagnostic('P3 long-named root folder and file: ' + shown(checkTree(join(root, 'longrootfoldername'))));
    if (!WINDOWS) return t.diagnostic('P3 8.3 short names: not run, not Windows');
    const short = join(root, 'LONGRO~1');
    const present = existsSync(short);
    t.diagnostic('P3 8.3 short form of the fixture root: ' + (present ? 'present' : 'absent'));
    if (present) t.diagnostic('P3 fixture root given by its 8.3 short form: ' + shown(checkTree(short)));
  });
});

test('P4 NTFS stream names', (t) => {
  if (!WINDOWS) return t.diagnostic('P4: not run, not Windows');
  withRoot((root) => {
    put(root, { [EV + 'a.txt']: CLEAN, [EV + 'b.md']: CLEAN });
    const a = attempt(() => writeFileSync(join(root, EV, 'a.txt:s.txt'), HIT), 'written');
    const b = attempt(() => writeFileSync(join(root, EV, 'b.md:s.txt'), HIT), 'written');
    t.diagnostic('P4 stream a.txt:s.txt ' + a + ' and stream b.md:s.txt ' + b + ', main streams clean: ' + shown(checkTree(root)));
  });
  withRoot((root) => {
    put(root, { [EV + 'c.txt']: CLEAN });
    const c = attempt(() => writeFileSync(join(root, EV, 'c.txt::$DATA'), HIT), 'written');
    t.diagnostic('P4 path c.txt::$DATA ' + c + ': ' + shown(checkTree(root)));
  });
});

test('P5 links', (t) => {
  withRoot((root) => {
    put(root, { 'outside/hit.txt': HIT, 'outside/dir/hit.txt': HIT, ['tree/' + EV + 'clean.txt']: CLEAN });
    const junction = attempt(() => symlinkSync(join(root, 'outside', 'dir'), join(root, 'tree', EV, 'j'), 'junction'), 'made');
    const fileLink = attempt(() => symlinkSync(join(root, 'outside', 'hit.txt'), join(root, 'tree', EV, 'l.txt'), 'file'), 'made');
    t.diagnostic('P5 folder junction ' + junction + ', file symlink ' + fileLink + ': ' + shown(checkTree(join(root, 'tree'))));
  });
});
