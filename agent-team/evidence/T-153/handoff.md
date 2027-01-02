# T-153 handoff (round 1, 2027-01-02)

- Status: DONE (owner's part; the normal, design and security reviews are still to come)
- Branch: task/T-153-score-cue, BASE b04fd33cfa4e62373abbb91ad7f03013a640ff53 (the T-152 merge)
- Latest code commit: 8315afe (later commits touch only agent-team/evidence/T-153/)
- What changed:
  - src/config.js: the four C1 entries (scoreLabels, scoreLabelFontSize, scoreLabelGap, scoreCueMs)
  - src/input.js: startScoreCues and stepScoreCues, a timed list in state.scoreCues like the explosions
  - src/game.js: step() ages the cues, and starts one where it puts the new scores in place
  - src/render.js: drawScoreLabels draws "P1" and "P2" with the cue beside them, right after drawScores
  - scripts/smoke.mjs: one setup probe, one check and two captures (-score-cue, -score-cue-after) in the render feature
  - tests/score.test.js, tests/game.test.js, tests/render.test.js: cue and label tests; two existing render tests now expect the labels
- Evidence: before (b04fd33, RESULT: PASS, dirty: no, 719 tests, no labels) → after (8315afe, RESULT: PASS, dirty: no, 738 tests, labels and cues on screen); paths in agent-team/evidence/T-153/:
  - before/ and after/: verify.sh logs, four and six screenshots; compare.txt has one line per picture
  - after-test.txt: 95 of 95 tests pass in the three test files (list shortened, as the file says)
  - neg-a.diff, neg-b.diff, neg-c.diff, neg-c/, negative.txt: each control fails the tests the brief names; neg-c also fails the browser run on the -score-cue capture
  - precheck.txt, scope.txt (250 changed lines outside evidence), feature-map-line.txt
- Files read for the current behavior: src/rules.js, src/game.js, src/input.js, src/render.js, src/config.js, scripts/smoke.mjs and the three test files. Only precheck.txt's one difference from the brief's Context was found.
- Not verified:
  - The look itself: the design reviewer and the human judge it. Screenshots were compared by eye, with no pixel diff.
  - A cue at 1000 x 1000 and a "-2" shown alone: no screenshot, unit tests only. At 1000 x 1000 only the labels were seen.
  - The cue in live play, with the real frame loop: the captures drive press() and step() directly.
  - Other verify.sh features (input, movement, hits, turns, config, balance) were not run here; their screenshots will show the labels too.
  - In the item 6 runs of neg-a and neg-b the tool cut the middle of the output, so their totals and last render tests were not seen; tests/score.test.js was rerun alone for the full list of failures there.
  - 5 unit tests are skipped in both the before and the after run: four need a file symlink this OS user may not make, one waits for a filled-in handoff in the brief.
- Follow-ups:
  - Put the text of feature-map-line.txt into agent-team/FEATURE_MAP.md (not edited on this branch, per the brief).

Agent decision lines:
- Agent decision, 2027-01-02: also change the existing test "colors are read from config at call time" in tests/render.test.js, by adding the two label colors to its expected list. Options: change that one line, or report BLOCKED because item 5 says no other existing test changes. Why: T-152 added this test after the brief was written; it lists the color of every draw call in drawFrame, so any label drawn there has to appear in it. The check is as strict as before. Undo: revert 8315afe (the line cannot be undone alone while the labels are drawn).
