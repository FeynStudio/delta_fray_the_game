# T-### [Short title]
Status: DRAFT | READY | IN PROGRESS | IN REVIEW | BLOCKED | DONE
Owner role: owner
Created: [date]
Verify feature: [render | input | movement | hits | turns | config | all]  (passed as --feature to every verify.sh run for this task)

## Goal
[One sentence: what changes for the user.]

## Context
[Original request or bug report, pasted as-is. Links. Relevant FEATURE_MAP entries.]
[Cite FEATURE_MAP entries and code by name (entry title, function, constant), not by line number; any line number the brief still cites is re-read on origin/master just before Status is set to READY, and that commit is named next to it.]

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
Write every git command in the exact form its allow rule matches, for example `git -C <your worktree path> status --short` (the status rule needs an argument after status) and `git -C <your worktree path> push -u origin task/T-###-short-name` (the push rule needs -u); a form no rule matches asks for permission, which stops an unattended run.
Commit the real change before the first negative-control scratch edit, because the undo `git -C <your worktree path> checkout -- <file>` also drops an uncommitted real edit.
List an allowed command or tool for every scratch file the owner or a reviewer creates, copies or deletes; when no listed command does such a step, write BLOCKED, and never use `node --test` for an action that is not a test.
Commit the before outputs (the `--label before` folder and any other file the before run wrote) before the after run, and give the after run its own label such as `--label after`; no allow rule covers `mv`, so an evidence file is never renamed or moved, and a run that reuses a label overwrites that label's files.
- [command]: rule `[allow rule]`

## Finish line
Done means ALL of:
- Every "Done when" item above is checked
- ./scripts/verify.sh T-### --feature [Verify feature] and guards pass on the task branch

## Allowed
- Work only on branch task/T-###-*; commit and push that branch
- Add your handoff to ## Handoff: replace the line (owner fills in) if it is still there, keep every other line in that section, and add a later round below the earlier ones, so the main session's notes stay and the branch and bookkeeping copies of the brief do not conflict at merge

## Not allowed
- Merge, deploy, delete data, send anything outside the repo, add paid services
- Edit guards, CI, evals, settings, DESIGN.md or ROADMAP.md

## Stop rule
- A judgment call or open question that is not a hard stop: pick the most reversible option, record it as an Agent decision line (format under ## Decisions; owners put it in the handoff and the main session copies it into this brief), and continue. Agent decisions do not block auto-merge.
- A hard stop (credentials or accounts, money or pricing, deleting data, sending anything external, edits to protected or deny-listed files, changes to the DESIGN.md pillars, an unverified feedback line, anything that cannot be undone), missing access or a missing dependency: report BLOCKED with the exact need (the main session writes it under ## Decisions as an Open question for the human line and sets Status: BLOCKED), and stop.
- verify.sh fails 3 times on the same error: stop and write what you tried.
- Hard stop after 2 review rounds.

## Decisions
(one line each, also copied to agent-team/DECISIONS.md. Human lines hold only the human's own words, tagged as below. Agents write an Agent decision line, in the format below, for a judgment call or open question that is not a hard stop, and an Open question for the human line only for a hard stop (see ## Stop rule). Agents never write Human feedback or Human answer lines.)
- Decided by human in session, YYYY-MM-DD: "[the human's answer, word for word]"
- Approved to brief by human in session, YYYY-MM-DD: "[the human's answer, word for word, when it only approves writing this brief; not a build go-ahead]"
- Agent decision, YYYY-MM-DD: [choice]. Options: [the options considered]. Why: [the reason]. Undo: [how to reverse it].

## Handoff
(owner fills in)

## Review
(reviewer fills in)