# T-068 Handoff

- Status: BLOCKED
- What changed: no code change. Evidence only:
  - agent-team/evidence/T-068/before/ (before-input.log, input-smoke.json): first before run on BASE
  - agent-team/evidence/T-068/before-retry1/ (before-retry1-input.log, input-smoke.json and captures): retry of the before run, as the stop rule allows for an `input-smoke.png: capture is blank` failure
  - agent-team/evidence/T-068/handoff.md: this handoff
- Evidence: BASE is master HEAD cbceac1 (branch task/T-068-blank-check-file-name cut from it; the latest code commit on the branch is 4a5ef55, which is also the latest code commit on master, since cbceac1 and 49b1b8d touch agent-team/ only). Before (cbceac1, `dirty: no`):
  - run 1, label before: FAIL guards, PASS lint, FAIL unit tests, FAIL input browser runs, FAIL input browser output, RESULT: FAIL. The smoke error was `input-smoke.png: capture is blank: no pixel within 48 of ship colour #4fd1ff (player 1); capture is blank: no pixel within 48 of ship colour #ff6b6b (player 2)`, which is the BACKLOG line 191 / T-069 flake.
  - run 2, label before-retry1: FAIL guards, PASS lint, FAIL unit tests, PASS input browser runs, PASS input browser output, RESULT: FAIL.
  - Cause of the guard and unit-test failures (files read: agent-team/evidence/T-068/before/before-input.log lines 3 to 5 and 555 to 578; agent-team/tasks/T-068.md; agent-team/tasks/T-067.md line 123): guards rule no-home-paths and tests/home-paths.test.js ("no file in this repo holds a home-directory path") both flag `agent-team/tasks/T-067.md:123: windows home-directory path`. Line 123 is in the T-067 Review section (reviewer round, issue 1, a refused command quoted with a literal Windows temp-folder path under the user's home folder). That file reached master in commit cbceac1 "T-067: IN REVIEW". The same failure happens on every verify.sh run of every task cut from master now. It is not related to scripts/smoke.mjs.
  - No after run was made, because the fix was not built (see below).
- Not verified: no Done-when item is met. Done-when 1 needs `RESULT: PASS` on BASE, and that is impossible while master's T-067.md line 123 holds the home path. The stop rule says "The before run (Done-when 1) fails ... stop as BLOCKED with the log". I may not edit agent-team/tasks/T-067.md (outside the Allowed list; briefs are edited by the main session). I did not apply the scratch edit, build the fix or run the negative controls, guards.sh, the render and turns runs or the FEATURE_MAP rewording. Also note: the FEATURE_MAP sentence the brief places on line 110 is on line 111 at cbceac1 (line 110 is now the T-030 time-limit entry); the wording to change is the same.
- Follow-ups:
  - Replace the home-directory path in agent-team/tasks/T-067.md line 123 with a placeholder such as `<OS temp dir>/t067-neg/tests` on master (main session), then re-run T-068 from master HEAD.
  - Reviewers should write refused-command texts that name a home-folder path with a placeholder, so a review round does not break guards on master (from T-068 night shift 2026-12-03).
  - Name the capture file in the other p.eval error paths of fixedShot (freezeLoopProbe, fixedClockProbe, drawnStateProbe, stateProbe) and in scoreShot's scorePixelsProbe too (brief's Out of scope wish).

BLOCKED: master HEAD cbceac1 fails guards (no-home-paths) and the unit test tests/home-paths.test.js because of the home-directory path in agent-team/tasks/T-067.md line 123. The main session needs to replace that path with a placeholder on master so verify.sh can print RESULT: PASS. Then T-068 can be rebuilt from the new master HEAD.
