T-093 handoff (task/T-093-ci-semgrep-read)

- Status: DONE
- What changed (all under agent-team/evidence/T-093/; no code, settings, CI, workspace or brief file touched):
  - precheck.txt: Done-when 1. BASE 50d5264; H1's four gh run rules found once each on settings.json line 15, gh deny entries present; agent-guards.yml lines 40-41; H2 lines at run-task.md 31, reviewer.md 18, security-reviewer.md 19, each between the expected lines.
  - ci-dryrun/T-068-runs.json, T-068-watch.txt, T-068-jobs.json, T-068-semgrep.txt: Done-when 2 on pull request #57 (R = 48914870656, headSha 8d5a8cd).
  - ci-dryrun/49232752242-jobs.json, 49232752242-semgrep.txt: Done-when 3 cross-check.
  - report.txt: Done-when 4 (both CI semgrep lines, no permission prompt, and the output-size finding).
  - abandoned.txt: Done-when 5 (old worktree unchanged; scratch worktree already gone, nothing removed).
  - feature-map-line.txt: Done-when 7, one FEATURE_MAP line marked (T-093) for the coordinator.
  - scope-check.txt: Done-when 8.
  - before/ and after/: Done-when 9 verify.sh logs (feature config).
  - handoff.md: this file.
- Evidence: before (BASE 50d5264, `./scripts/verify.sh T-093 --feature config --label before` RESULT: PASS, tests 573, pass 570, fail 0, skipped 3) -> after (branch head, `--label after` RESULT: PASS with the same counts; `./scripts/guards.sh` exit 0). Latest code commit (handoff check, `git log -1 --first-parent --format=%h task/T-093-ci-semgrep-read -- . ":(exclude)agent-team/*"`): 50d5264, a master commit, since the branch changes only agent-team/. Dry run results:
  - CI semgrep: run 48914870656 on 8d5a8cd, Static analysis success, Findings: 0 (0 blocking), Rules run: 262
  - CI semgrep: run 49232752242 on 3a51ca0, Static analysis success, Findings: 0 (0 blocking), Rules run: 262
  Paths: agent-team/evidence/T-093/precheck.txt, ci-dryrun/, report.txt, abandoned.txt, feature-map-line.txt, scope-check.txt, before/before-config.log, after/after-config.log.
- Not verified: Done-when 10 (live run on this branch's own pull request; the main session and reviewers check it). That `gh run watch` actually waits on a run still in progress (only a completed run was tried; it returned at once). That the four commands pass T-083's hook once applied. Behaviour with a run that has a blocking finding (none available).
- Follow-ups:
  - The security job log is 292 lines, 32-40 KB, larger than the Bash tool shows inline: the tool printed a 2 KB preview and stored the full output in a file in the agent's session folder, which the Grep tool then searched. The brief's Coordinator choices expected it to fit. H2b and H2c (reviewer.md 5a, security-reviewer.md 8) could add one sentence: "If the output is stored in a file, Grep that file for Findings:, Rules run: and Targets scanned:; never copy it into evidence (it holds runner home paths)." Workspace files, so a human step.
  - gh labelled every log line "UNKNOWN STEP" for run 48914870656 but printed real step names for 49232752242; the --json jobs list stays the authority, as the brief already says. No action needed unless reviewers stumble on it.
  - Done-when 5: the scratch worktree T-093-scratch no longer existed when this task started (not in `git worktree list`, folder gone), so its HEAD could not be checked against f6a60d5 and nothing was removed. Who removed it, and when, is unknown; the human may want to confirm it was intended.
- Agent decision: all gh commands ran from the session's starting folder, the bookkeeping worktree of product-a (same repository and origin remote as the main checkout), not from the product-a main checkout, because the owner's session started there and a cd before gh is not allowed. gh resolved the repository correctly (URLs in the jobs JSON are the repo's).
- Agent decision: the task worktree was created with its absolute path (`git worktree add <wt> -b task/T-093-ci-semgrep-read origin/master`, with <wt> given as the absolute path of the T-093-ci folder), as the brief allows when the session starts in the bookkeeping worktree.
- Agent decision: Done-when 5, the scratch worktree T-093-scratch no longer existed (not in `git worktree list`, `git -C <scratch> log` failed with "cannot change to ... No such file or directory"). Its HEAD could not be f6a60d5, so nothing was removed, per the brief's "any other commit" branch. Fix round 1: a Follow-up for it is now listed above, as the brief asks when the scratch HEAD is not f6a60d5.
- Agent decision: Done-when 6, the Grep over the evidence folder finds "/home/" only inside unit-test names in before/after verify logs (for example "findHomePaths flags home for /home/ after a space"), which are test titles, not paths; every earlier task's verify log holds the same lines and guards pass. No real home, temp path, user name or token is saved. Correction in fix round 1: the first version of this handoff did hold one absolute workspace path (the T-093-ci worktree, in the git worktree add decision above); it is now written as <wt>, and the Grep was rerun over the folder (see "Fix round 1" below). In abandoned.txt the absolute worktree paths printed by `git worktree list` were replaced by folder names.
- Agent decision: Done-when 2d and 3, line 180 of the second log began its timestamp with an invisible U+FEFF byte-order mark, and line 181 of both logs repeats the pipx command inside ANSI colour escape codes; the BOM was left out and line 181 not copied, so the saved text holds no control bytes. Everything else was copied as printed, tabs and bullet included.
- Agent decision: the branch diff is 1000+ lines, almost all of it the before/after verify.sh logs (about 830 lines each); the hand-written evidence is under 200 lines. Read as within the ~400-line rule, which is about code changes.

Fix round 1 (2026-12-15, after both round-1 reviews returned CHANGES NEEDED)

- Status: DONE
- What changed:
  - handoff.md: the git worktree add Agent decision now writes the T-093-ci worktree as <wt> instead of its absolute workspace path. The Done-when 6 Agent decision now says the first version held that path. A Follow-up was added for the scratch worktree that was already gone (who removed it is unknown), and the Done-when 5 Agent decision now points to that Follow-up instead of saying none was needed. Fix commit: 982fef3.
  - after-fix/: the verify.sh log for this round.
  - scope-check.txt: brought up to date for the last owner commit (Done-when 8).
- Evidence: after (982fef3, `./scripts/verify.sh T-093 --feature config --label after-fix` printed RESULT: PASS; tests 573, pass 570, fail 0, skipped 3, the same as before and after). `./scripts/guards.sh` exits 0 on 982fef3. BASE: 50d5264. The latest code commit (handoff check) is still 50d5264.
- Grep rerun (Done-when 6): I searched agent-team/evidence/T-093/ case-insensitively for C:/Projects, C:\Projects, Users, AppData, Temp and /home/. Every match is one of these:
  - a unit-test title in the before, after or after-fix verify log (findHomePaths and "template" test names)
  - the word "temp" in the sentence "it holds the CI runner's home folder and temp paths" in both ci-dryrun semgrep files
  - the quoted test title in the Done-when 6 Agent decision of this handoff
  No file holds a real home, temp or workspace path.
- Not verified: the same items as above (Done-when 10 and the rest).
- Follow-ups: none new beyond the scratch worktree line above.
