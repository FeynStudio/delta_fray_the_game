# T-092 handoff

- Status: DONE
- What changed (all on task/T-092-dirty-template, all under agent-team/evidence/T-092/; no file outside agent-team/ changed):
  - proposed/scripts/verify.sh: the complete replacement for scripts/verify.sh. It is the human's byte copy of BASE's file plus one added line, directly after the `grep -qvE` DIRTY line (new line 24): `[ "$DIRTY" = no ] && grep -qE '^.. agent-team/tasks/_TEMPLATE\.md$' <<< "$STATUS" && DIRTY=yes`. Blob 3b71315; committed in 62b6b2d.
  - proposed.diff: `diff --no-index` and `--numstat` of BASE scripts/verify.sh against the proposed file; numstat `1	0` (62b6b2d).
  - precheck.txt: Done-when 1 (BASE, verify.sh lines 21, 22, 23, 25 and 49, the unit tests that read agent-team/ files, the deny rule) (fc06b70).
  - before/: the before run on fc06b70 (`dirty: no`, `RESULT: PASS`).
  - scratch-runs.txt: Done-when 4 steps a to h and the two Done-when 5 probe runs, each with probe, status and the commit, dirty and RESULT lines.
  - probes.txt: Done-when 5 path-filter probes for the security reviewer.
  - self-check.txt: Done-when 6 (guards exit 0, only the shebang starts with `#`, the added line uses only `[`, grep, a here-string and an assignment).
  - feature-map-line.txt: Done-when 7, the new FEATURE_MAP "verify.sh log header (T-036)" line (line 107 on BASE) with the (T-092) sentence and the known limit.
  - apply-steps.txt: Done-when 8, the human's copy-in steps with exact commands.
  - scope-check.txt: Done-when 9.
  - after/: Done-when 11 after run.
  - handoff.md: this file.
- BASE: 4a0d7f1 (origin/master, holds T-080's applied verify.sh at 17c15bc).
- Latest code commit: c6f8d47, printed by `git -C <wt> log -1 --first-parent --format=%h -- . ":(exclude)agent-team/*"`. It is the merge of origin/master 4a0d7f1 into the branch, since this branch changes only agent-team/.
- Evidence: before (fc06b70, `./scripts/verify.sh T-092 --feature config --label before` printed `dirty: no` and `RESULT: PASS`, agent-team/evidence/T-092/before/before-config.log) → after (f0bdd34, the commit that first holds this handoff: `./scripts/verify.sh T-092 --feature config --label after` printed `commit: f0bdd34  branch: task/T-092-dirty-template`, `dirty: no` and `RESULT: PASS`, agent-team/evidence/T-092/after/after-config.log; `./scripts/guards.sh` on f0bdd34 printed nothing and exited 0). The next commit adds only after/ and this line. Scratch proof in a detached worktree from BASE (agent-team/evidence/T-092/scratch-runs.txt):
  - a. base-template (BASE verify.sh, template edited): `dirty: no`, `RESULT: PASS`. Reproduces the BACKLOG report.
  - b. hash check: `git -C <scratch> hash-object scripts/verify.sh` and `git -C <wt> hash-object agent-team/evidence/T-092/proposed/scripts/verify.sh` both printed 3b713158b89109abcccf4feb502ea3201a3d64da; scratch commit 1bdae1a, `1 file changed, 1 insertion(+)`.
  - c. clean: `dirty: no`, `RESULT: PASS`.
  - d. template-edit (unstaged): `dirty: yes`, `RESULT: PASS`.
  - e. backlog-edit: `dirty: no`, `RESULT: PASS`.
  - f. near-miss (_TEMPLATE.md.bak, _TEMPLATExmd): `dirty: no`, `RESULT: PASS`.
  - Done-when 5 probe-encoded (tasks%2F_TEMPLATE.md, tasks%5C_TEMPLATE.md) and probe-shortname (_TEMPL~9.MD): both `dirty: no`, `RESULT: PASS`.
  - g. template-staged: `dirty: yes`, `RESULT: PASS`.
  - h. scratch removed with `git worktree remove --force <scratch>`; `git worktree list` no longer shows it.
- Nothing is live until the human copies agent-team/evidence/T-092/proposed/scripts/verify.sh over scripts/verify.sh (apply-steps.txt). The owner did not run the real file in place: the proposed file ran only as scripts/verify.sh inside the detached scratch worktree, which is now removed.

### Agent decisions
- Agent decision, 2026-12-24: after the scratch commit in step b, `git -C <scratch> status --short` printed `?? agent-team/evidence/T-092-scratch/`, not nothing as the brief says. Options: (1) record it as it is and go on; (2) stop BLOCKED; (3) delete the folder. Why: (1); it is the untracked log folder of step a's run, the coordinator's instruction said to record it and not delete it, it is under agent-team/ so BASE line 23 ignores it, and scripts/verify.sh no longer showed, which is what the check is for. Undo: none needed; the folder went away with the scratch removal in step h.
- Agent decision, 2026-12-24: for Done-when 5, I probed encoded separators with files placed directly in agent-team/ (tasks%2F_TEMPLATE.md, tasks%5C_TEMPLATE.md) and the 8.3 shape with _TEMPL~9.MD, and did not write the template's own short name, a `::$DATA` name or a named stream. Options: (1) as done; (2) also write the template's short name and stream names; (3) put the encoded files at the repo root. Why: (1); names in agent-team/ test only the new line (at the root BASE line 23 would print `dirty: yes` whatever the new line does), and the short name and `::$DATA` open the tracked template itself, so writing them is just a template edit outside the planned steps. Undo: the probe files were only in <scratch>, which is removed.
- Agent decision, 2026-12-24: scope-check.txt measures BASE..6b08d98 and states that the later commits add only self-check.txt, scope-check.txt, handoff.md and after/ under agent-team/evidence/T-092/. Options: (1) as done; (2) one more commit after the after run only to redo the scope check. Why: (1); a file cannot name the commit that holds it, and the brief puts the after run after the handoff. Undo: a reviewer can run `git -C <wt> diff --stat 4a0d7f1` on the final head.
- Agent decision, 2026-12-24: feature-map-line.txt uses the line's BASE number 107, not the brief's 101, and lists the known-limit files from precheck.txt by name. Options: (1) as done; (2) keep the number 101. Why: (1); the line moved on BASE 4a0d7f1, and Done-when 7 asks for the files listed in precheck.txt. Undo: the coordinator edits the text before putting it into FEATURE_MAP.

- Not verified:
  - The proposed file run as the real scripts/verify.sh in a real checkout, and with `--feature all` (only `--feature config` ran, in <scratch>). The human's apply steps do this.
  - core.ignorecase of the clone and the template's real 8.3 short name (probes.txt states the reasoning; git config and dir /x are not listed commands).
  - Links (no allowed command makes one), Linux, macOS and CI.
  - The node version (the before log does not print it).
- Follow-ups:
  - Route A briefs that check a scratch copy against <wt> should use `hash-object` from the start; bash-guard G11 refuses every cross-worktree `git diff --no-index` (as this task found at 4b).
  - After the human applies the file: the coordinator puts feature-map-line.txt into FEATURE_MAP and closes BACKLOG line 186.
  - Known limit, from precheck.txt: other agent-team/ files that unit tests read (agent-team/DECISIONS.md and briefs, agent-team/evidence/T-077/commands.probe.mjs, agent-team/evidence/T-060/scratch/serve.test.js, the KNOWN_WORKSPACE_FILES .txt files) are still not counted by the `dirty:` line.
