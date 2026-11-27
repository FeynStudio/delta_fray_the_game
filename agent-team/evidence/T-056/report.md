# T-056 findings: the one-off file-level tests/serve.test.js failure

Owner: the T-056 owner. BASE 79c4c2b (master HEAD when task/T-056-serve-test-flake was cut, 2026-11-27 UTC). Windows 11, Node v24.15.0 (printed by the runtime in probe s3's output, runs.txt). Every run below was made on BASE files; the branch adds only files under agent-team/evidence/T-056/.

## BASE and the before run (Done-when 1)

`git diff --stat 11218fd 79c4c2b -- tests/serve.test.js scripts/serve.mjs` printed nothing (empty). `git log --oneline 11218fd..79c4c2b -- tests/serve.test.js scripts/serve.mjs` also printed nothing. Neither file changed between the commit of the first failure and BASE.

Before run: `./scripts/verify.sh T-056 --feature config --label before` on 79c4c2b (before/before-config.log).
- Header: `commit: 79c4c2b  branch: task/T-056-serve-test-flake  2026-11-27T04:59:25Z`, then `dirty: no`.
- Result: `RESULT: PASS`.
- Unit tests: tests 438, pass 437, fail 0, skipped 1 (duration_ms 13285.398).
- The one skipped test is the handoff-check real-repo test (`# handoff not filled in`), not a serve test.

## First failure (Done-when 2)

From agent-team/evidence/T-052/before-first-run.txt (read in full):
- Run: the first `./scripts/verify.sh T-052 --feature config --label before`, commit 11218fd, 2026-11-25T15:50:14Z, dirty: no. Step lines: PASS guards, PASS lint, FAIL unit tests, PASS for the three config checks, RESULT: FAIL.
- The three failure lines: `✖ tests\serve.test.js (964.2479ms)`, then under "failing tests" `test at tests\serve.test.js:1:1` and `'test failed'` (the ✖ line is repeated above `'test failed'`).
- Counts: tests 402, suites 1, pass 400, fail 1, cancelled 0, skipped 1, todo 0, duration_ms 13296.4534.
- The rerun 30 s later on the same commit passed: tests 413, pass 412, fail 0, skipped 1 (agent-team/evidence/T-052/before/before-config.log, 2026-11-25T15:50:44Z).

Arithmetic:
- serve.test.js has 12 tests (12 `test(` calls in tests/serve.test.js lines 139-220; every group 1 run in runs.txt reports `tests 12`).
- 413 − 12 + 1 = 402 and 412 − 12 = 400, and 400 pass + 1 fail + 1 skipped = 402.
- So the failing run counted the other 401 tests exactly as the rerun did. It counted the serve file as one failed item and reported none of the 12 serve subtests, passed or failed.

The full log of that run is lost:
- verify.sh writes `<label>/<label>-<feature>.log` (scripts/verify.sh lines 17-18). The rerun used the same label, so it overwrote the log.
- The T-052 handoff says its owner copied that log to the OS temp dir and later removed the copy, so no copy is left.
- It is not known whether the lost log held stderr lines from the serve child process (a stack trace or a warning). before-first-run.txt left out the passing lines and shows no such line.

## Repeated full runs (Done-when 3)

20 runs of `./scripts/verify.sh T-056 --feature config --label rep-NN` on 79c4c2b. Each log is in agent-team/evidence/T-056/rep-NN/rep-NN-config.log, and every one has the header `dirty: no`.

| label | RESULT | tests | pass | fail | skipped | serve.test.js failure lines |
|---|---|---|---|---|---|---|
| rep-01 | PASS | 438 | 437 | 0 | 1 | none |
| rep-02 | PASS | 438 | 437 | 0 | 1 | none |
| rep-03 | PASS | 438 | 437 | 0 | 1 | none |
| rep-04 | PASS | 438 | 437 | 0 | 1 | none |
| rep-05 | PASS | 438 | 437 | 0 | 1 | none |
| rep-06 | PASS | 438 | 437 | 0 | 1 | none |
| rep-07 | PASS | 438 | 437 | 0 | 1 | none |
| rep-08 | PASS | 438 | 437 | 0 | 1 | none |
| rep-09 | PASS | 438 | 437 | 0 | 1 | none |
| rep-10 | PASS | 438 | 437 | 0 | 1 | none |
| rep-11 | PASS | 438 | 437 | 0 | 1 | none |
| rep-12 | PASS | 438 | 437 | 0 | 1 | none |
| rep-13 | PASS | 438 | 437 | 0 | 1 | none |
| rep-14 | PASS | 438 | 437 | 0 | 1 | none |
| rep-15 | PASS | 438 | 437 | 0 | 1 | none |
| rep-16 | PASS | 438 | 437 | 0 | 1 | none |
| rep-17 | PASS | 438 | 437 | 0 | 1 | none |
| rep-18 | PASS | 438 | 437 | 0 | 1 | none |
| rep-19 | PASS | 438 | 437 | 0 | 1 | none |
| rep-20 | PASS | 438 | 437 | 0 | 1 | none |

No run failed, so there is no failure to compare with the signature: 0 of 20 signature failures and 0 of 20 other failures. The counts were read from the logs with the Grep tool, pattern `^ℹ (tests|pass|fail|skipped) |^✖|RESULT`; no log has a ✖ line.

Timing, used under H5, H6 and H7:
- In rep-01 the 12 serve subtests took 120.1 + 88.8 + 47.6 + 34.4 + 58.1 + 105.4 + 64.0 + 107.7 + 47.0 + 41.4 + 39.9 + 1.8 ≈ 756 ms.
- In the T-052 rerun (before/before-config.log lines 385-398) they took ≈ 988 ms.
- Run alone (group 1), the whole file takes ≈ 316-333 ms.

## Isolation runs (Done-when 4)

The summary lines of every run are in runs.txt.
- Group 1, `node --test tests/serve.test.js`, 20 runs: 0 failures (each tests 12, pass 12, fail 0, skipped 0; duration_ms 316.4 to 333.3).
- Group 2, `node --test tests/*.test.js`, 10 runs: 0 failures (each tests 438, pass 437, fail 0, skipped 1; duration_ms 13320.8 to 14116.5).
- Group 3, `node --test --test-concurrency=1 tests/*.test.js`, 10 runs: 0 failures (each tests 438, pass 437, fail 0, skipped 1; duration_ms 15305.9 to 16336.7).

Total for Done-when 3 and 4: 60 runs (20 + 20 + 10 + 10), with 0 signature failures and 0 failures of any kind (61 runs with the before run).

## Probes (Done-when 6)

Each probe is in agent-team/evidence/T-056/scratch/. Its fault is a hunk in scratch-changes.txt; its command and full output are in runs.txt. "Signature" means: a file-level `✖ <file>` line, `test at <file>:1:1`, `'test failed'`, and none of the file's subtests reported.

| probe | fault | output | matches the signature? |
|---|---|---|---|
| s1-exit-after-pass | test a passes, test b calls process.exit(1) | tests 1, pass 0, fail 1; `test at ...:1:1`, `'test failed'`; test a and its diagnostic line not reported | yes |
| s2-exit-in-first-test | test a calls process.exit(1) | same shape as s1 | yes |
| s3-module-load-throw | throw at module top level after the imports | stack trace and `Node.js v24.15.0` on stderr, then the same shape as s1 | yes in the counted lines; it adds stderr lines before the ✖ line |
| s4-handler-throw-during-test | async request handler reads server.address().port after closeAllConnections() and close(), while the test runs | `✖ a: ...` named, with `TypeError: Cannot read properties of null (reading 'port')`; test b passes; tests 2 | no (a named subtest fails) |
| s5-handler-throw-after-test | the same throw after its test returned | a and b reported as passed, an `ℹ Error: Test "a: ..." ... generated asynchronous activity after the test ended ...` line, then a file-level ✖ with `test at ...:1:1` and `'test failed'`; tests 3 | no (subtests are reported, the count is 2 + 1, and an ℹ Error line names the test) |
| s6-junction-exists | the same junction made twice | `✖ a: ...` named, EEXIST with the absolute temp path (placeholder in runs.txt); tests 2 | no (a named subtest fails) |
| s7-unsettled-top-level-await | top-level await that never settles | `Warning: Detected unsettled top-level await at ...` on stderr, then the s1 shape | yes in the counted lines; it adds a warning before the ✖ line |
| s8-exit-hook-diagnostic | s1's fault plus the proposed exit hook | `serve.test.js: test process exit code 1 after 28 ms` on stderr, then the s1 shape | yes, and the hook line names the exit code |
| s9-killed-from-outside | s8's hook, and test b ends its own process with process.kill(process.pid, 'SIGKILL') | the s1 shape and no hook line | yes, with no stderr line at all |
| s10-exit-after-a-timer | test a passes, test b awaits a 20 ms timer, then calls process.exit(1) | `✔ a: passes first`, then a file-level ✖ with `test at ...:1:1` and `'test failed'`; tests 2, pass 1, fail 1 | no (test a is reported) |
| s11-killed-after-a-timer | as s10, but test b ends its own process with process.kill(process.pid, 'SIGKILL') after the timer | `✔ a: passes first`, then the file-level ✖; tests 2, pass 1, fail 1 | no (test a is reported) |

s1 and s9 end the process in the same event-loop turn in which test a's result is produced, so that result never reaches the parent. s10 and s11 end it after one timer turn, and the passed test a is then reported. So a passed subtest is dropped only when the child ends before its result has been sent; once it has been sent, it is counted. The review of round 1 reported the same with its own probes r1, r2 and r4 (delays 0, 20 and 100 ms); those probes are not in this branch.

The first versions of s4 and s5 used plain server.close() without closeAllConnections, and they never ended: the client socket stayed open with no time limit. tests/serve.test.js does not have that shape: its close() calls closeAllConnections() first (scripts/serve.mjs line 75), and every request has a 4000 ms limit (tests/serve.test.js lines 27, 103, 117). A hang would also make verify.sh hang rather than print the signature. So this is recorded but is not a candidate.

## Hypotheses (Done-when 5)

Files read for this section:
- The whole of tests/serve.test.js, scripts/serve.mjs and scripts/verify.sh.
- scripts/guards.sh, .claude/settings.json, agent-team/FEATURE_MAP.md section 9, and agent-team/BACKLOG.md entries (42a) to (42l) and (40c).
- From agent-team/evidence/T-052/: before-first-run.txt, before/before-config.log (the serve lines and the summary), run-direct.txt, handoff.md, self-check.txt and scope-check.txt.
- The test files found by the Grep under H4.

**H1: the port read after close** (scripts/serve.mjs line 40, BACKLOG (42c)). Verdict: ruled out.
- In node --test, a throw from the async handler becomes an unhandled rejection. The runner gives it to the running test (s4: one named subtest fails). If that test has already ended, the runner reports it as an `ℹ Error ... generated asynchronous activity after the test ended` line, with every subtest still counted (s5).
- Neither is the signature, in which no serve subtest was counted.
- It is also not reachable in the real file. Line 40 runs before the handler's first await, so it reads the port while the server still listens. close() (line 75) calls closeAllConnections() before server.close(), so no request is handled after close.

**H2: any other throw or rejection** in the request handler (scripts/serve.mjs lines 39-69) or in withServer (tests/serve.test.js lines 64-100) that ends the process. Verdict: ruled out for throws and rejections.
- Under node --test they do not end the test process: they give a named subtest failure or a named ℹ Error line (s4, s5, s6).
- The ways of ending the process that do give the signature are process.exit (s1, s2), a throw while the file loads (s3), and an unsettled top-level await (s7; the (42e) exit-13 case).
- None of these is in either file. The Grep tool finds no `process.exit` in tests/serve.test.js or scripts/serve.mjs.
- The only top-level await (scripts/serve.mjs line 85) sits inside `if (isMain)` (lines 81-87). That is false when the test imports the module, because process.argv[1] is then the test file, not serve.mjs.

**H3: a junction or file-symlink creation or removal failure under parallel load** (tests/serve.test.js lines 81-91 and 96-97, BACKLOG (42f)). Verdict: ruled out.
- A failed creation throws inside the test and fails that named subtest with Node's message, absolute temp path included (s6). This confirms (42f).
- A failed file symlink (lines 86-90) is caught and turns test f into a skip.
- A failed removal in the finally block (lines 95-97) throws inside the same awaited test function, so by the same mechanism it fails a named subtest (not run separately).
- None of these gives the signature.

**H4: contention with other test files that run at the same time.** Verdict: open.
- Found with the Grep tool in tests/:
  - Files using the OS temp dir: conflict-markers.test.js (line 75), count-leftovers.test.js (41), handoff-check.test.js (27, 162, 568), home-paths.test.js (78), no-comments.test.js (83), syntax-check.test.js (42, 59), serve.test.js (65, 212).
  - Files starting child processes: conflict-markers.test.js (189, execFileSync of Node), count-leftovers.test.js (66), handoff-check.test.js (33, execFile of git; many calls, 1 to 4.6 s per test), home-paths.test.js (180), syntax-check.test.js (33).
  - Ports: only serve.test.js, always port 0 (tests/serve.test.js line 92). The OS picks a free port, so there is no fixed-port clash.
- Every temp folder comes from mkdtempSync with its own prefix, so no two files share a path.
- Results: 0 failures in 30 parallel runs (rep-01 to rep-20 and group 2) and 0 in 10 one-at-a-time runs. Contention is not a frequent cause, and reading found no shared resource. But 30 runs cannot rule out a rare effect.
- A thrown error from such contention would fail a named subtest (H2, H3), not give the signature. So contention could only matter through machine load (H6, H7).

**H5: a behaviour of the node --test runner** (Node v24.15.0). Verdict: reproduced, as the mechanism of the signature, not as its trigger.
- When a test file's child process ends without finishing normally (process.exit in s1 and s2; ended from outside in s9), or fails before any test is registered (s3, s7), the runner reports the whole file as one failed test with location 1:1 and the text `'test failed'`.
- Subtest results that already reached the parent are kept: in s10 and s11 the child ends after one timer turn, and the passed test a is reported (tests 2, pass 1). Only a result produced in the same event-loop turn as the end is lost: in s1 and s9 the passed test a is not counted, and in s1 its diagnostic line is not printed either.
- The spec reporter that verify.sh uses prints neither the child's exit code nor its signal.
- A child that ends with a non-zero code through the normal end of the event loop keeps its subtest results (s5).
- So the signature, with none of the 12 serve subtests counted, means the serve child ended before its first subtest result reached the parent: while the file was loading, or during test a (or in the same turn as test a's result). It did not run most of its tests first.
- Timing: the file-level ✖ took 964 ms. Under the parallel run test a takes about 106 to 120 ms (T-052 rerun, rep-01). So the child spent about 850 ms or more before its first serve result could have been sent, against about 50 to 70 ms of start-up and load on an idle machine (s3, s7, s10). Start-up or load was slow, which points to a loaded machine.

**H6 (owner's addition): the file failed to load**, meaning an import of tests/serve.test.js or scripts/serve.mjs failed in the child (for example, a read error on one of the files under load). Verdict: open.
- It gives the counted lines of the signature (s3), plus a stack trace on stderr that would have been in the lost log.
- Timing does not argue against it. On an idle machine a load failure ends within about 70 ms (s3, s7). But by H5 the child ended before its first serve result, after about 850 ms or more, so start-up was slow anyway, and a load that slow under load can also fail late.
- No allowed command can force a read error on a real repo file.

**H7 (owner's addition): the child process was ended from outside or by a native crash** (killed, out of memory, or an access violation in native code). Verdict: open.
- It gives the exact signature with no stderr line at all (s9).
- By H5 the child ended before its first serve result reached the parent, so it was killed or crashed during load or during test a, after about 850 ms or more of slow start-up. That fits a loaded machine but does not favour H7 over H6.
- The machine was loaded at the time: two minutes after the failure, agent-team/evidence/T-052/run-direct.txt counted 94 chrome.exe and 55 msedge.exe processes.
- No allowed command shows memory use, crash records or today's counts (scripts/count-leftovers.mjs is not on this brief's command list), so this was not tested further.

**H8 (owner's addition): the first verify.sh run in a fresh worktree** (files just written, so possibly still being scanned when first opened). Verdict: open.
- This task's before run was also the first run in a fresh worktree, and it passed: one sample.
- Whether the T-052 failing run was the first one in its worktree is not recorded.

## Conclusion (Done-when 7)

(B) Not reproduced.

**Runs:** 60 runs from Done-when 3 and 4 (20 verify.sh, 20 serve.test.js alone, 10 parallel, 10 one at a time), with 0 signature failures and 0 failures of any kind.

**Verdicts:**
- Ruled out: H1 (port read after close), H2 (throws and rejections in the handler or withServer), H3 (junction and symlink creation or removal failures).
- Reproduced as the mechanism: H5. An abrupt end or a load failure of the serve child makes the runner report the file as one `'test failed'` item. None of the 12 subtests is counted only when the child ends before its first subtest result reaches the parent (s1, s2, s3, s7, s9); after one event-loop turn, passed results are kept (s10, s11). So the serve child ended during load or during test a, after about 850 ms or more of slow start-up.
- Still open, equally: H6 (load failure) and H7 (killed or crashed child), both during a slow start under load. Also open: H4 (contention, only through machine load) and H8 (first run in a fresh worktree).

**Smallest diagnostic change that would capture the cause next time:** an exit hook at the top of tests/serve.test.js that writes the child's exit code synchronously to stderr when it is not 0.
- verify.sh already sends stderr into the log (scripts/verify.sh line 27, `>>"$LOG" 2>&1`), so the line lands in the log.
- The next time the signature appears, the log tells the cases apart:
  - A hook line with a code means a JavaScript-level exit (s8).
  - No hook line and no stack trace means the process was killed or crashed (s9, H7).
  - A stack trace or warning before the ✖ line means a load failure (s3, s7, H6).
- The hook prints no path.

Hunk against the protected file (text only, route A; s8 runs the same lines):

```diff
--- a/tests/serve.test.js
+++ b/tests/serve.test.js
@@ -1,9 +1,13 @@
 import { test } from 'node:test';
 import assert from 'node:assert/strict';
-import { existsSync, lstatSync, mkdirSync, mkdtempSync, rmdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
+import { existsSync, lstatSync, mkdirSync, mkdtempSync, rmdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync, writeSync } from 'node:fs';
 import { request } from 'node:http';
 import { connect } from 'node:net';
 import { tmpdir } from 'node:os';
 import { dirname, join, resolve } from 'node:path';
 import { startServer } from '../scripts/serve.mjs';
 
+process.on('exit', (code) => {
+  if (code !== 0) writeSync(2, `serve.test.js: test process exit code ${code} after ${Math.round(process.uptime() * 1000)} ms\n`);
+});
+
 const FILES = {
```

Known limit of the hook: it also prints when a serve subtest fails in the normal way (exit code 1). That is harmless, because the named ✖ line is then printed too.

Together with the hook, owners must keep using a new --label for every rerun (as this brief did), so that a failing log is never overwritten again.

**Route A follow-up brief to write:** "Route A: add the exit-code diagnostic hook to tests/serve.test.js (the hunk above, from T-056 report.md Conclusion)". Optional in the same brief: (42c), reading the port once after listen. It is not the cause (H1), but it is in the same pair of protected files.

## Paths (Done-when 8)

The verify.sh logs needed no change: `node scripts/home-paths.mjs` is silent with them in the tree (self-check.txt). I replaced paths only while copying probe output into runs.txt:
- The absolute worktree folder after `file:///`, replaced by `<worktree>`:
  - s3 output: the two lines starting `file:///` and `    at file:///`.
  - s4 output: the `at Server.<anonymous>` line.
  - s6 output: the `at TestContext.<anonymous>` line.
  - s7 output: the `Warning: Detected unsettled top-level await at` line.
- The absolute OS temp dir, which lies under the account's home folder, replaced by `<OS temp dir>`: in the s6 output, the `Error: EEXIST` line and the `path:` and `dest:` lines.

No other file had a path replaced.
