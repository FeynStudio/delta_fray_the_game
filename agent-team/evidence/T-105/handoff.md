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
