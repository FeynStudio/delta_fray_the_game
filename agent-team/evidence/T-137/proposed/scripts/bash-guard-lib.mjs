import { lstatSync, readFileSync } from 'node:fs';
import path from 'node:path';

const WORKTREES = 'c:\\projects\\my_ai_agent_company\\.worktrees\\product-a\\';
const MAIN = 'c:\\projects\\my_ai_agent_company\\product-a';
const BRANCH = /^(task|bookkeeping)\/[A-Za-z0-9][A-Za-z0-9._-]*$/;
const SECRET = /(^|[\/\\:=])(\.env|env~[0-9]|secrets|secret~[0-9])/;
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/;
const DRIVE = /^[A-Za-z]:\//;
const ABSOLUTE = /^([\/\\]|[A-Za-z]:)/;
const EXTENSION = /\.(exe|cmd|bat|com)$/;
const VARIABLE = /^[A-Za-z_0-9{@*#?$!-]$/;
const GLOB = new Set(['*', '?', '[', ']', '{', '}']);
const SEPARATORS = new Set(['/', '\\', ';', '&', '|', '(', ')', '`', '$', "'", '"', '=', ',', '[', ']', '{', '}', ':']);
const OPERATORS = ['&&', '||', '|&', '|', ';', '&', '\n', '(', ')'];
const KEYWORDS = new Set(['if', 'then', 'else', 'elif', 'fi', 'for', 'while', 'until', 'do', 'done', 'case', 'esac', 'select', 'function', 'coproc', '{', '}', '!', '[[', ']]']);
const BLOCKED = new Set(['eval', 'source', '.', 'alias', 'unalias', 'export', 'declare', 'typeset', 'local', 'readonly', 'set', 'unset', 'shopt', 'enable', 'hash', 'trap', 'sh', 'bash', 'zsh', 'dash', 'ksh', 'cmd', 'powershell', 'pwsh', 'wsl']);
const ALWAYS_BLOCKED = new Set(['pull', 'rebase', 'merge', 'config']);
const WITH_C = new Set(['status', 'diff', 'log', 'show', 'rev-parse', 'merge-base', 'ls-files', 'check-attr', 'hash-object', 'branch', 'worktree', 'add', 'commit', 'checkout', 'fetch', 'push']);
const GIT_OPTIONS = ['--output', '--upload-pack', '--receive-pack', '--exec'];
const GH_BLOCKED = new Set(['api', 'auth', 'gist', 'release', 'extension', 'ext', 'alias', 'repo', 'secret', 'workflow', 'label']);
const GH_OPTIONS = ['--body-file', '--repo', '--label', '--web', '--admin', '--recover'];
const GH_SHORT = new Set(['-F', '-R', '-l', '-w']);
const G12 = /^git -C C:\/Projects\/my_ai_agent_company\/\.worktrees\/product-a\/([A-Za-z0-9][A-Za-z0-9_-]*) apply agent-team\/evidence\/(?:[A-Za-z0-9][A-Za-z0-9._-]*\/)*[A-Za-z0-9][A-Za-z0-9._-]*\.diff$/;
const G13 = /^git -C C:\/Projects\/my_ai_agent_company\/\.worktrees\/product-a\/(T-[0-9]+) merge refs\/remotes\/origin\/master$/;
const G14 = /^git -C C:\/Projects\/my_ai_agent_company\/\.worktrees\/product-a\/(T-([0-9]+)) checkout-index --force --prefix=agent-team\/evidence\/T-\2\/proposed\/ ((?:[A-Za-z0-9][A-Za-z0-9._-]*\/)*[A-Za-z0-9][A-Za-z0-9._-]*)$/;
const WORKTREE_ROOT = 'C:/Projects/my_ai_agent_company/.worktrees/product-a/';
const GITDIR = 'gitdir: c:/projects/my_ai_agent_company/product-a/.git/worktrees/';
const MAX_GIT_FILE = 512;
const realStat = (file) => lstatSync(file, { throwIfNoEntry: false });
const realRead = (file) => readFileSync(file, 'utf8');

class ParseError extends Error {}

function scan(text, start, inSub, out) {
  let i = start;
  let depth = 0;
  let words = [];
  let word = null;
  const open = () => {
    if (word === null) word = { start: i, text: '', dynamic: false, glob: false };
  };
  const endWord = () => {
    if (word !== null) words.push({ text: word.text, raw: text.slice(word.start, i), dynamic: word.dynamic, glob: word.glob });
    word = null;
  };
  const endCommand = () => {
    endWord();
    if (words.length > 0) out.push(words);
    words = [];
  };
  const dollar = () => {
    const next = text[i + 1];
    if (next === '(') {
      if (text[i + 2] === '(') throw new ParseError('arithmetic $((');
      i = scan(text, i + 2, true, out);
      word.dynamic = true;
      return;
    }
    if (next === "'" || next === '"') throw new ParseError('$ before a quote');
    if (next !== undefined && VARIABLE.test(next)) word.dynamic = true;
    word.text += '$';
    i += 1;
  };
  const backtick = () => {
    const close = text.indexOf('`', i + 1);
    if (close === -1) throw new ParseError('unterminated backtick');
    const inner = text.slice(i + 1, close);
    if (inner.includes('\\')) throw new ParseError('backslash inside backticks');
    scan(inner, 0, false, out);
    word.dynamic = true;
    i = close + 1;
  };
  const doubleQuoted = () => {
    i += 1;
    for (;;) {
      if (i >= text.length) throw new ParseError('unterminated double quote');
      const c = text[i];
      const n = text[i + 1];
      if (c === '"') {
        i += 1;
        return;
      }
      if (c === '\\' && n === '\n') i += 2;
      else if (c === '\\' && n !== undefined && '$`"\\'.includes(n)) {
        word.text += n;
        i += 2;
      } else if (c === '$') dollar();
      else if (c === '`') backtick();
      else {
        word.text += c;
        i += 1;
      }
    }
  };
  while (i < text.length) {
    const c = text[i];
    if (c === ' ' || c === '\t') {
      endWord();
      i += 1;
      continue;
    }
    if (c === '#' && word === null) {
      while (i < text.length && text[i] !== '\n') i += 1;
      continue;
    }
    const op = OPERATORS.find((o) => text.startsWith(o, i));
    if (op !== undefined) {
      if (op === ')' && inSub && depth === 0) {
        endCommand();
        return i + 1;
      }
      if (op === ')') depth -= 1;
      if (op === '(') depth += 1;
      if (depth < 0) throw new ParseError('unmatched )');
      endCommand();
      i += op.length;
      continue;
    }
    if (c === '<' || c === '>') throw new ParseError('redirection');
    if (c === '\\' && text[i + 1] === '\n') {
      i += 2;
      continue;
    }
    open();
    if (c === "'") {
      const close = text.indexOf("'", i + 1);
      if (close === -1) throw new ParseError('unterminated single quote');
      word.text += text.slice(i + 1, close);
      i = close + 1;
    } else if (c === '"') doubleQuoted();
    else if (c === '\\') {
      if (i + 1 >= text.length) throw new ParseError('backslash at the end');
      word.text += text[i + 1];
      i += 2;
    } else if (c === '$') dollar();
    else if (c === '`') backtick();
    else {
      if (GLOB.has(c) || (c === '~' && word.start === i)) word.glob = true;
      word.text += c;
      i += 1;
    }
  }
  if (inSub) throw new ParseError('unterminated $(');
  if (depth !== 0) throw new ParseError('unmatched (');
  endCommand();
  return i;
}

export function parseCommand(text) {
  for (const char of text) {
    const code = char.charCodeAt(0);
    if ((code < 32 && char !== '\t' && char !== '\n') || (code >= 127 && code < 160)) return { error: 'cannot parse command: control character (C4)' };
  }
  try {
    const commands = [];
    scan(text, 0, false, commands);
    return { commands };
  } catch (error) {
    if (error instanceof ParseError) return { error: 'cannot parse command: ' + error.message + ' (C4)' };
    throw error;
  }
}

function baseName(text) {
  const parts = text.split(/[\/\\]/);
  return parts[parts.length - 1].toLowerCase().replace(EXTENSION, '');
}

function pieces(text) {
  const out = [];
  let piece = '';
  for (const char of text) {
    if (SEPARATORS.has(char) || /\s/.test(char)) {
      out.push(piece);
      piece = '';
    } else piece += char;
  }
  out.push(piece);
  return out.map((p) => p.toLowerCase().replace(EXTENSION, ''));
}

function normalized(folder) {
  if (typeof folder !== 'string') return null;
  const slashed = folder.replaceAll('\\', '/');
  if (!DRIVE.test(slashed)) return null;
  return path.win32.normalize(slashed).toLowerCase();
}

function inWorktrees(folder) {
  const norm = normalized(folder);
  return norm !== null && norm.startsWith(WORKTREES) && norm.length > WORKTREES.length;
}

function fromProduct(cwd) {
  let norm = normalized(cwd);
  if (norm === null) return false;
  while (norm.length > 3 && norm.endsWith('\\')) norm = norm.slice(0, -1);
  return norm === MAIN || inWorktrees(norm);
}

function withC(sub, args) {
  const ok = WITH_C.has(sub)
    && (sub !== 'branch' || (args.length === 1 && args[0] === '--show-current'))
    && (sub !== 'worktree' || args[0] === 'list')
    && (sub !== 'checkout' || args[0] === '--')
    && (sub !== 'fetch' || (args.length === 1 && args[0] === 'origin'));
  return ok ? null : sub + ' is not allowed with -C (G5)';
}

function push(args, dir, state) {
  const upstream = args.length === 3 && args[0] === '-u' && args[1] === 'origin' && BRANCH.test(args[2]);
  const plain = dir === null && args.length === 2 && args[0] === 'origin' && BRANCH.test(args[1]) && args[1].startsWith('task/');
  if (!upstream && !plain) return 'push form not allowed (G6)';
  if (dir !== null) return null;
  if (state.moved) return 'push without -C after cd, pushd or popd (G6)';
  return fromProduct(state.cwd) ? null : 'push without -C from a folder outside product-a (G6)';
}

function git(argv, state) {
  let i = 0;
  let dir = null;
  while (i < argv.length && argv[i].startsWith('-')) {
    if (argv[i] !== '-C') return 'option before the subcommand (G1)';
    if (dir !== null) return 'second -C (G1)';
    if (i + 1 >= argv.length) return '-C with no path (G1)';
    dir = argv[i + 1];
    i += 2;
  }
  if (dir !== null && !inWorktrees(dir)) return '-C path is not a worktree under .worktrees/product-a (G2)';
  if (dir !== null && SECRET.test(dir.toLowerCase())) return '.env or secrets/ named (G10)';
  if (i >= argv.length) return null;
  const sub = argv[i];
  const low = sub.toLowerCase();
  const args = argv.slice(i + 1);
  if (ALWAYS_BLOCKED.has(low)) return low + ' is always blocked (G4)';
  const limit = dir === null ? null : withC(sub, args);
  if (limit !== null) return limit;
  if (low !== 'commit' && args.some((a) => GIT_OPTIONS.some((o) => a.startsWith(o)))) return 'output, upload-pack, receive-pack or exec option (G9)';
  if (low !== 'commit' && args.some((a) => !a.startsWith('-') && SECRET.test(a.toLowerCase()))) return '.env or secrets/ named (G10)';
  const outside = (a) => !a.startsWith('-') && (ABSOLUTE.test(a) || a.split(/[\/\\]/).includes('..'));
  if (args.includes('--no-index') && args.some(outside)) return '--no-index with an absolute or .. path (G11)';
  if (low === 'push') return push(args, dir, state);
  if (low === 'commit') {
    const pairs = args.length >= 2 && args.length % 2 === 0 && args.every((a, k) => k % 2 === 1 || a === '-m');
    return pairs ? null : 'commit allows only -m <message> pairs (G7)';
  }
  const end = args.indexOf('--');
  if (low === 'add' && (end === -1 ? args : args.slice(0, end)).some((a) => a.startsWith('-'))) return 'add with an option (G8)';
  return null;
}

function gh(argv) {
  const [a, b] = argv;
  if (GH_BLOCKED.has(a) || (a === 'pr' && (b === 'edit' || b === 'review'))) return 'gh command not allowed (H1)';
  if (a === 'pr' && b === 'create') {
    const ok = argv.length === 10 && argv[2] === '--base' && argv[3] === 'master' && argv[4] === '--head' && BRANCH.test(argv[5])
      && argv[6] === '--title' && argv[8] === '--body';
    return ok ? null : 'gh pr create form not allowed (H2)';
  }
  if (a === 'pr' && b === 'list') {
    const ok = argv.length === 6 && argv[2] === '--head' && BRANCH.test(argv[3]) && argv[4] === '--state' && argv[5] === 'open';
    return ok ? null : 'gh pr list form not allowed (H3)';
  }
  const bad = (x) => GH_OPTIONS.some((o) => x.startsWith(o)) || GH_SHORT.has(x.slice(0, 2));
  return argv.some(bad) ? 'gh option not allowed (H4)' : null;
}

function simple(words, state) {
  let k = 0;
  while (k < words.length && ASSIGNMENT.test(words[k].raw)) k += 1;
  if (k === words.length) return null;
  const head = words[k];
  const rest = words.slice(k + 1);
  if (head.dynamic || head.glob) return 'command name is not a fixed word (P3 c)';
  const name = baseName(head.text);
  if (name === 'git' || name === 'gh') {
    if (k > 0) return 'variable assignment before git or gh (P3 e)';
    if (rest.some((w) => w.dynamic || w.glob)) return 'git or gh argument is not a fixed word (P3 e)';
    const argv = rest.map((w) => w.text);
    return name === 'git' ? git(argv, state) : gh(argv);
  }
  if (name.startsWith('git-')) return 'git- command (P3 f)';
  if (KEYWORDS.has(name)) return 'cannot parse command: shell keyword (P3 g)';
  if (BLOCKED.has(name)) return 'shell, builtin or eval not allowed (P3 h)';
  if (name === 'cd' || name === 'pushd' || name === 'popd') {
    state.moved = true;
    return null;
  }
  const named = rest.some((w) => pieces(w.text).some((p) => p === 'git' || p === 'gh'));
  return named ? 'git or gh run through another program (P3 j)' : null;
}

function exactForm(command, stat, read) {
  if (typeof command !== 'string') return false;
  const copy = G14.exec(command);
  if (copy !== null && SECRET.test(copy[3].toLowerCase())) return false;
  const match = G12.exec(command) ?? G13.exec(command) ?? copy;
  if (match === null) return false;
  const file = WORKTREE_ROOT + match[1] + '/.git';
  try {
    const info = stat(file);
    if (info === undefined || info === null || info.isFile() !== true || !(info.size <= MAX_GIT_FILE)) return false;
    const text = read(file);
    if (typeof text !== 'string' || text.length > MAX_GIT_FILE) return false;
    return text.replace(/\r?\n$/, '').toLowerCase() === GITDIR + match[1].toLowerCase();
  } catch {
    return false;
  }
}

export function decide(command, cwd, stat = realStat, read = realRead) {
  if (exactForm(command, stat, read)) return null;
  const parsed = parseCommand(command);
  if (parsed.error !== undefined) return parsed.error;
  const state = { cwd: typeof cwd === 'string' ? cwd : null, moved: false };
  for (const words of parsed.commands) {
    const reason = simple(words, state);
    if (reason !== null) return reason;
  }
  return null;
}

const NOT_UNDERSTOOD = { code: 2, message: 'bash-guard: hook input not understood' };

export function runHook(text) {
  try {
    let input;
    try {
      input = JSON.parse(text);
    } catch {
      return NOT_UNDERSTOOD;
    }
    if (input === null || typeof input !== 'object' || Array.isArray(input) || input.tool_name !== 'Bash') return NOT_UNDERSTOOD;
    const tool = input.tool_input;
    if (tool === null || typeof tool !== 'object' || typeof tool.command !== 'string') return NOT_UNDERSTOOD;
    const reason = decide(tool.command, typeof input.cwd === 'string' ? input.cwd : null);
    return reason === null ? { code: 0, message: '' } : { code: 2, message: 'bash-guard: ' + reason };
  } catch {
    return { code: 2, message: 'bash-guard: internal error' };
  }
}
