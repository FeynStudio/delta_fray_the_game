# T-071 handoff (owner)

- Status: DONE
- What changed:
  - scripts/merge-eligibility.mjs: the reading rules from the brief's Coordinator choices are in place:
    - The normal form drops `*` and `_`, and strips `-`, `+` and numbered list markers.
    - Level-2 lines are recognised; a Decisions section starts at any level-2 line whose letters start `decision`.
    - Round headings and verdict lines accept any white space.
  - The same file changes these rules:
    - B1 gives a separate reason for a Status label in another case.
    - B4 also counts a bold or plain `Design review round <n>` line in Review.
    - B6 also counts the plural `open questions for the human`.
    - B7 now covers every verdict kind.
    - New B8 to B11.
    - P3 rejects a deny pattern that starts or ends with white space.
  - tests/merge-eligibility.test.js: test o is amended to expect the B8 reason too; eight new tests, ac to aj.
  - agent-team/FEATURE_MAP.md: the "Merge eligibility check (T-063)" line is updated in place. Each change is marked (T-071), and it gains the CODEOWNERS case-sensitivity known limit, test letters a to aj and the new probe.
  - agent-team/evidence/T-071/: repro.probe.mjs, the text files listed under Evidence, the verify.sh logs (before, after, six negative-*) and this handoff.
- Evidence: before (BASE 0bead25, origin/master: the log lists ce4f803 and 4a5ef55; verify.sh --label before gave dirty: no, RESULT: PASS, N = 534; the probe matched the coordinator's expectations, in before.txt and before-repro.txt) -> after (code commit ffd3927, the latest code commit: verify.sh --label after gave dirty: no, RESULT: PASS, 542 tests = N + 8, 541 pass, 1 skipped, 0 fail; guards.sh exit 0; merge-eligibility tests 36 pass, 0 fail; probe R1 to R14 as Done-when 4).
  - Files: before.txt, before-repro.txt, code-check.txt, after-repro.txt, unit-test.txt, scratch-changes.txt, featuremap-diff.txt, scope.txt, before/, after/, and negative-outside/, negative-review-heading/, negative-space/, negative-emphasis/, negative-hidden/, negative-unread-verdict/.
  - Each negative control ran on ffd3927 with dirty: yes and gave FAIL unit tests, RESULT: FAIL. Failing tests per control:

    | Control | Failing tests |
    |---|---|
    | outside | o, ac |
    | review-heading | ad |
    | space | ae |
    | emphasis | t, w, af, ag, aj |
    | hidden | ah |
    | unread-verdict | ai |

  - Size: code, tests and FEATURE_MAP come to 159 changed lines; the probe is 62 lines.
- Owner choices:
  - On BASE, tests/merge-eligibility.test.js already held 28 tests, a to ab. Test ab ('a deny pattern of many ** folders ...') came from T-063 fix round 2, 4a5ef55; the brief counted 27 from ce4f803. Existing tests may not be renamed, so every new test letter is shifted by one, and the file holds 36 tests, not 35:

    | Brief letter | Rule | Branch letter |
    |---|---|---|
    | ab | B8 | ac |
    | ac | B9 | ad |
    | ad | P3 spaces | ae |
    | ae | B6 | af |
    | af | emphasis | ag |
    | ag | B10 | ah |
    | ah | B11 | ai |
    | ai | B1 label | aj |

  - The B10 fence rule closes a fence only on a fence line that uses the same character (backtick or `~`) as the one that opened it.
  - B11 also counts a heading line in Review that holds `verdict:`.
- Briefs that give a B8 to B11 reason (information for the human; from the 'briefs' scan of 76 briefs on BASE):
  - B10: T-016, T-018, T-022, T-023, T-025, T-029, T-036, T-049, T-066, T-071.
  - T-063: B10 and B11.
- Not verified:
  - GitHub behaviour in ## For the human (CODEOWNERS, rulesets, token scopes): not in scope; it is the human's to check.
  - The real command line was not run against the new rules; the unit tests and the probe call the exported functions.
- Process notes:
  - The first code commit was refused by the permission prompt three times. The human made it in session as ffd3927 from my staged files.
  - The negative-control hunks were taken with `git -C <your worktree path> diff HEAD -- scripts/merge-eligibility.mjs`, which uses HEAD rather than BASE.
  - In the first session, `git fetch origin` (at the main session's request) and one read-only `node -e` were run; neither is on the brief's command list.
- Human decision passed on by the main session (about H5b, not the code): Decided by human in session, 2026-12-04: "Q1 = yes"
- Follow-ups:
  - The B10 rule flags 10 existing briefs that use code fences next to review records, or HTML comments. The coordinator may want the template to avoid fences that hold level-2 lines, round headings or verdict lines, or to narrow B10 later.
  - FEATURE_MAP said "a to aa" after T-063 fix round 2 added test ab; this branch fixes it in passing.
