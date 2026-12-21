# T-092 handoff

- Status: BLOCKED
- What changed: agent-team/evidence/T-092/handoff.md only (this file). No proposed verify.sh, no scratch worktree, no verify.sh run, no code change.
- Evidence: BASE c118d9b (origin/master after `git fetch origin` on 2026-12-20, full c118d9b3733d26d39fe425e4f6b81f26bdf79b42). Latest code commit, as `git -C <wt> log -1 --first-parent --format=%h -- . ":(exclude)agent-team/*"` prints it: 33b59e1 (a master commit; this branch changes only agent-team/). Before: not run, by the brief's Depends-on rule. After: not run.
- Dependency check (the brief's "Depends on" line: "If T-080's change is not in BASE's scripts/verify.sh, do not start"):
  - Files read: <wt>/scripts/verify.sh (whole, 81 lines), agent-team/tasks/T-080.md in the bookkeeping worktree (Status DONE; its change adds a `--test)` case arm, `TEST=; TESTN=0` and a 14-line block after the unit-test check, 16 added lines).
  - <wt>/scripts/verify.sh on BASE: the option loop (lines 6-12) holds only `--feature`, `--label` and `*) shift;;`. A Grep for `--test\)|TESTN` finds 0 matches. The file has 81 lines, the same as before T-080.
  - `git -C <wt> log --oneline -5 origin/master -- scripts/verify.sh`: latest commit touching it is 569c7ec, then d47fac1 "Apply T-036 replacement files"; there is no "Apply T-080" commit.
  - agent-team/evidence/T-080/proposed/scripts/verify.sh is present on BASE, so the T-080 task branch is merged, but the human's copy step (T-080 "Left for the human") has not been done.
  - So T-080's change is not in BASE's scripts/verify.sh, and the brief says do not start.
- Not verified: everything in Done-when 1-11; nothing was built. Lines 19, 20, 21 and 23 of BASE verify.sh read as quoted in the brief's Context (by Read, not saved as precheck.txt).
- Follow-ups: none new. Once the human applies agent-team/evidence/T-080/proposed/scripts/verify.sh to scripts/verify.sh on master, T-092 can be rerun from a fresh BASE; the line numbers in its Context (19, 20, 21, 23, 47) will shift because T-080 inserts lines (at least its `--test)` arm sits in the option loop above line 19), so the coordinator may want to recheck them before the rerun.
- BLOCKED: the human needs to apply T-080's replacement verify.sh (copy agent-team/evidence/T-080/proposed/scripts/verify.sh to scripts/verify.sh, commit, PR, merge per T-080's "Left for the human") so it is on master; then T-092 is restarted from a new BASE.
