## Handoff
- Status: BLOCKED
- What changed:
  - scripts/smoke.mjs: the rmSync of the browser profile in the top-level finally is wrapped in try / catch; on a throw it sets code = 1 and writes one stderr line `smoke: browser profile folder <base name> not removed (<error code>)`, then the result file and screenshots are written as before (6 lines added, 1 removed, no import change). Fix commit fdfccc9; unchanged since.
  - agent-team/evidence/T-061/: earlier files kept (precheck.txt, before-gaps.txt, smoke-diff.txt, scratch-changes.txt, negative-after.txt, feature-map-line.txt, before/, negative-after/, after/); this round adds the verify.sh folders before-2/ and after-all-2/, and appends the rerun to leftover-counts.txt and scope-check.txt; handoff.md is this file.
- Evidence: original BASE f4f568d; fix commit fdfccc9; latest code commit aa2d4a3 (the human's merge of origin/master 6f39005 into the branch; `git log -1 --format=%h -- . ":(exclude)agent-team"` prints aa2d4a3). Runs of this round were made on 85f4e86 (aa2d4a3 plus a handoff-only commit).
  - before (f4f568d, label before, earlier round): RESULT: FAIL from the home-path guard on two master briefs since fixed on master; all four turns steps PASS. Log: before/before-turns.log.
  - negative-after (fdfccc9 plus the scratch throw, earlier round, not redone): one line `smoke: browser profile folder galaxy-smoke-OcwjF0 not removed (EPERM)`, no stack trace, no temp-dir path, result file written. Details: negative-after.txt.
  - before-2 (85f4e86, `verify.sh T-061 --feature turns --label before-2`): RESULT: FAIL, dirty: no. PASS guards, PASS lint, PASS turns scenario runs, PASS turns output, PASS turns browser runs, PASS turns browser output; FAIL unit tests, the only failing test being the handoff check: "Handoff does not name aa2d4a3; latest code commit is aa2d4a3 (Merge remote-tracking branch 'origin/master' into task/T-061-smoke-profile-remove). Update the Handoff in the brief, then run verify.sh again". Log: before-2/before-2-turns.log.
  - after-all-2 (85f4e86, `verify.sh T-061 --feature all --label after-all-2`): RESULT: FAIL, dirty: no. Every feature step PASS (render, input, movement, hits, turns browser runs and browser output, config, balance sim), PASS guards, PASS lint; FAIL unit tests from the same single handoff-check test. Log: after-all-2/after-all-2-all.log.
  - The blank turns capture seen once in after/after-turns.log did not repeat: PASS turns browser output in both before-2 and after-all-2.
  - `node scripts/handoff-check.mjs` on 85f4e86: "FAIL handoff names the latest code commit" / "Handoff does not name aa2d4a3; latest code commit is aa2d4a3 ...". The check reads the brief agent-team/tasks/T-061.md on this branch, whose Handoff names fdfccc9 but not aa2d4a3.
  - `./scripts/guards.sh`: exit 0, no output (smoke-shape guard included). `node scripts/home-paths.mjs`: no output with the new logs in the tree.
  - Leftovers this round: baseline and both lines after a run are 0 galaxy-smoke folders, 9 chrome.exe, 5 msedge.exe (leftover-counts.txt).
  - Scope: against master 6f39005 only scripts/smoke.mjs changes outside agent-team/evidence/T-061/ (scope-check.txt).
  - Browser and OS: headless Chrome or Edge as chosen by findBrowser in scripts/smoke.mjs (Chrome comes first in its list and chrome.exe is installed), on Windows 11 Pro.
- Not verified:
  - Done-when 2 and 6 as written: no verify.sh run printed RESULT: PASS, only because of the handoff-check unit test. The separate `--label after-2` turns run was not made: the code is the same as in before-2, and a third run failing on the same error would hit the stop rule.
  - Done-when 2 on pure master code: before-2 ran on the branch head, which already holds the fix; no allowed command checks out master's smoke.mjs and keeps the tree clean.
  - Which of Chrome or Edge ran; a real EPERM from a browser that keeps its profile; Linux and macOS.
  - Done-when 10 is for the reviewers.
- Follow-ups:
  - The brief's Handoff on task/T-061-smoke-profile-remove must name aa2d4a3 (it names only fdfccc9), or each later merge commit, for the handoff-check unit test and so any verify.sh run to pass on the branch.
  - FEATURE_MAP "smoke.mjs (T-024)" entry: apply the sentence in feature-map-line.txt at close.
- Decisions: see the brief's Decisions section (the human's "options b" of 2026-12-01); this handoff adds no decision of its own.

BLOCKED: the brief agent-team/tasks/T-061.md on task/T-061-smoke-profile-remove has a Handoff that names fdfccc9 but not the latest code commit aa2d4a3 (the human's merge of origin/master), so `node scripts/handoff-check.mjs` and the unit-test step of every verify.sh run FAIL. I may not edit the brief. Needed: the main session (or human) updates the Handoff of the brief on this branch so that it names aa2d4a3, for example by copying this handoff into it. Then the owner reruns `./scripts/verify.sh T-061 --feature turns --label after-3` and `./scripts/verify.sh T-061 --feature all --label after-all-3`; every other step already passes.
