# T-152 handoff (round 1, 2026-12-31)

- Status: DONE (owner's part; the normal review and the design review are still to come)
- Branch: task/T-152-palette, BASE ea4cef646b15e86e97e4b0f05b5439213410d935
- Latest code commit: 4652664cbd2777ff4ae11053629d74f419a996c7 (later commits touch only agent-team/evidence/T-152/)
- What changed:
  - src/config.js: new `colors` entry with the C1 values (background and dim unchanged, player 1 #4d9bff, player 2 #ff4d4d)
  - src/render.js: every draw function reads `config.colors` at call time; `COLORS` is now `config.colors` itself, kept for scripts/smoke.mjs and older evidence scripts
  - tests/render.test.js: existing tests compare with `config.colors`; four new color tests
- Evidence: before (ea4cef6, RESULT: PASS, dirty: no, 709 tests, old colors) → after (4652664, RESULT: PASS, dirty: no, 713 tests, new colors); paths in agent-team/evidence/T-152/:
  - before/ and after/: verify.sh logs and four screenshots each; compare.txt has one line per pair
  - after-test.txt: 36 of 36 render tests pass; contrast dim 8.13:1, player 1 7.17:1, player 2 6.18:1
  - neg-a.diff, neg-b.diff, neg-c.diff, negative.txt: each control fails the tests the brief names
  - precheck.txt, scope.txt (99 changed lines outside evidence, limit under 100), feature-map-line.txt
- Files read that prove where the colors came from: src/render.js, src/config.js, tests/render.test.js, and a Grep of COLORS in src/, tests/ and scripts/
- Not verified:
  - The look itself: the design reviewer and the human judge it. The screenshots were compared by eye, with no pixel diff.
  - Backward dial, explosion, and player 2's gauge in a browser: covered by unit tests only, not in these screenshots.
  - Other verify.sh features (input, movement, hits, turns, config, balance) were not run here; CI runs them on the pull request.
  - Telling the two ships apart with color blindness, and the 4.5:1 text rule as a test. The measured ratios are all above 4.5.
  - One unit test is skipped in both the before and the after run; it was not looked into.
- Follow-ups:
  - Put the text of feature-map-line.txt into agent-team/FEATURE_MAP.md (not edited on this branch, per the brief).
- Notes for reviewers:
  - The first version of the tests (56347cf) put the change at 124 lines, over the limit of item 8. 4652664 shortened them, and the unit tests, controls and after run were all repeated on it. The first after run (bfa45c2) is in the branch history; the final one replaced it under the same label.
  - In the contrast test output the ratios are labelled by hex value, in the order dim, player 1, player 2.

Agent decision lines:
- Agent decision, 2026-12-31: shorten the four new tests to stay under 100 changed lines. Options: shorten them, or keep 124 lines and report item 8 as missed. Why: item 8 sets the limit, and the shorter call-time test compares the color of every draw call in order, so no required check is lost. Undo: revert 4652664.
