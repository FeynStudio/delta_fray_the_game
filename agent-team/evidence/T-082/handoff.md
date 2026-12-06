- Status: BLOCKED
- What changed (staged, not committed):
  - scripts/merge-eligibility.mjs: record mode (--record, --head, checkRecord with S2, R1, S1, R2 to R8, Q1, Q2), checkBriefQuestions, the brief-only no-record reason, agent-team/reviews/ on the human-merge list, new USAGE.
  - tests/merge-eligibility.test.js: tests ar to ay added; only test q's three assertions changed (old -> new: line 164 parseArgs object gains `record: undefined, head: undefined`; line 173 `{ lines: ['ELIGIBLE'], code: 0 }` -> `{ lines: ['NOT ELIGIBLE', '- ' + NO_RECORD], code: 1 }`; lines 176-177 gain `'- ' + NO_RECORD` at the end).
  - agent-team/FEATURE_MAP.md: the "Merge eligibility check (T-063)" line rewritten in place (1 deleted, 1 added).
  - agent-team/evidence/T-082/: before.txt, before/, before-repro.txt, repro.probe.mjs, after-repro.txt, code-check.txt, unit-test.txt, this handoff.
- Evidence: before (BASE 40a4be8, verify before PASS with dirty no, N = 549 unit tests; merge-eligibility 43 pass; probe F1 to F3 ELIGIBLE code 0, F4 to F6 USAGE code 2, as the coordinator expected) -> after (no commit yet: merge-eligibility 51 pass 0 fail; probe F1 to F3 NOT ELIGIBLE with the no-record line, F4 ELIGIBLE, F5 and F6 exactly as Done-when 4; briefs scanned 82, flagged 54: B10 53, B6 7).
- Not verified: Done-when 6 (negative controls), 7 (featuremap-diff.txt), 8 (verify after, guards, scope.txt), because the code commit was refused and the controls must come after it.
- Follow-ups: none new.

BLOCKED: the commit was refused by the permission system.
Command: git -C <your worktree path> commit -m "T-082 record mode for the merge eligibility check"
Refusal text: Permission to use Bash with command git -C <your worktree path> commit -m "T-082 record mode for the merge eligibility check" has been denied.
