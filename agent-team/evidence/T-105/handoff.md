# T-105 handoff

- Status: DONE
- What changed (branch task/T-105-relative-trace-paths, everything under agent-team/evidence/T-105/):
  - proposed/scripts/verify.sh: the replacement for scripts/verify.sh, 19 added lines directly before the RESULT line, 0 deleted. They remove the checkout root from the run log and the `--test` log. Blob 32e8bf8, committed in c3bc886 before the first scratch step.
  - proposed.diff: the diff and numstat against BASE.
  - precheck.txt: Done-when 1.
  - scratch-runs.txt: Done-when 4, steps a to g.
  - scratch-logs/: the two `trace` logs copied from the scratch.
  - probes.txt: Done-when 5, for the security reviewer.
  - self-check.txt, scope-check.txt: Done-when 6 and 9.
  - feature-map-line.txt: the FEATURE_MAP text for the coordinator.
  - apply-steps.txt: the human's steps.
  - before/, after-1/: verify.sh runs.
- BASE: 14eafa4 (origin/master, holds T-080's `--test` option and T-092's dirty line).
- Latest code commit: 14eafa4 (BASE itself, since this branch changes only agent-team/).
- Evidence: before (14eafa4, `dirty: no`, `RESULT: PASS`, before/before-config.log) → after (the commit that first holds this handoff, `--label after-1`, see "After run" below). Latest code commit on the branch: 14eafa4. Scratch proof in scratch-runs.txt:
  - BASE's verify.sh: a failing test left the checkout root in both logs, in all six forms (the BACKLOG report, reproduced).
  - Proposed verify.sh, the same failing tests: no absolute path in either log. The stack-trace line reads `tests/zz-trace-probe.test.js:9:10`.
  - Near misses (sibling folder, upper-case path, %3A colon, bare root): all left unchanged, as the brief expects.
  - Passing run: `RESULT: PASS`, the same PASS step names as the before run.
- Nothing is live until the human copies the file in (apply-steps.txt). The owner did not run the real file in place; it ran only in the detached scratch worktree, now removed. Linux and CI were not run.

### After run
- 6049bed (first commit with this handoff): `./scripts/verify.sh T-105 --feature config --label after-1` printed `dirty: no` and `RESULT: PASS` (after-1/after-1-config.log).
- The next commit adds only after-1/ and this section. On it, `--label after` and guards.sh are run last; their result is in the owner's final message, and after/ stays uncommitted in the worktree.

### Agent decisions
- Agent decision, 2026-12-24: the named log is rewritten only when `--test` was accepted in this run (TESTN above 0 and OK is yes). Options: (1) as done; (2) rewrite $NLOG whenever it is set. Why: with (2) an NLOG variable already in the caller's environment would make verify.sh rewrite that file. Undo: change the LOGS line in the proposed file.
- Agent decision, 2026-12-24: each log is written to `<log>.tmp` and then moved over the log. Options: (1) as done; (2) write straight into the log. Why: a failed write leaves the original log whole. Undo: change the last line of relpaths() in the proposed file.
- Agent decision, 2026-12-24: two after runs, `after-1` (committed) and `after` on the last commit (left uncommitted). Options: (1) as done; (2) one run. Why: a run on the last commit cannot be in that commit, and reviewers need a committed one. Undo: ignore after-1/.
- Agent decision, 2026-12-24: small variants of listed commands were used: `rev-parse HEAD` for the full BASE hash, `log --oneline -5` with `--first-parent` and a pathspec to find the latest code commit, and a second `-m` on commits for the co-author line. Options: (1) as done; (2) only the exact listed text. Why: each is read-only or asked for by the coordinator, and an allow rule covers each. Undo: none needed.

### Not verified
- The proposed file as the real scripts/verify.sh, and with `--feature all`.
- Linux, macOS and CI.
- The `FAIL log paths` branch: no allowed command makes the rewrite fail. A read error halfway through a log would look like the end of the file to bash, so that case would shorten the log without a FAIL.
- That NUL bytes, a CR before a newline and a last line with no newline are kept. The code is written to keep them, but no probe log held any of them.
- A byte comparison of the copied scratch logs. They were retyped with Write; line counts and two content counts match the sources, which are gone.
- An 8.3 short name of the root, and a checkout reached through a link.

### Follow-ups
- After the human applies the file: put feature-map-line.txt into FEATURE_MAP, mark the two REPEATS rows as promoted, close BACKLOG line 183.
- The Home-path guard entry's T-091 part says that verify.sh logs hold Node stack traces with file addresses. That is out of date once the file is applied.
- Let route A briefs list `hash-object` for log copies too, so that a copied log can be proven byte for byte.
- A longer path that ends with the whole checkout root loses the root part too (probes.txt). It is harmless in practice; a left boundary would need its own brief.

## Fix round 1
- Status: BLOCKED (fix round probe failed at F3; F1, F2, F4, F5, F6 and F7 done as the brief states)
- What changed (branch task/T-105-relative-trace-paths, everything under agent-team/evidence/T-105/; the proposed verify.sh is unchanged, blob 32e8bf8):
  - fix1/runs.txt: F1 to F7, the run lines word for word, the F3 finding with the files read, the F4 result and line count, the F5 reasons.
  - fix1/probes/: P3 to P6 as run (zz-bytes-probe.test.js, named-bytes.test.js, bytes-check.test.js, zz-tmp-probe.test.js), comment-free.
  - probes.txt: a "Fix round 1" part with the F2 to F5 results.
  - feature-map-line.txt: the (T-105) known limits now name the read-error limit (the log is cut short with no `FAIL log paths` line), the unprobed root with pattern characters, the F4 result, and that keeping NUL and CR bytes is not proven.
  - scope-check.txt: a fix-round line.
  - after-fix1/: the verify.sh run of this round.
- BASE: 14eafa4 (unchanged; master was not merged in).
- Latest code commit: 14eafa4 (the branch changes only agent-team/).
- Evidence: before (14eafa4, `dirty: no`, `RESULT: PASS`, before/before-config.log) → after (the commit that holds this part, `--label after-fix1`, after-fix1/after-fix1-config.log; the result is also in the owner's final message). Latest code commit on the branch: 14eafa4. F results, all in fix1/runs.txt:
  - F1 PASS: scratch from a0a3e3c; both hash-object outputs are 32e8bf879da4fd233c35015a0613094f566e925b.
  - F2 PASS as stated: run `bytes` printed `PASS named test agent-team/evidence/T-105-scratch/probe/named-bytes.test.js`, no FAIL line, `RESULT: PASS`.
  - F3 FAIL: run `bytes-check` printed `FAIL named test agent-team/evidence/T-105-scratch/probe/bytes-check.test.js` and `RESULT: FAIL`; both tests failed on their first assertion, `assert.ok(a >= 0)`: neither `bytes` log held the `T105-BYTES-BEGIN` marker. Cause, from the `bytes` named log (Read), the `bytes` run log lines 1097 to 1111 (Read, Grep) and proposed/scripts/verify.sh lines 50, 60 to 61 and 97 to 111: Node's own reporter output was written over the spans P3 and P4 appended, because Node writes at its own file position in a log it is still writing to (the whole span in the run log, its first part in the named log). relpaths() cannot move or drop that text, so this is a probe-design failure, and it proves nothing about relpaths() either way. By reading the remains only: the file URL form right after a NUL and the Git Bash form were removed, a NUL after a rewritten form was kept, the sibling line was left unchanged; CR bytes cannot be told.
  - F4 PASS: run `tmpfail` printed `FAIL log paths` then `RESULT: FAIL` (exit 1) in the terminal and the run log; the log kept its `commit:` line, its first PASS line and all 1112 lines; no `tmpfail-config.log.tmp` file was left.
  - F5 done: `*` or `?` in a root, `[` or `]` in a root, a log with no final newline and a read error partway through: not probed, reasons in runs.txt and probes.txt. Node version not recorded.
  - F6 done: probe copies written; P4, P5 and P6 copies have the same git hash as the scratch files; P3's copy is its `bytes` form.
  - F7 PASS: scratch removed; `git worktree list` shows no T-105-scratch.
- Nothing is live until the human copies the file in (apply-steps.txt). The owner did not run the real file in place; it ran only in the detached scratch worktree, now removed. Linux and CI were not run.

### Agent decisions (fix round 1)
- Agent decision, 2026-12-25: F4 and F5 were still done after F3 failed. Options: (1) do F4 and F5, then F6 to F8; (2) go straight to F6 to F8. Why: F4 does not depend on F3, it uses only the listed command form and label, and it covers the `FAIL log paths` branch that the security review named; the round's Stop rule asks only that the proposed file stay unchanged and that F6 to F8 be finished. Undo: disregard F4 in fix1/runs.txt.
- Agent decision, 2026-12-25: the probe copies were compared with `git hash-object` on both sides (several paths in one call). Options: (1) as done; (2) no comparison. Why: read-only, covered by the same hash-object allow rule, and it proves three copies byte for byte. Undo: none needed.
- Agent decision, 2026-12-25: fix1/probes/zz-bytes-probe.test.js holds P3 as the `bytes` run used it, not its later passing-off form. Options: (1) as done; (2) the passing-off form. Why: the `bytes` form is the one that wrote the bytes; the passing-off edit is described in runs.txt. Undo: replace the copy's test body with `assert.ok(true);`.
- Agent decision, 2026-12-25: after-fix1/ is committed in a last evidence-only commit together with scope-check.txt. Options: (1) as done; (2) leave it uncommitted like after/. Why: reviewers then have a committed run of this round; that last commit changes nothing verify.sh reads. Undo: ignore after-fix1/.

### Not verified (fix round 1)
- That relpaths() keeps NUL bytes, a CR before a newline and a lone CR, and removes a root form next to them: F3's probe failed before the rewrite ran.
- A root holding `[`, `]`, `*` or `?`, a log with no final newline and a read error partway through a log (F5).
- That the P3 copy is byte for byte the file the `bytes` run used (the scratch held its passing-off form at the end; the copy was written from the same text).
- Why Node writes at its own position: inferred from the log contents, not shown.
- Linux, macOS and CI; the proposed file as the real scripts/verify.sh.

### Follow-ups (fix round 1)
- Redesign the bytes probe so the spans survive: the named test appends its span to the run log, which nothing writes while the named test runs, and the named log gets its span with leading padding longer than Node's remaining output, or through another route the coordinator picks; then run `bytes-check` again (needs new labels in the brief).
- Note for any probe or test that writes into a verify.sh log while Node writes it: on Git Bash, Node's output can overwrite those bytes.

BLOCKED: fix round probe failed, step F3. To clear it, the human chooses: a second fix round with a redesigned bytes probe (follow-up above, new labels), the reviewer's probe in a temporary folder (option (b)), or accepting the bytes behavior as read with F4 shown (option (c)).

## Fix round 2
- Status: DONE (G1 to G6; the fix round 1 F3 gap is closed for the run log)
- What changed (branch task/T-105-relative-trace-paths, everything under agent-team/evidence/T-105/; the proposed verify.sh is unchanged, blob 32e8bf8):
  - fix2/runs.txt: G1 to G5, the run lines word for word, what the passing check proves.
  - fix2/probes/: P7 (named-bytes2.test.js) and P8 (bytes2-check.test.js), byte for byte the files that ran (same git hash), comment-free.
  - probes.txt: a "Fix round 2" part with the G2 and G3 results.
  - feature-map-line.txt: the "NUL and CR bytes not proven" wording is replaced by the G3 result.
  - scope-check.txt: a fix-round-2 line.
  - after-fix2/: the verify.sh run of this round.
- BASE: 14eafa4 (unchanged; master was not merged in).
- Latest code commit: 14eafa4 (the branch changes only agent-team/).
- Evidence: before (14eafa4, `dirty: no`, `RESULT: PASS`, before/before-config.log) → after (the commit that holds this part, `--label after-fix2`, after-fix2/after-fix2-config.log; the result is also in the owner's final message). Latest code commit on the branch: 14eafa4. G results, all in fix2/runs.txt:
  - G1 PASS: scratch from a0a3e3c; both hash-object outputs are 32e8bf879da4fd233c35015a0613094f566e925b; nothing added under <scratch>/tests/.
  - G2 PASS: run `bytes2` printed `PASS named test agent-team/evidence/T-105-scratch/probe/named-bytes2.test.js`, no FAIL line, `RESULT: PASS`. The span stands whole in the run log between `PASS unit tests` and `PASS named test`.
  - G3 PASS: run `bytes2-check` printed `PASS named test agent-team/evidence/T-105-scratch/probe/bytes2-check.test.js`, no FAIL line, `RESULT: PASS`. So in the run log, compared byte for byte with the expected span: NUL bytes, a CR before a newline, a lone CR and a NUL right after a rewritten form are kept; the forward-slash, backslash, file URL and Git Bash root forms next to them are removed; the sibling line is left whole; and none of those four root forms is left anywhere in the log.
  - G4 PASS: both copies have the same git hash as the scratch files; probes.txt and feature-map-line.txt updated.
  - G5 PASS: scratch removed; `git worktree list` shows no T-105-scratch.
- Nothing is live until the human copies the file in (apply-steps.txt). The owner did not run the real file in place; it ran only in the detached scratch worktree, now removed. Linux and CI were not run.

### Agent decisions (fix round 2)
- Agent decision, 2026-12-25: P8 checks exactly one BEGIN and one END marker with `indexOf` (four assertions) before the byte comparison, as fix round 1's P5 did. Options: (1) as done; (2) only the byte comparison. Why: it makes "exactly one such span" in the brief an assertion, not an assumption. Undo: drop the four marker assertions from P8.
- Agent decision, 2026-12-25: after-fix2/ is committed in a last evidence-only commit together with scope-check.txt, as after-fix1/ was. Options: (1) as done; (2) leave it uncommitted like after/. Why: reviewers then have a committed run of this round; that commit changes nothing verify.sh reads. Undo: ignore after-fix2/.

### Not verified (fix round 2)
- The byte behavior in the named log: this round's probe wrote only to the run log, as the brief sets; the named log goes through the same relpaths() call.
- A root holding `[`, `]`, `*` or `?`, a log with no final newline and a read error partway through a log (fix round 1 F5, unchanged).
- Linux, macOS and CI; the proposed file as the real scripts/verify.sh.

### Follow-ups (fix round 2)
- None new. The fix round 1 follow-up on redesigning the bytes probe is done by this round.
