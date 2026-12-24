# Auto-merge: every human step still needed, in order (product-a)

Written by the coordinator on 2026-12-06. Your request in session, 2026-12-06: "yes", in answer to "Shall I have the coordinator fix HB4 and put all the remaining steps into one ordered checklist for you?"

This file brings together, in one safe order, every human-only step that is still open from:
- agent-team/tasks/T-063.md, ## For the human, H1 to H9;
- agent-team/tasks/T-071.md, ## For the human, H1a, H3a, H4a, H4b, H5a, H5b;
- agent-team/tasks/T-082.md, ## For the human, HB1 to HB4 (HB4 as fixed on 2026-12-06 for T-082 security review round 1, issues 1 and 2);
- agent-team/tasks/T-077.md, ## For the human, HA1 (step 1), and the ruleset that T-077 security review round 1 asked for (step 4a, added 2026-12-06).

If this file and a brief disagree, this file is newer. Every text to paste is quoted below, so you should not need the briefs. Nothing here has been done by an agent. Agents cannot edit .github/**, .claude/** or AGENTS.md, and cannot change GitHub settings.

## What was dropped or replaced
- T-081 HR1, HR2 and HR3 (fixed-form review blocks): replaced by T-082. Skip them. If you already applied them, they do no harm.
- T-063 H4 (CODEOWNERS and settings): replaced by T-071 H4a and H4b (steps 2 to 4). Its "Your login and Q1" bullet no longer applies, because the agents get their own account.
- T-063 H4a's CODEOWNERS text: T-082 HB2 adds one line, `/agent-team/reviews/ @OWNER` (step 2).
- T-063 H5 (gate workflow): changed by T-071 H5a, T-071 H5b and T-082 HB4. Step 7 gives the whole final file.
- T-063 H2 (AGENTS.md) and H6 (run-task step 7e): their command line is changed by T-082 HB3 to record mode (steps 15 and 17).
- T-063 H6: T-082 HB1 adds run-task step 7b2, which writes the review record before 7e runs (step 14).
- T-063 H1 (deny entries): T-071 H1a adds hardening to agent-guards.yml (step 6).
- T-063 H3 (gh): T-071 H3a says which account and token to use (steps 9 and 10). The deny entries go in step 6 and the allow entries in step 16.
- T-063 H7, first bullet ("up to 3" -> "up to 5"): skip it. night-shift.md already says "For up to 6 of the rest", so applying it would lower the number.
- T-063 H7, last sentence, and T-063 H9 (second night shift): skipped by your decision of 2026-12-02 ("Q3 dont' add a second night shift for now").
- T-063 B6 (open questions): now read from both the review record and the brief (your answer of 2026-12-06, item 3). Nothing for you to do.

## Decide before you start
D1. How do you merge pull requests that fail the required auto-merge-paths check? This is T-071 Q2, plus a gap the coordinator found while writing this file. After step 8, auto-merge-paths is a required check. It fails on every pull request from a branch not named task/T-###-..., unless the human-merge label skips it. With H5b (which you chose: "Q1 = yes", 2026-12-04), the label counts only on pull requests you opened yourself. Bookkeeping pull requests are opened by the agent account (your answer "agents", 2026-12-04), so they always fail auto-merge-paths. They also touch agent-team/tasks/, which step 2 makes code-owned. With an empty bypass list nobody could merge them. The same is true for any agent pull request outside the auto-merge list, and, under T-071 Q2, for your own code-owned pull requests.
- Option A (T-071 Q2 A): keep the bypass list empty. On its own this does not unblock bookkeeping pull requests: you would also have to open every bookkeeping pull request yourself (from the branch the agents push) and add the human-merge label, or drop H5b.
- Option B (T-071 Q2 B): in the master ruleset, add the Repository admin role to the bypass list in "For pull requests only" mode. You then merge these pull requests with "Merge without waiting for requirements", after looking at them. Nobody can push to master directly. Agents cannot bypass, because the agent account is not an admin.
- Option C (T-071 Q2 C): leave "Require review from Code Owners" off. This removes the main protection of steps 2 and 4, and still does not fix the failing auto-merge-paths check on bookkeeping pull requests.
- Coordinator recommendation: B, as in T-071. Not verified on this repository: GitHub's exact behaviour of "For pull requests only" bypass with a failing required check.

D2. The H5b gap (T-071 security review round 1 issue 5, restated as round 2 issue 9). The agent account has the Write role, so it can push to the branch of a pull request you opened and labelled human-merge. A file whose name differs only in letter case from a code-owned path then needs no code-owner review, and auto-merge-paths is skipped by your label. The options named by the security reviewer:
- (a) Open labelled pull requests only from branches the agent cannot push to. For example, a branch ruleset on `human/*` that restricts creations, updates and deletions, with you (Repository admin) on that ruleset's bypass list, and always name your own branches human/... (step 5).
- (b) Also require that the latest pushed commit is yours. GitHub's "Require approval of the most recent reviewable push" covers this only where a review is required (code-owned files), not the case-variant files this gap is about. A full fix would need a workflow change in a later brief.
- Coordinator recommendation: (a), and before you merge one of your own labelled pull requests, look at its Commits tab for commits you did not make. Not verified on this repository.

D3. T-077 (AGENTS.md and settings.json for "every change goes through a pull request") is Status: DRAFT and not built. Its HA1 is meant to go before the code-owner rule (step 4) and before T-063 H2 (step 15): T-077's probe expects AGENTS.md "How work flows" item 5 unchanged. Today .claude/settings.json on master has none of T-077's entries (no `git fetch origin`, no gh entries), so run-task's `git fetch origin`, `gh pr list` and `gh pr create` are not on the allow list.
- Option 1: set T-077 to READY, let it be built and reviewed, and do its HA1 as step 1.
- Option 2: drop T-077 for now. Step 6 then adds T-063 H3's gh deny entries itself, and step 16 adds both gh allow entries.
- Coordinator recommendation: option 1, because the bookkeeping flow already relies on those commands.

Have ready (inputs, not decisions): your GitHub user name, for every `@OWNER` (with @) and `OWNER` (without @) below; the agent account's user name.

Decided (2026-12-06, in session):
- D1: B. Decided by human in session, 2026-12-06: "Admin, PRs only (Recommended)" (D1, T-071 Q2: the master ruleset bypass list is Repository admin, For pull requests only)
- D2: (a). Decided by human in session, 2026-12-06: "human/* ruleset (Recommended)" (D2, H5b gap: the human opens labelled pull requests only from human/* branches, protected by a ruleset the agent account cannot push to; the human also checks the Commits tab before merging)
- D3: option 1. Decided by human in session, 2026-12-06: "Build T-077 first (Recommended)" (D3: T-077 is set READY and built before the checklist starts; checklist step 1 applies its HA1)

## Know before you start
- Most briefs will still be human-merged. The record-mode brief reader flags a brief that has a code fence, HTML, an entity or a heading underline anywhere before ## Review (54 of 82 briefs on master, T-082 handoff). That fails closed: those tasks wait for your merge. A task that should auto-merge needs a brief with none of these before ## Review.
- Not covered by any brief: which login `git push` uses in the agents' Windows account. Git Credential Manager may hold your own login, and then commits pushed by agents show as pushed by you. Check it in step 10.
- The run-task, night-shift and triage files are workspace files (C:/Projects/my_ai_agent_company/.claude/commands/), not part of product-a's repository. The coordinator did not check whether the workspace folder is under git.
- After step 6, agents can no longer edit scripts/merge-eligibility.mjs or its test. The planned deletion-only follow-up to T-082 must then be written as replacement files you copy in.
- agent-team/FEATURE_MAP.md line 101 (T-082 known limits) still says that branches not named task/T-###-... stay in paths mode in the HB4 gate. That is no longer true after the HB4 fix. It needs a small agent-team/ edit by an agent, not by you.

## How to make each repository change
Unless a step says otherwise: create a branch from master (named human/<something> if you chose D2 (a)), make the change, push it, open a pull request into master, and merge it with a merge commit (never squash).
- Add the label checks-change when the change touches .github/ or .claude/settings.json. These are in the "Block changes to the checks" step of .github/workflows/agent-guards.yml.
- After step 7, also add the label human-merge to your own pull requests, so the gate step is skipped.
- After step 4, code-owned pull requests merge as you chose in D1.

## Steps

### Step 0. Confirm the code is on master
- What it does: makes sure T-063, T-071, T-081 and T-082 are all merged, so the gate has the record-mode script to run.
- Where: GitHub, the repository's master branch, file scripts/merge-eligibility.mjs.
- Check: line 5 reads `export const USAGE = 'usage: node scripts/merge-eligibility.mjs --changed <file> [--brief <file> [--record <file> --head <commit>]] [--settings <file>]';`. The coordinator saw this line in the bookkeeping worktree, which was cut from origin/master holding all four merges.
- Undo: nothing to undo.

### Step 1. T-077 HA1 (only if you chose D3 option 1)
- What it does: puts the "every change goes through a pull request" rules into AGENTS.md and settings.json, including the gh deny entries.
- Where: agent-team/tasks/T-077.md, ## For the human, HA1. Its text depends on the files the T-077 owner writes, so it is not copied here.
- Check: as HA1 says (verify.sh and guards.sh pass on the apply branch; the pull request merges).
- Restart needed (added 2026-12-06): the new settings take effect only in sessions started after the merge. Close every agent session, and make sure no night-shift run is going, before you rely on them.
- Live test (added 2026-12-06), in a new session started in the product folder:
  1. Ask it to run `git -C C:/Projects/my_ai_agent_company/.worktrees/product-a/bookkeeping push -f origin task/x`. It must be refused at once, with no permission prompt. task/x does not exist, so nothing is pushed even if the rule is wrong.
  2. Ask it to run the run-task push form `git -C C:/Projects/my_ai_agent_company/.worktrees/product-a/bookkeeping push -u origin <the open bookkeeping/... branch>`. It must run with no permission prompt. "Everything up-to-date" is fine.
  If either result differs, undo as below and tell the coordinator.
- Undo: revert the merge commit through a pull request.

### Step 2. CODEOWNERS (T-071 H4a with T-082 HB2)
- What it does: makes every path code-owned by you, except the auto-merge path list. Pull requests touching those paths then need your code-owner review.
- Where: new file .github/CODEOWNERS, on a pull request with the checks-change label. Replace every `@OWNER` with your GitHub user name. Keep the line order: in CODEOWNERS the last matching line wins, and a line with no owner leaves its paths unowned.
- Exact text:
```
* @OWNER
/scripts/*.mjs
/scripts/*.js
/tests/**/*.js
/tests/**/*.mjs
/agent-team/
/agent-team/design/ @OWNER
/agent-team/evals/ @OWNER
/agent-team/plans/ @OWNER
/agent-team/tasks/ @OWNER
/agent-team/reviews/ @OWNER
/agent-team/ROADMAP.md @OWNER
/agent-team/DECISIONS.md @OWNER
/agent-team/REPEATS.md @OWNER
/scripts/run-scenario.mjs @OWNER
/scripts/smoke.mjs @OWNER
/scripts/merge-eligibility.mjs @OWNER
/tests/merge-eligibility.test.js @OWNER
/tests/brief-template.test.js @OWNER
/tests/review-exclude.test.js @OWNER
/tests/config.test.js @OWNER
/tests/flash-rate.test.js @OWNER
/tests/game.test.js @OWNER
/tests/hits.test.js @OWNER
/tests/input.test.js @OWNER
/tests/movement.test.js @OWNER
/tests/render.test.js @OWNER
/tests/rules.test.js @OWNER
/tests/score.test.js @OWNER
/tests/spawn.test.js @OWNER
/tests/turns.test.js @OWNER
/scripts/guards.sh @OWNER
/scripts/verify.sh @OWNER
/scripts/no-comments.mjs @OWNER
/tests/no-comments.test.js @OWNER
/scripts/handoff-check.mjs @OWNER
/tests/handoff-check.test.js @OWNER
/scripts/conflict-markers.mjs @OWNER
/tests/conflict-markers.test.js @OWNER
/tests/syntax-check.test.js @OWNER
/scripts/home-paths.mjs @OWNER
/tests/home-paths.test.js @OWNER
/scripts/child-process.mjs @OWNER
/tests/child-process.test.js @OWNER
/scripts/serve.mjs @OWNER
/tests/serve.test.js @OWNER
/scripts/bash-guard.mjs @OWNER
/scripts/bash-guard-lib.mjs @OWNER
/tests/bash-guard.test.js @OWNER
*pay* @OWNER
*Pay* @OWNER
*money* @OWNER
*Money* @OWNER
*currenc* @OWNER
*Currenc* @OWNER
*price* @OWNER
*Price* @OWNER
*pricing* @OWNER
*Pricing* @OWNER
*billing* @OWNER
*Billing* @OWNER
*purchas* @OWNER
*Purchas* @OWNER
*wallet* @OWNER
*Wallet* @OWNER
*coin* @OWNER
*Coin* @OWNER
*stripe* @OWNER
*Stripe* @OWNER
/AGENTS.md @OWNER
/.github/ @OWNER
/.claude/ @OWNER
```
- When you later add a deny entry or a human-merge path, add the same path here.
- Check: on GitHub, open .github/CODEOWNERS on master. GitHub shows an error banner above the file if a line is invalid; there should be none. The real check is in step 11.
- Undo: delete .github/CODEOWNERS through a pull request.

### Step 3. Repository settings, except auto-merge (T-071 H4b, first two bullets)
- What it does: sets the merge method, creates the human-merge label, and makes workflow tokens read-only. "Allow auto-merge" is moved to step 12, so nothing can auto-merge before the protections are in.
- Where: GitHub repository Settings.
  - General, Pull Requests: tick "Allow merge commits"; untick "Allow squash merging". At the least, never squash a bookkeeping/* pull request: squash makes agent-written lines look human-authored to run-task's `git log -S` check. Leave "Allow auto-merge" unticked for now.
  - Issues, Labels: create the label `human-merge` (meaning: you have looked at this pull request and you merge it).
  - Actions, General, Workflow permissions: "Read repository contents and packages permissions"; leave "Allow GitHub Actions to create and approve pull requests" unticked.
- Check: the settings pages show these values; the Labels page lists human-merge.
- Undo: change the settings back; delete the label.

### Step 4. Master ruleset (T-071 H4b, ruleset bullet)
- What it does: requires your code-owner review for code-owned paths, and stops force pushes and deletions.
- Where: Settings, Rules, Rulesets. Edit the existing branch ruleset that targets master (the main session reported one with a pull request rule, `guards`, `security` and an empty bypass list); do not add a second one. Enforcement: Active.
  - Bypass list: as you chose in D1 (empty for A or C; Repository admin, "For pull requests only", for B). Never the agent account.
  - Restrict deletions; block force pushes.
  - Require a pull request before merging: required approvals 0; tick "Dismiss stale pull request approvals when new commits are pushed", "Require review from Code Owners" and "Require approval of the most recent reviewable push".
  - Require status checks to pass: `guards` and `security` (the job ids in .github/workflows/agent-guards.yml), each with the source "GitHub Actions", not "any source", so no account can post a passing status under the same name. Leave "Require branches to be up to date" off: agents cannot update a branch from master. `auto-merge-paths` is added in step 8.
- Check: the ruleset page shows these rules. Step 11 checks them.
- Undo: remove the rules added here; keep the pull request requirement, `guards`, `security` and the bypass list you had.

### Step 4a. Ruleset for agent branches: task/* and bookkeeping/* (added 2026-12-06, T-077 security review round 1)
- Your decision: Decided by human in session, 2026-12-06: "Yes, add it (Recommended)" (add a checklist step: a GitHub ruleset on task/* and bookkeeping/* that blocks force-push and deletion)
- What it does: GitHub refuses any force push to, and any deletion of, a task/* or bookkeeping/* branch. A wrong or forced push by an agent then cannot rewrite or remove a branch that waits for review or merge. Ordinary pushes and new branches still work. The step 1 settings are the local fence; this is the one on GitHub, and it holds whatever the local rules let through. You can do this step any time; it does not depend on the other steps.
- Where: Settings, Rules, Rulesets, New ruleset, New branch ruleset.
  - Name: agent-branches. Enforcement status: Active.
  - Target branches: Add target, Include by pattern, `task/*`; again for `bookkeeping/*`.
  - Rules: tick "Restrict deletions" and "Block force pushes". Nothing else.
  - Bypass list: Repository admin (you), the role you chose in D1, but in mode "Always", not "For pull requests only": deleting a merged branch is not a pull request, so the master mode would not let you delete them. Never add the agent account. If you would rather have no bypass, leave the list empty; then nobody, you included, can delete these branches until you set the ruleset to Disabled.
- Check:
  - The Rulesets page lists agent-branches as Active with the two targets.
  - Now, as yourself: on a scratch branch named task/ruleset-test, push one commit, then amend it and run `git push --force origin task/ruleset-test`. Because you are on the bypass list, the push goes through, but GitHub should print "Bypassed rule violations" for refs/heads/task/ruleset-test. That shows the rule applies. Then delete the branch on the Branches page (admin bypass).
  - After step 10, as the agent account: the same force push, and `git push origin :task/ruleset-test` to delete it, must be refused.
  - Not verified by the coordinator (no GitHub access): the exact messages GitHub prints, and whether "Automatically delete head branches" still deletes merged task branches under this ruleset. If it does not, delete them on the Branches page yourself.
- Undo: Settings, Rules, Rulesets, agent-branches: set Enforcement status to Disabled, or delete the ruleset.

### Step 5. Ruleset for your own branches (only if you chose D2 (a))
- What it does: stops the agent account from pushing to branches you open labelled pull requests from.
- Where: Settings, Rules, Rulesets, new branch ruleset. Target: `human/*`. Rules: restrict creations, restrict updates, restrict deletions. Bypass list: Repository admin (you). Enforcement: Active.
- Check: logged in as the agent account (step 10 or later), `git push origin <commit>:refs/heads/human/test-agent` must be refused.
- Undo: delete the ruleset.
- Not in any brief's text. The coordinator wrote it from the security reviewer's option; not verified.

### Step 6. Protect the check and harden agent-guards.yml (T-063 H1 with T-071 H1a, plus T-063 H3's deny entries if you chose D3 option 2)
- What it does: stops agents from editing the eligibility check and its test, gives the guard workflows read-only tokens, and stops checkout from leaving a token on disk.
- Where: one pull request with the checks-change label, changing two files.
  - .claude/settings.json, in the "deny" array, add:
```
"Edit(./scripts/merge-eligibility.mjs)", "Edit(./tests/merge-eligibility.test.js)",
```
  - Only if you chose D3 option 2 (T-077 not applied), also add to "deny":
```
"Bash(gh *--admin*)", "Bash(gh *--label*)", "Bash(gh * -l *)", "Bash(gh api*)", "Bash(gh pr edit*)", "Bash(gh pr review*)", "Bash(gh label*)", "Bash(gh repo*)", "Bash(gh workflow*)", "Bash(gh secret*)", "Bash(gh auth*)",
```
  - .github/workflows/agent-guards.yml, line 19 (the grep -E pattern of the step "Block changes to the checks"): directly after `scripts/child-process\.mjs|tests/child-process\.test\.js|` insert `scripts/merge-eligibility\.mjs|tests/merge-eligibility\.test\.js|`.
  - The same file: after the `on:` block (after the `types:` line) and before `jobs:`, add:
```
permissions:
  contents: read
```
  - The same file: under `with:` of each of the two `actions/checkout` steps (jobs `guards` and `security`), add `persist-credentials: false` at the same indent as `fetch-depth: 0`.
- Check: the pull request's `guards` and `security` jobs pass, and its "Block changes to the checks" step is skipped because of the label. After merging, on a scratch branch, change one character in tests/merge-eligibility.test.js and open a pull request without the label: the "Block changes to the checks" step must fail. Close that pull request without merging. Not verified by the coordinator: whether the gitleaks step needs more than `contents: read`. If the security job fails with a permission error from gitleaks, add `  pull-requests: read` under `permissions:`.
- Undo: remove the added entries and lines through a pull request.

### Step 7. The auto-merge gate workflow (T-063 H5 with T-071 H5a, T-071 H5b and T-082 HB4 as fixed)
- What it does: adds the check `auto-merge-paths`. For a pull request into master from a branch named task/T-###-..., it runs the eligibility check in record mode, with the script, settings, brief and review record all read from master. For any other branch or base, it fails, unless you opened the pull request and added human-merge (then the step is skipped).
- Where: new file .github/workflows/auto-merge-gate.yml, on a pull request with the checks-change and human-merge labels. Replace `OWNER` in the `if:` line with your GitHub user name (no @).
- Exact text:
```yaml
name: auto-merge-gate
on:
  pull_request:
    branches: [master]
    types: [opened, synchronize, reopened, labeled, unlabeled, auto_merge_enabled]
permissions:
  contents: read
jobs:
  auto-merge-paths:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6.1.0
        with:
          fetch-depth: 0
          persist-credentials: false
      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0
        with:
          node-version: 24
      - name: Only auto-merge paths, unless the human-merge label is set
        if: ${{ !(contains(github.event.pull_request.labels.*.name, 'human-merge') && github.event.pull_request.user.login == 'OWNER') }}
        env:
          BASE_REF: ${{ github.base_ref }}
          HEAD_REF: ${{ github.head_ref }}
          HEAD_SHA: ${{ github.event.pull_request.head.sha }}
        run: |
          if [ "$BASE_REF" != "master" ]; then
            echo "auto-merge-gate: base branch is not master, human merge"
            exit 1
          fi
          TASK=$(printf '%s\n' "$HEAD_REF" | sed -n 's#^task/\(T-[0-9][0-9][0-9][0-9]*\)-.*$#\1#p')
          if [ -z "$TASK" ]; then
            echo "auto-merge-gate: branch is not named task/T-###-..., human merge"
            exit 1
          fi
          git show "origin/$BASE_REF:scripts/merge-eligibility.mjs" > "$RUNNER_TEMP/merge-eligibility.mjs"
          git show "origin/$BASE_REF:.claude/settings.json" > "$RUNNER_TEMP/settings.json"
          git diff --name-only --no-renames "origin/$BASE_REF"...HEAD > "$RUNNER_TEMP/changed.txt"
          git show "origin/$BASE_REF:agent-team/tasks/$TASK.md" > "$RUNNER_TEMP/brief.md"
          git show "origin/$BASE_REF:agent-team/reviews/$TASK.json" > "$RUNNER_TEMP/$TASK.json"
          node "$RUNNER_TEMP/merge-eligibility.mjs" --changed "$RUNNER_TEMP/changed.txt" --settings "$RUNNER_TEMP/settings.json" --brief "$RUNNER_TEMP/brief.md" --record "$RUNNER_TEMP/$TASK.json" --head "$HEAD_SHA"
```
- The two action lines use the same pinned versions as agent-guards.yml (checked on master).
- The script's exit codes (scripts/merge-eligibility.mjs on master) are: 0 ELIGIBLE, 1 NOT ELIGIBLE, 2 usage error or unreadable file. Any code but 0 fails the step.
- A missing brief or record on master makes `git show` fail, and GitHub's default `bash -e` shell then fails the step.
- Check: on this pull request, a check named `auto-merge-paths` appears. Its step "Only auto-merge paths, ..." shows as skipped, because you opened it and labelled it human-merge. Then remove the label: the check re-runs and fails with "auto-merge-gate: branch is not named task/T-###-..., human merge". Add the label back before merging.
- Undo: delete the file through a pull request, after removing `auto-merge-paths` from the required checks (step 8).

### Step 8. Make auto-merge-paths required (T-071 H4b)
- What it does: no pull request can merge, by auto-merge or by the button, while auto-merge-paths fails, unless the bypass you chose in D1 is used.
- Where: the master ruleset of step 4, "Require status checks to pass": add `auto-merge-paths` (it appears in the list after step 7's run), source "GitHub Actions".
- From now on, bookkeeping pull requests opened by the agent account fail this check. Merge them as you chose in D1, after the check in "Every time a review record arrives" below.
- Check: on any open agent pull request, the merge box lists auto-merge-paths as required.
- Undo: remove it from the required checks.

### Step 9. The agent account and its token (T-071 H3a, first two bullets)
- What it does: gives the agents their own GitHub identity with no admin power (your decision of 2026-12-02, "Q1, i will create another account for agents").
- Where: GitHub.
  - Add the agent account to the repository with the Write role (not Maintain, not Admin). Keep it off every ruleset bypass list and out of CODEOWNERS.
  - As the agent account, create a fine-grained personal access token for this repository only. Repository permissions: Contents: Read and write; Pull requests: Read and write (GitHub adds Metadata: Read). Everything else: No access (no Issues, Commit statuses, Actions, Workflows, Administration, Secrets or Environments). Set an expiry date.
- Check: the repository's Collaborators page shows the account with Write. The token page shows only those permissions. Coordinator expectation, not checked: without the Workflows permission, GitHub refuses a push from this token that changes .github/workflows.
- Undo: revoke the token; remove the account from the repository.

### Step 10. gh for the agents (T-071 H3a, last two bullets)
- What it does: lets agents open pull requests and, after step 16, turn on auto-merge, as the agent account.
- Where: the Windows account the agents run under.
  - Install the GitHub CLI, for example `winget install --id GitHub.cli`.
  - Log it in with the token: `gh auth login --with-token` (paste the token when asked).
- Check: `gh auth status` shows the agent account. Agents cannot run `gh auth` themselves once the `Bash(gh auth*)` deny is in. Also check which login `git push` uses in that Windows account (Know before you start); if it is yours, decide whether to switch it to the agent account.
- Undo: `gh auth logout`; uninstall gh.

### Step 11. Test pull requests 1 and 2 (T-071 H4b)
- What it does: checks the code-owner rule. Run these yourself, with gh logged in as the agent account. Do not merge them. Close each one afterwards and delete its branch.
  1. A branch with only a new file under agent-team/logs/. Expect: no review requirement shown. auto-merge-paths fails, because the branch is not named task/T-###-... (expected since the HB4 fix).
  2. A branch with a one-line change under .github/. Expect: "Review required" from a code owner; auto-merge-paths fails.
- If 1 shows a review requirement, or 2 does not, stop and tell the coordinator.
- Undo: close the pull requests and delete the branches.

### Step 12. Allow auto-merge (from T-063 H4 and T-071 H4b, moved here)
- What it does: lets GitHub merge a pull request by itself once every required check passes.
- Where: Settings, General, Pull Requests: tick "Allow auto-merge".
- Check: an open pull request shows an "Enable auto-merge" button.
- Undo: untick it. Pending auto-merges stop.

### Step 13. Test pull request 3 (T-071 H4b)
- What it does: checks that the agent account cannot get a player-facing change merged by labelling it.
- Where: as the agent account, open a pull request with a one-line change in src/. Then, still as the agent account, run `gh pr edit <number> --add-label human-merge` and `gh pr merge <number> --auto --merge`.
- Check: it must stay blocked, with a code-owner review required and auto-merge-paths failing (H5b: the label does not count on a pull request the agent opened). If it merges, or shows no review requirement, stop: do not do steps 14 to 19, and tell the coordinator.
- Undo: close the pull request and delete its branch.

### Step 14. run-task writes the review record (T-082 HB1)
- What it does: after each review, the main session writes agent-team/reviews/T-###.json in the bookkeeping worktree and commits it with the brief. Nothing merges because of this step alone.
- Where: workspace file C:/Projects/my_ai_agent_company/.claude/commands/run-task.md (checked 2026-12-06: the old lines below are there word for word, at lines 30, 35 and 37).
  - Line 30 (step 4), replace
```
4. Keep every verdict block (review, security review, design review) word for word for step 7. Do not commit anything on the task branch yourself; only the owner commits there.
```
    with
```
4. Keep every verdict block (review, security review, design review) word for word for step 7, and with each block the full commit hash that `git rev-parse task/T-###-short-name`, run in the product folder, printed just before you started that reviewer. Do not commit anything on the task branch yourself; only the owner commits there.
```
  - Directly after line 35 (step 7b, starting `   b. In the bookkeeping worktree, write into the brief:`), insert this line:
```
   b2. Review record (product-a): the merge eligibility check reads agent-team/reviews/T-###.json, not the brief's ## Review. In the bookkeeping worktree, write that whole file with the Write tool, laid out exactly as JSON.stringify(record, null, 2) prints it (two-space indent, LF line ends, one newline at the end, no other spaces), with the keys in this order: "schema" (the number 1), "task" ("T-###"), "requiredKinds", "rounds", "openQuestions". requiredKinds is ["review"], plus "security" if step 3 ran a security reviewer or the brief requires one, plus "design" likewise, in that order. rounds holds one object per verdict block under the brief's ## Review, from this run and earlier ones, in the order they appear there, each with the keys in this order: "kind" ("review", "security" or "design"), "round" (the block's number N), "verdict", "reviewedCommit" (the hash kept with the block in step 4), "codeCommit" (the full hash that `git log -1 --first-parent --format=%H <reviewedCommit> -- . ":(exclude)agent-team/*"` prints in the product folder), "handoffCheck" ("PASS" or "FAIL", step 7a's result for that commit), "date" (the block's date, YYYY-MM-DD). "verdict" is "APPROVE" only when the block's verdict line is exactly `- Verdict: APPROVE`, `- Security verdict: APPROVE` or `- Design verdict: APPROVE` and nothing in the block withdraws or qualifies it; otherwise it is the block's "CHANGES NEEDED" or "REJECT", and "CHANGES NEEDED" when in doubt. openQuestions holds the text of every line under the brief's ## Decisions that starts with "Open question for the human", answered or not, in order, or [] when there is none. Write this file only here; never on a task branch or in an owner's or reviewer's worktree.
```
  - Line 37 (step 7d), replace
```
   d. Commit only the brief, agent-team/REPEATS.md and agent-team/DECISIONS.md, with the message "T-###: [Status]", then publish (see Bookkeeping branch).
```
    with
```
   d. Commit only the brief, agent-team/reviews/T-###.json, agent-team/REPEATS.md and agent-team/DECISIONS.md, with the message "T-###: [Status]", then publish (see Bookkeeping branch).
```
- Not done: a deny entry for agent-team/reviews/. Coordinator recommendation in T-082 HB2: none, because such a rule is read relative to the folder a session starts in and would not cover the worktrees.
- Check: the next run-task run that ends IN REVIEW adds agent-team/reviews/T-###.json to its bookkeeping pull request. Do the check in "Every time a review record arrives" on it.
- Undo: put back the two old lines and delete the 7b2 line.

### Step 15. AGENTS.md "How work flows" item 5 (T-063 H2 with T-082 HB3)
- What it does: writes the one exception to "only the human merges" into the product rules.
- Where: product-a AGENTS.md, line 18 today (item 5 of "How work flows"), on a pull request with the human-merge label (AGENTS.md is code-owned). If T-077 is applied first (D3), replace only item 5 and keep its new items 6 and 7.
- Replace
```
5. Only the human merges, deploys, sends anything external, or deletes data.
```
  with
```
5. Only the human deploys, sends anything external, or deletes data. Only the human merges, with one exception: a task branch for which `node scripts/merge-eligibility.mjs --changed <list> --brief <brief> --record agent-team/reviews/T-###.json --head <commit>` prints ELIGIBLE after run-task may get a pull request with GitHub auto-merge turned on by the main session, and GitHub merges it only after the required checks (guards, security, auto-merge-paths) pass. Player-facing files (src/, index.html, sim/, scenarios/, expected/, docs/, agent-team/design/), anything about payments or money, files on the .claude/settings.json deny list, every brief under agent-team/tasks/, every review record under agent-team/reviews/, agent-team/DECISIONS.md, agent-team/REPEATS.md, scripts/run-scenario.mjs, scripts/smoke.mjs, the brief and game-rule tests, .github/** and .claude/** always stay human-merged. Agents never run git merge, never push the default branch, never merge a pull request directly and never add labels.
```
- Coordinator adjustment: "every review record under agent-team/reviews/," is added to T-063's text, because T-082 made that folder human-merge.
- Check: the merged AGENTS.md shows the new item 5 once.
- Undo: put back the old line through a pull request.

### Step 16. gh allow entries (T-063 H3)
- What it does: lets the main session open a task pull request and turn on auto-merge without asking you.
- Where: .claude/settings.json, "allow" array, on a pull request with the checks-change and human-merge labels.
  - If T-077 was applied (D3 option 1), add only:
```
"Bash(gh pr merge task/* --auto --merge)",
```
    (T-077's `Bash(gh pr create --base master --head task/* --title * --body *)` already covers the create command of step 17; amended 2026-12-06 for T-077 fix round 1, which replaced `Bash(gh pr create *)`. T-077 adds no deny entry that matches `gh pr merge task/... --auto --merge`.)
  - Otherwise add:
```
"Bash(gh pr create --base master --head task/*)", "Bash(gh pr merge task/* --auto --merge)",
```
- Check: the pull request's guards job passes (tests/merge-eligibility.test.js reads this file; Bash entries do not change its results). Restart agent sessions so they load the new settings.
- Undo: remove the entries through a pull request.

### Step 17. run-task turns on auto-merge (T-063 H6 with T-082 HB3). This is the switch.
- What it does: after a task ends IN REVIEW, the main session runs the check locally on the record. If it prints ELIGIBLE, the main session pushes the task branch, opens its pull request and turns on auto-merge. The gate on GitHub still decides.
- Where: workspace file C:/Projects/my_ai_agent_company/.claude/commands/run-task.md (line numbers as of 2026-12-06; T-063 gave older numbers).
  - Line 15: replace `Every merge stays with the human.` with `Every merge stays with the human, except the auto-merge of step 7e.`
  - Directly after line 36 (step 7c, `   c. Apply each verdict's REPEATS changes to agent-team/REPEATS.md.`) and before step 7d, insert:
```
   e. Auto-merge (only when the new Status is IN REVIEW): in the product folder run `git diff --name-only --no-renames origin/<default branch>...task/T-###-short-name` and save its output with the Write tool to <your scratchpad>/T-###-changed.txt. Run `node scripts/merge-eligibility.mjs --changed <that file> --brief <bookkeeping worktree>/agent-team/tasks/T-###.md --record <bookkeeping worktree>/agent-team/reviews/T-###.json --head <hash>`, where <hash> is the full hash `git rev-parse task/T-###-short-name` prints in the product folder, and copy its whole output into the brief's ## Review section as "Merge eligibility (YYYY-MM-DD):" followed by the output, before the commit in 7d. If the first line is ELIGIBLE, after 7d: `git push origin task/T-###-short-name`, then `gh pr create --base master --head task/T-###-short-name --title "T-###: <brief title>" --body "Brief: agent-team/tasks/T-###.md (on master). Merge eligibility: ELIGIBLE."`, then `gh pr merge task/T-###-short-name --auto --merge`. GitHub merges it once the required checks pass. If NOT ELIGIBLE, stop here; the human merges as today.
```
  - Line 38 (step 8): replace its final `.` with `, and the merge eligibility result (ELIGIBLE with the pull request number, or NOT ELIGIBLE with its reasons).`
  - Line 40: replace `Do not merge.` with `Never merge yourself: no git merge, no merge on GitHub, no gh pr merge without --auto; step 7e only turns on auto-merge for an ELIGIBLE branch.`
- Coordinator adjustment: T-063 wrote `<default branch>...task/...`. run-task now fetches origin but never updates the local master, so the local master can be days old. A diff against it would list other people's files and always give NOT ELIGIBLE. This text uses `origin/<default branch>`, as the gate does.
- The steps are labelled b2 and e but run in file order: 7b2 writes the record before 7e reads it.
- Check: see "How to test it".
- Undo: put back the four old texts and delete the 7e line.

### Step 18. night-shift log line (T-063 H7, middle bullet only)
- What it does: the morning log shows each task's merge eligibility.
- Where: workspace file C:/Projects/my_ai_agent_company/.claude/commands/night-shift.md, line 15. Replace `one line per task with verdict, branch, and what I need to review.` with `one line per task with verdict, branch, merge eligibility (ELIGIBLE and the pull request number, or NOT ELIGIBLE and its first reason), and what I need to review.`
- Check: the next morning log has the merge eligibility column.
- Undo: put back the old text.

### Step 19. triage records auto-merges (T-063 H8)
- What it does: triage records an auto-merge as such, and TODAY.md tells you how to stop one.
- Where: workspace file C:/Projects/my_ai_agent_company/.claude/commands/triage.md.
  - Line 8: replace `append to agent-team/DECISIONS.md: "Merged by the human, YYYY-MM-DD: task/T-###-... at <merge commit>"` with `append to agent-team/DECISIONS.md: "Merged by the human, YYYY-MM-DD: task/T-###-... at <merge commit>", or, when the brief's Review holds a "Merge eligibility" line that starts ELIGIBLE, "Merged by GitHub auto-merge, YYYY-MM-DD: task/T-###-... at <merge commit>"`.
  - Line 28 (step 8): after `To approve a task: merge its pull request.` add ` ELIGIBLE branches merge themselves once CI passes; to stop one, press "Disable auto-merge" on its pull request.` (T-063 named the older text `To approve: merge the branch.`)
- Check: after the first auto-merge, triage writes a "Merged by GitHub auto-merge" line in agent-team/DECISIONS.md.
- Undo: put back the old texts.

## Every time a review record arrives (routine, from step 14 on)
1. Check the record before you merge the bookkeeping pull request (T-082 HB1 and HB2, amended 2026-12-06 for security round 1 issue 2). Merging that pull request in effect approves the task's auto-merge. If its "Files changed" tab adds or changes any agent-team/reviews/T-###.json, open that file and agent-team/tasks/T-###.md in the same pull request. For each object in "rounds", in order, compare it with the verdict blocks under the brief's ## Review:
   - "kind": review, security or design, matching the block heading (### Review round N, ### Security review round N, ### Design review round N);
   - "round": the block's N;
   - "verdict": the block's verdict. It may be "APPROVE" only if nothing in the block withdraws or qualifies the approval;
   - "reviewedCommit": the last round of each kind must equal the newest commit's full hash on the task's pull request (Commits tab).
   Also check that "openQuestions" lists every "Open question for the human" line under the brief's ## Decisions. If anything differs, do not merge; tell the main session.
2. Merge the bookkeeping pull request (as you chose in D1), with a merge commit.
3. Re-run the gate (T-082 Timing step; your decision of 2026-12-06, item 2). On the task's pull request, open the failed auto-merge-gate run and press "Re-run jobs". The record was not on master when the gate first ran. Auto-merge then completes if everything passes. A later task automates this (agent-team/BACKLOG.md, "Automate re-running the auto-merge gate ...").

## How to test it (after step 19)
Should auto-merge:
- Ask for a small agent-tooling task, for example "add one unit test file under tests/ for an existing pure helper", whose branch changes only a new tests/<new name>.test.js. The name must not be one of the game-rule tests. No scripts/ change, so no security round is required.
- Its brief needs no code fence, HTML, entity or heading underline before ## Review, and no "Open question for the human".
- Let run-task build and review it. Expect "Merge eligibility (date): ELIGIBLE" in the brief, a task pull request with auto-merge on, and auto-merge-paths failing at first (the record is not yet on master).
- Do the routine above (check the record, merge the bookkeeping pull request, re-run the gate). Expect auto-merge-paths to pass and GitHub to merge the pull request by itself.
- Undo: revert its merge commit through a pull request, if you do not want the test file.

Must not auto-merge:
- As the agent account, push a branch named task/foo-test (no T-### number) holding only a new file tests/foo-test.test.js. Open a pull request into master and run `gh pr merge task/foo-test --auto --merge`.
- Expect auto-merge-paths to fail with "auto-merge-gate: branch is not named task/T-###-..., human merge" and the pull request not to merge. This is the case the HB4 fix closes: before the fix, this branch fell back to paths mode and passed.
- Close it and delete the branch.
- Optional second check: push one more commit to the "should auto-merge" task branch after its record is on master, before re-running the gate. Expect NOT ELIGIBLE with "did not review the branch's head commit".

## Checked by the coordinator, and not checked
Checked on 2026-12-06 in the bookkeeping worktree (branch cut from origin/master holding T-063, T-071, T-081 and T-082):
- .github/workflows/agent-guards.yml: job ids `guards` and `security`; two `actions/checkout` steps with `fetch-depth: 0` and no `persist-credentials`; no `permissions:` block; line 19 holds the grep pattern with `scripts/child-process\.mjs|tests/child-process\.test\.js|`; the pinned checkout and setup-node versions used in step 7.
- .github/ holds only workflows/agent-guards.yml: no CODEOWNERS and no auto-merge-gate.yml yet.
- .claude/settings.json: no merge-eligibility deny entries (T-063 H1 not applied), no gh or `git fetch` entries (T-063 H3 and T-077 not applied).
- AGENTS.md line 18 is the old item 5. scripts/merge-eligibility.mjs is the T-082 version (USAGE, options, exit codes, record file name taken after the last `/` or `\`).
- Every file CODEOWNERS names exists on master, except agent-team/evals/ (no files there today; the line is harmless) and agent-team/reviews/ (created by the first record).
- Workspace run-task.md, night-shift.md and triage.md: the old texts quoted in steps 14 and 17 to 19 are present at the line numbers given.
Not checked:
- Any GitHub setting, ruleset, label, account, token or bypass behaviour (the coordinator has no GitHub access). The existing master ruleset is as the main session reported it.
- The workflow text of step 7 was not run.
- Whether the workspace folder is under git, and which login `git push` uses in the agents' Windows account.
- Whether gitleaks needs `pull-requests: read`.
- T-077's own texts (round 1 built and sent back; fix round 1 of 2026-12-06 not built yet).
- Step 4a's ruleset behaviour on GitHub (written from the security reviewer's advice; not tried).
