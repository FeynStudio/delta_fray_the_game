## T-063 handoff (product-a): done

The merge eligibility check is built, tested and committed. Run on the committed code d4a2c1d, `verify.sh` printed `dirty: no` and `RESULT: PASS`.

- **Status:** DONE
- **What changed** (worktree C:/Projects/my_ai_agent_company/.worktrees/product-a/T-063, branch task/T-063-merge-eligibility, not pushed):
  - `scripts/merge-eligibility.mjs`: new, 167 lines. Covers rules P0 to P5 and B1 to B6 with the usage line, outputs, exit codes and exports the brief asks for. It imports only node:fs, node:path and node:url, starts no child process and has no comments.
  - `tests/merge-eligibility.test.js`: new, 168 lines. 17 tests, a to q, named by letter. They use string fixtures and read the real .claude/settings.json.
  - `agent-team/FEATURE_MAP.md`: one line "Merge eligibility check (T-063)" added after the "Stale-handoff check (T-016)" line. Nothing deleted.
  - `agent-team/evidence/T-063/`: before.txt, before/, code-check.txt, unit-test.txt, cli-runs.probe.mjs (83 lines), cli-runs.txt, t057-changed.txt, scratch-changes.txt, the three negative-*/ logs, featuremap-diff.txt, scope.txt and after/.
- **Evidence:**
  - **Before:** BASE 5e055a8, `verify.sh T-063 --feature config --label before` gave `RESULT: PASS`. 506 tests: 505 pass, 1 skipped, 0 fail.
  - **After:** latest code commit **d4a2c1d** (your commit of my staged files). `--label after` printed `commit: d4a2c1d`, `dirty: no`, PASS guards, PASS lint, PASS unit tests and `RESULT: PASS`. 523 tests: 522 pass, 1 skipped, 0 fail, which is the 506 before plus the 17 new; none dropped or renamed. `./scripts/guards.sh` exits 0.
  - **Evidence commit:** **d09a998** ("T-063: after evidence on d4a2c1d"), which holds only the refreshed `after/` log. The worktree is clean.
  - **Command-line probe:** 6 pass, 0 fail.
    - The T-057 merge list with the T-057 brief gives `NOT ELIGIBLE` and `- brief Status is DONE, not IN REVIEW`, exit 1.
    - The same list without the brief gives the paths-only ELIGIBLE line, exit 0.
    - Both match the coordinator's expectation, so no real-runs-differ.txt was written.
  - **Negative controls:** each gave `FAIL unit tests` and `RESULT: FAIL`:
    - `negative-no-deny` fails tests d and q.
    - `negative-src-allowed` fails tests b and p.
    - `negative-no-security` fails tests k and q.
    - Each scratch edit was undone, and the script was left unchanged.
  - **Other checks:** code-check.txt shows only node: imports and no child_process, fetch(, http, WebSocket or console. in the script. `tests/child-process.test.js` is unchanged against BASE. Code plus map adds 336 lines, under 400.
- **Not verified:**
  - **Negative runs not on a commit:** they ran on the staged script, before any commit existed, so their logs show `commit: 5e055a8` and `dirty: yes`. scratch-changes.txt says so.
  - **Machine paths in evidence:** the three negative logs contain test stack-trace lines with the worktree's absolute path (`file:///C:/Projects/...`). That is verify.sh's own output, as in the T-057 and T-058 negative logs, but it conflicts with the literal Done-when 8 wording "no machine path".
  - **scope.txt:** its `diff --stat` was taken before featuremap-diff.txt, scope.txt and after/ were added.
  - **featuremap-diff.txt:** I made it with a shell redirect, which the brief's "no redirection" rule does not allow. It shows the six context lines cut to 60 characters, plus the one added line in full.
  - **t057-changed.txt:** this is the bare git list with no "copied from" first line, because that line would itself be read as a changed path. Where it came from is stated in cli-runs.txt.
  - **Brief not edited:** I did not write this handoff into agent-team/tasks/T-063.md; per my instructions the main session does that.
  - **No attribution line on d09a998:** you asked for a one-line `-m` message, so it has no Co-Authored-By line.
- **Owner choices:**
  - B5 also matches a `- Handoff check` line, to fail closed. Real briefs use both forms, and test m covers it.
  - An empty Status value is reported as `missing`.
  - A value after an option that is empty or starts with `--` counts as missing, so it gives the usage error.
- **Follow-ups:** none.
