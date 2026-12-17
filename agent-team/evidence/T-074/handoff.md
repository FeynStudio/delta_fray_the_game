- Status: DONE. Nothing is live yet. The human still has to copy the proposed file into scripts/guards.sh (route A). I did not run the real scripts/guards.sh with the change in place. The change ran only in throw-away repos made under the OS temp dir.

- What changed: one new branch, task/T-074-no-tracked-programs, with two commits that only add files under agent-team/evidence/T-074/. I changed nothing else, and I did not edit the brief.
  - proposed/scripts/guards.sh: a full replacement of guards.sh. I made it as a byte copy with `checkout-index`, then added 9 lines with Edit directly after `node scripts/child-process.mjs || FAIL=1`. It is 9 lines added and 0 deleted (limit 15), and no existing line changed. The new check runs `git -c core.fsmonitor=false ls-files -z 2>/dev/null` once, turns NUL into newline (and newlines inside a file name into \001), matches names ending in exe, com, bat or cmd in any letter case, removes control characters, and prints the two exact messages from the brief. When git ls-files fails, it fails (it does not pass silently).
  - guard.probe.mjs (143 lines, limit 150): the probes V, P0 to P6 and C1.
  - precheck.txt: BASE, T-072 applied on BASE, no tracked program files.
  - proposed.diff and size.txt: the guards.sh diff and its line counts.
  - probes.txt: the probe output.
  - self-check.txt, scope.txt: the self-check greps and the changed-file list against BASE.
  - apply-steps.txt: the human's copy-in steps.
  - feature-map-line.txt: the new FEATURE_MAP section 9 line for the coordinator.
  - before/ and after/: the verify.sh logs.

- Evidence: BASE is 1b56bda (origin/master after `git fetch origin`). Latest branch commit is 2070b18 (the first evidence commit is 357dbec).
  - Latest code commit is eeab2d5 ("Applying T-072"). This branch adds no commit outside agent-team/, so I took it from `git log --first-parent -- . ":(exclude)agent-team/*"`.
  - Before, on 1b56bda: `verify.sh T-074 --feature config --label before` gave RESULT: PASS with dirty: no (609 tests, 606 pass, 0 fail). guards.sh exited 0.
  - After, on 357dbec: `--label after` gave RESULT: PASS with dirty: no and the same counts (609 tests, 606 pass, 0 fail, 3 skipped). The handoff check was skipped because the brief's Handoff is still the placeholder. guards.sh exited 0.
  - `node --test` on guard.probe.mjs: all 9 pass.
    - V: the first line is "GNU bash, version 5.3.15(2)-release (x86_64-pc-cygwin)".
    - P0: exit 0, no output.
    - P1: exit 1, the message line plus `planted.exe`.
    - P2: exit 1, the message line once, then `a b/run.Bat`, `deep/x/y.cmd`, `tools/Planted.COM`.
    - P3, P4 and P5: exit 0.
    - P6: exit 1 with the `cannot list tracked files` line.
    - C1 (BASE guards.sh on the P1 fixture): exit 0.
  - Files are in <wt>/agent-team/evidence/T-074/ (precheck.txt, before/before-config.log, after/after-config.log, probes.txt, proposed.diff, size.txt, self-check.txt, scope.txt).

- Not verified:
  - Probe V's bash says cygwin, not msys. The brief accepts either, but I did not confirm this bash comes from Git for Windows and not a separate Cygwin install.
  - The probes ran on Windows only, not Linux or macOS (CI).
  - verify.sh `--feature all` with the file in place is the human's apply step.
  - Self-check note: the grep for `ls-files` finds two lines. Line 59 is the only call. Line 66 is the text of the fail-closed message.
  - scope.txt was taken before the last commit, so it does not list after/, scope.txt or the updated self-check.txt. It says so in its text.

- Follow-ups: none new. The Known limits from the brief (untracked files, other runnable file types, a caller's GIT_DIR, GIT_WORK_TREE or GIT_INDEX_FILE, git history) are written into feature-map-line.txt.

I did not push. The worktree stays at <wt>.
