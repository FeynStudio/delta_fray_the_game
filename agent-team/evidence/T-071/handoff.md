# T-071 handoff (owner), after fix round 1

- Status: DONE
- What changed:
  - scripts/merge-eligibility.mjs, round 0 (ffd3927): the reading rules follow the brief's Coordinator choices.
    - The normal form drops `*` and `_`, and strips `-`, `+` and numbered list markers.
    - Level-2 lines are recognised; a Decisions section starts at any level-2 line whose letters start `decision`.
    - Round headings and verdict lines accept any white space.
    - B1 gives a separate reason for a Status label in another case; B4 and B6 are wider; B7 covers every verdict kind.
    - New B8 to B11.
    - P3 rejects a deny pattern that starts or ends with white space.
  - scripts/merge-eligibility.mjs, fix round 1 (0d1b100): B10 and B11 now fail closed on every bypass form the reviewers found.
    - Fence pairing: a fence line inside an open fence must close it exactly (only the opening character, at least as long, nothing after it); otherwise it gives B10 (review issue 1).
    - Indented code: a level-2 line, round heading or verdict line indented by four or more spaces or a tab gives B10 (review issue 2 = security issue 2).
    - Raw HTML: `<!`, `<?`, `?>`, `-->` or `]]>` anywhere, or a line starting with an HTML tag, gives B10 (security issue 4).
    - Unreadable Review wording gives B11 (security issue 3) for:
      - any Review line that is not a verdict line but holds `verdict`;
      - a Review heading holding `review` that is neither a round heading nor exactly `## review`;
      - a Review line holding a character outside printable ASCII and tab.
  - tests/merge-eligibility.test.js:
    - Test o now also expects the B8 reason.
    - Eight round-0 tests, ac to aj, and four fix round 1 tests: ak (fence pairing), al (indented code), am (unreadable wording and non-ASCII), an (raw HTML).
    - Test t is unchanged: its indents are two spaces, below the four-space rule, so issue 2 did not need it changed. Every other existing test keeps its name and body.
  - agent-team/FEATURE_MAP.md: the "Merge eligibility check (T-063)" line is updated in place. It gains the T-071 rules and the fix round 1 B10 and B11 rules, the CODEOWNERS case-sensitivity known limit, tests a to an, and the probe.
  - agent-team/evidence/T-071/:
    - repro.probe.mjs: tests 'repro', 'fix1' and 'briefs'.
    - before.txt, before-repro.txt, fix1-before-repro.txt, after-repro.txt, code-check.txt, unit-test.txt, scratch-changes.txt, featuremap-diff.txt, scope.txt.
    - verify.sh logs: before, after, and ten negative-* runs.
- Evidence: before → after.
  - Before, BASE 0bead25:
    - The log lists ce4f803 and 4a5ef55.
    - verify.sh gave dirty: no, RESULT: PASS, N = 534.
    - The probe matched the coordinator's expectations (before.txt, before-repro.txt).
  - Fix round 1 before, ffd3927: the seven bypass forms F1a to F4b each gave [] (fix1-before-repro.txt).
  - After, latest code commit 0d1b100:
    - verify.sh --label after: dirty: no, RESULT: PASS, 546 tests = N + 12 (8 round-0 tests plus 4 fix round 1 tests; 545 pass, 1 skipped, 0 fail).
    - guards.sh exits 0.
    - merge-eligibility tests: 40 pass, 0 fail.
    - Probe: R1 to R14 match Done-when 4; F1a, F1b, F2, F4a and F4b give the B10 reason; F3a and F3b give the B11 reason (after-repro.txt).
  - Negative controls: ten runs on 0d1b100. Each shows dirty: yes and gave FAIL unit tests, RESULT: FAIL (hunks in scratch-changes.txt).

    | Control | Failing tests |
    |---|---|
    | outside | o, ac |
    | review-heading | ad |
    | space | ae |
    | emphasis | t, w, af, ag, aj |
    | hidden | ah, ak, al, an |
    | unread-verdict | ai, am |
    | fence-close | ak |
    | indented | al |
    | raw-html | an |
    | unread-wording | am |

  - Size: code, tests and FEATURE_MAP come to 196 changed lines (under 250); the probe is 77 lines (under 150).
- Briefs that give a B8 to B11 reason (information for the human). The 'briefs' scan covers 76 briefs at BASE; 37 give a reason, up from 11 before fix round 1.
  - B10 only: T-016, T-022, T-023, T-025, T-029, T-036, T-066, T-071.
  - B10 and B11: T-018, T-049, T-063.
  - B11 only: T-001, T-009, T-010, T-015, T-019, T-020, T-026, T-027, T-030, T-031, T-032, T-034, T-035, T-037, T-038, T-040, T-041, T-042, T-044, T-046, T-047, T-052, T-054, T-056, T-060, T-065.
  - Cause of the new B11 hits: I spot-checked two with Grep (T-001: an en dash and `≈` in its Review; T-052: two non-ASCII characters). They come from the printable-ASCII rule, not from misread verdicts. With this rule, reviewers must write Review sections in plain ASCII, or the brief needs a human merge.
- Owner choices:
  - Test letters are shifted by one, because test `ab` already existed on BASE: brief ab to ai = branch ac to aj. Fix round 1 adds ak to an.
  - Fix round 1 fails closed instead of emulating Markdown, as the main session advised. All of it reports through the existing B10 and B11 reasons, so no new reason string is added.
  - The raw-HTML check applies everywhere in the brief, but the tag form only to lines that start with `<` followed by a letter or `/`. Inline `<placeholder>` text in the middle of a line is not flagged.
  - The non-ASCII check applies to Review lines only.
- Not verified:
  - The GitHub steps in ## For the human; they are the human's.
  - The real command line with the new rules; the tests and the probe call the exported functions.
  - Whether other Markdown constructs exist that hide text and are not covered (for example, link reference definitions, or HTML entities in a heading).
- Process notes:
  - The first code commit was refused by the permission prompt in the first session, and the human made it as ffd3927. My commits since then (bd13f75, 0d1b100 and this evidence commit) went through.
  - The negative-control hunks were taken with `git -C <your worktree path> diff HEAD -- scripts/merge-eligibility.mjs`, which compares with HEAD rather than BASE.
  - In the first session I ran `git fetch origin` (at the main session's request) and one read-only `node -e`; neither is on the brief's list.
- Human decision passed on by the main session (about H5b, not the code): Decided by human in session, 2026-12-04: "Q1 = yes"
- Follow-ups:
  - The printable-ASCII rule in B11 blocks auto-merge for any Review that holds a non-ASCII character (26 older briefs would get B11 only). The coordinator may want a rule for reviewers to write Review sections in ASCII, or may narrow the rule to invisible and format characters only.
  - B10 flags 11 existing briefs that use code fences or HTML near review records; a template rule could keep those out of briefs.
