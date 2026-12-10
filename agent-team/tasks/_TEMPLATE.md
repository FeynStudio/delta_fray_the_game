# T-### [Short title]
Status: DRAFT | READY | IN PROGRESS | IN REVIEW | BLOCKED | DONE
Owner role: owner
Created: [date]
Verify feature: [render | input | movement | hits | turns | config | all]  (passed as --feature to every verify.sh run for this task)

## Goal
[One sentence: what changes for the user.]

## Context
[Original request or bug report, pasted as-is. Links. Relevant FEATURE_MAP entries.]

## Done when
- [ ] [Observable check 1, e.g. verify.sh --feature export passes on a double click]
- [ ] [Observable check 2]
- [ ] [Only if the task saves program output: name the kinds of text a saved line must not hold (a machine path, a user name, a process id, a temp-dir path), never single characters such as a slash or a backslash; text the program prints the same on every machine (its usage line, fixed error lines) is exempt and is saved unchanged]
- [ ] Before/after evidence saved; ./scripts/verify.sh and guards pass

## Out of scope
- [Things not to touch]
- [Only if the task adds, renames or removes a child_process call in scripts/ or tests/: the pinned call list in protected tests/child-process.test.js changes too and only the human edits it; name the exact list entry (file and function name) and put the human's edit in a "For the human (before an owner starts)" section of the brief]

## Commands the owner runs
Your session starts in the product's main checkout, and a `cd` does not carry over between your commands.
Run verify.sh in one command as `cd <your worktree path> && ./scripts/verify.sh ...`, and guards.sh as `cd <your worktree path> && ./scripts/guards.sh`. This `cd <your worktree path> && ` prefix is the only `cd` and the only `&&` allowed, and only in front of these two scripts.
Run git only as `git -C <your worktree path> <command>`; never put `cd` before git. Create or remove your own worktree with plain `git worktree add ../.worktrees/<product>/<name> ...` or `git worktree remove ../.worktrees/<product>/<name>` from the product folder, without `-C` and without a `cd`.
No pipe, no `;`, no redirection and no `echo`: verify.sh writes its own log, and any other output goes into an evidence file with the Write tool.
Give every other command with an absolute worktree path (for example `node --test <your worktree path>/tests/<name>.test.js`), and list each one below with the .claude/settings.json allow rule that covers it.
- [command]: rule `[allow rule]`

## Finish line
Done means ALL of:
- Every "Done when" item above is checked
- ./scripts/verify.sh T-### --feature [Verify feature] and guards pass on the task branch

## Allowed
- Work only on branch task/T-###-*; commit and push that branch

## Not allowed
- Merge, deploy, delete data, send anything outside the repo, add paid services
- Edit guards, CI, evals, settings, DESIGN.md or ROADMAP.md

## Stop rule
- Blocked by access, a missing dependency or a human decision: set Status: BLOCKED, write the exact need, and stop.
- verify.sh fails 3 times on the same error: stop and write what you tried.
- Hard stop after 2 review rounds.

## Decisions
(human answers only, one line each, also copied to agent-team/DECISIONS.md)
- Decided by human in session, YYYY-MM-DD: "[the human's answer, word for word]"

## Handoff
(owner fills in)

## Review
(reviewer fills in)