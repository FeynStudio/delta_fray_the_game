## Handoff
- Status: BLOCKED
- What changed:
  - scripts/smoke.mjs: the rmSync of the browser profile in the top-level finally is wrapped in try / catch; on a throw it sets code = 1 and writes one stderr line `smoke: browser profile folder <base name> not removed (<error code>)`, then the result file and screenshots are written as before (6 lines added, 1 removed, no import change; T-043's hunk applied to BASE line 706).
  - agent-team/evidence/T-061/: precheck.txt, before-gaps.txt, smoke-diff.txt, scratch-changes.txt, negative-after.txt, leftover-counts.txt, feature-map-line.txt, scope-check.txt, handoff.md, and the verify.sh folders before/, negative-after/, after/.
- Evidence: BASE f4f568d (master HEAD, "T-060: CHANGES NEEDED"); code commit fdfccc9.
  - before (f4f568d, `verify.sh T-061 --feature turns --label before`): RESULT: FAIL, dirty: no. All four turns steps PASS (scenario runs, output, browser runs, browser output). "guards" and "unit tests" FAIL because of the home-path guard: two briefs committed on master already hold a Windows home-directory path, agent-team/tasks/T-060.md line 234 and agent-team/tasks/T-063.md line 345 (both in review notes). That failure is on BASE and is not caused by this task. Log: before/before-turns.log.
  - gap by reading (no negative run on BASE): before-gaps.txt.
  - negative-after (fdfccc9 plus the scratch throw, `--label negative-after`): RESULT: FAIL, "FAIL turns browser runs" (smoke exit 1), "PASS turns browser output" (the result file was written and matched expected/), the four screenshots were written. The log holds exactly one line `smoke: browser profile folder galaxy-smoke-OcwjF0 not removed (EPERM)`, no line starting with four spaces then "at ", and no temp-dir path. Scratch edit undone with `git checkout -- scripts/smoke.mjs`. `node scripts/home-paths.mjs` lists only the two master briefs, not this log. Details: negative-after.txt, scratch-changes.txt.
  - after (fdfccc9, `--label after`): RESULT: FAIL, dirty: no. guards and unit tests FAIL as on BASE (the same two briefs). This run also had "FAIL turns browser runs" with `smoke turns: turns-smoke.png: capture is blank: no pixel within 48 of ship colour ...`, so "turns browser output" failed too. That error is raised by the screenshot check inside the turns probe, before the finally runs, so it does not come from the changed lines; the same probe passed on fdfccc9 in the negative-after run a minute earlier. I did not rerun it: that would have been a fourth verify.sh failure on the same guard error (stop rule). Log: after/after-turns.log.
  - `./scripts/guards.sh` on fdfccc9: exit 1, and the only failure is no-home-paths (the two master briefs). The smoke-shape guard and no-comments pass.
  - Leftovers: baseline and every line after a run are 0 galaxy-smoke folders, 95 chrome.exe, 48 msedge.exe (leftover-counts.txt).
  - Browser and OS: headless Chrome or Edge as chosen by findBrowser in scripts/smoke.mjs (Chrome comes first in its list and chrome.exe is installed), on Windows 11 Pro.
- Not verified:
  - Done-when 2 and 6: no PASS run of verify.sh (turns or all), because guards and unit tests fail on BASE from the two master briefs; the `--feature all --label after-all` run was not made.
  - Done-when 6: `node scripts/handoff-check.mjs` was not run as a pass, because the brief's Handoff is written by the main session on master, not by me on this branch, so the check would report "handoff not filled in" on this branch.
  - Whether the blank-capture failure in the after run is a flake or repeats.
  - Which of Chrome or Edge ran (CHROME_PATH was not read); a real EPERM from a browser that keeps its profile; Linux and macOS.
  - Done-when 10 is for the reviewers.
- Follow-ups:
  - Replace the Windows home-directory paths in agent-team/tasks/T-060.md line 234 and agent-team/tasks/T-063.md line 345 on master with placeholders such as <OS temp dir> or <user>; until then guards.sh and every verify.sh run fail on every branch cut from master.
  - Find out why the turns smoke screenshot sometimes captures a blank canvas ("capture is blank: no pixel within 48 of ship colour"), seen once in after/after-turns.log.
  - FEATURE_MAP "smoke.mjs (T-024)" entry: apply the sentence in feature-map-line.txt at close.
- Decisions: see the brief's Decisions section (the human's "options b" of 2026-12-01); this handoff adds no decision of its own.

BLOCKED: master (BASE f4f568d) fails the home-path guard on agent-team/tasks/T-060.md line 234 and agent-team/tasks/T-063.md line 345, so no verify.sh run can print RESULT: PASS. I may not edit those briefs. Needed: the main session replaces those two paths with placeholders on master. Then the code commit fdfccc9 needs Done-when 2 and 6 rerun on a base that holds that fix, which also checks whether the blank-capture failure repeats.
