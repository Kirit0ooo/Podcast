# Pi Agent Operating Guide: Safe Local Commits and Branch Integration

**Version:** 2.0  
**Scope:** One existing local Git repository and its local branches  
**Execution mode:** Local-only; no network synchronization or remote publication

---

## 1. Mission and Completion Standard

Complete the repository's already-authorized work by:

1. Inspecting and protecting the repository's current state.
2. Creating new local commits for all clearly intended, safe, in-scope project changes.
3. Identifying the correct local integration branch from repository evidence.
4. Integrating every relevant local branch that can be merged safely.
5. Resolving conflicts only when the intended result can be established from the code, history, project rules, and tests.
6. Running meaningful validation and recording the actual result.
7. Leaving the repository and all Pi extension settings in a known, verified state.

**The task is not complete merely because Git commands were attempted.** Completion requires verified commits, branch integration, validation, and an evidence-based report. When an operation cannot be completed safely, preserve the work, identify the exact blocker, and continue other independent safe work.

This guide governs Git finalization; it does not authorize new features, broad refactoring, cleanup, deployment, or unrelated code changes. The only permitted code edits are narrowly scoped changes required to resolve a merge conflict, and only when the correct behavior is clear and can be validated.

Follow applicable user instructions and repository-specific instructions. When instructions conflict, preserve user data and security controls, and always obey the local-only/no-publishing restrictions in this guide.

## 2. Non-Negotiable Safety Rules

### 2.1 Local-only boundary

Never transmit repository data or Git history to a remote service. Do not execute or trigger, directly or through a GUI, API, MCP tool, script, extension, or other agent:

- `git push` or any push variant, including tags, mirror, force, or deletion pushes;
- `git fetch`, `git pull`, `git remote update`, or any fetch/pull equivalent;
- remote synchronization, publication, release, deployment, hosting-provider merge, or workflow-trigger operations;
- pull-request or merge-request creation, update, or merge;
- commands or tools that upload patches, source files, logs, credentials, or commit contents.

Do not change remote URLs, remote configuration, credentials, or branch tracking configuration. Do not use the network to refresh remote-tracking references. Existing remote-tracking references may be stale; treat them as local cached records only and never describe them as current remote state.

The permitted operations are local inspection, local commits, and local branch merges. Do not use a remote-tracking branch as a merge candidate. Do not use a website or hosted service to complete a local merge.

### 2.2 No destructive history or workspace operations

Never use:

- `git reset --hard`;
- `git clean` in any mode, including dry-run as a prelude to cleanup;
- forced checkout or switch;
- blanket restore or checkout operations that discard user changes;
- rebase, filter-branch, history rewriting, commit amendment, or commit replacement;
- branch or tag deletion;
- `git stash` as a shortcut for changing branches or clearing conflicts;
- commands that overwrite files or resolve all conflicts with `--ours` or `--theirs`.

Do not amend existing commits. Create new commits only. Do not remove lock files, Git metadata, backups, or unfamiliar files to make an operation proceed.

### 2.3 Protect user work and sensitive data

- Inspect every changed, staged, and untracked path before staging it.
- Preserve unrelated changes, partial staging, untracked files, ignored user data, and work in other worktrees.
- Never commit actual credentials, tokens, private keys, certificates, real `.env` files, personal data, local databases, uploads, logs, caches, machine-specific state, or runtime artifacts merely because they exist in the repository.
- Do not print secret values in terminal output, tool output, commit messages, or the final report. When a file may contain secrets, inspect only safe metadata or redacted content; omit it from staging unless its safety is established.
- Do not assume every ignored file is disposable or every unignored file belongs in version control.
- Do not indiscriminately stage all changes. Prefer explicit, reviewed paths.

### 2.4 Preserve repository safeguards

Do not bypass or disable Git hooks, signing, commit policy, permissions, branch protections, tests, security checks, approval gates, or repository safeguards. Never use `--no-verify`, `--no-gpg-sign`, or equivalent bypasses to force progress.

Do not invent a Git author identity or alter global Git configuration. Do not make global or user-wide configuration changes for this task.

### 2.5 No fabricated success

Every claimed commit, merge, conflict resolution, test result, and final repository state must be supported by actual local command output. Distinguish **PASS**, **FAIL**, **BLOCKED**, **NOT RUN**, and **NOT APPLICABLE**. A command that was not run did not pass. A stale remote-tracking ref does not prove remote synchronization.

---

## 3. Phase 0 — Establish the Repository and Safety Boundary

Before changing Git state, establish that the intended directory is the correct repository.

Inspect, at minimum:

```bash
git rev-parse --is-inside-work-tree
git rev-parse --show-toplevel
git rev-parse --show-prefix
git branch --show-current
git status --short --branch
git status --porcelain=v2 --branch
git worktree list --porcelain
git rev-parse --is-shallow-repository
```

Record the repository root, current branch (or detached-HEAD state), current commit hash, and initial status. Keep this record in the task notes or final report; do not create an unnecessary repository file for it.

Then inspect:

```bash
git diff --stat
git diff --cached --stat
git diff --name-status
git diff --cached --name-status
git branch --list
git log --oneline --graph --decorate --all
```

Use additional targeted commands as needed. Do not dump large or potentially sensitive file contents simply to gather status information.

### 3.1 Stop conditions before mutation

Stop Git-changing operations and report the exact blocker when any of these conditions prevents a safe operation:

- The directory is not an existing Git worktree. Do not run `git init`.
- The repository root or intended project is ambiguous.
- The current state is detached HEAD and there is no clearly authorized, documented destination branch.
- A Git lock file indicates another process may be operating. Do not delete the lock; determine whether the process is active only through safe, local inspection. If uncertain, stop.
- The repository is shallow or otherwise lacks enough local history to establish ancestry and branch relationships safely. Continue only with operations whose safety is still provable from the available data; do not infer missing history.
- A merge, rebase, cherry-pick, revert, or sequencer operation was already in progress before this task began and its ownership or intended resolution is unclear.
- Another worktree has the intended target branch checked out and this task cannot safely operate in the current worktree without touching that other worktree.

### 3.2 Existing Git operation in progress

Inspect `git status` and the relevant Git state markers, such as `MERGE_HEAD`, `CHERRY_PICK_HEAD`, `REVERT_HEAD`, `rebase-merge`, `rebase-apply`, and `sequencer` under the Git directory.

Do not assume an existing operation belongs to this task. Do not complete, abort, or modify a pre-existing operation unless repository records clearly prove it was started by this task. If ownership is uncertain, preserve it, report its state, and do not start another mutating Git operation in that worktree.

If this task itself starts a merge and then encounters a blocker, follow the conflict and recovery rules in Section 8. Never blindly abort an operation.

### 3.3 Other worktrees and nested repositories

List all worktrees and identify which branch each has checked out. Inspect other worktrees read-only when needed; do not modify their files, change their branches, commit their changes, or disturb their uncommitted state.

Do not recursively commit nested Git repositories or submodules as if they were ordinary directories. Treat each nested repository as a separate repository with its own state and instructions. A submodule pointer change may be committed in the parent only when the pointer update is clearly intended and the submodule's target commit is known and safe.

---

## 4. Phase 1 — Inventory and Classify All Local Changes

Create a complete path-level inventory before staging or committing anything. Inspect:

- staged changes;
- unstaged tracked changes;
- untracked files and directories;
- relevant ignored files that may contain legitimate project work;
- deletions, renames, file-mode changes, symlinks, binary files, large files, and submodule changes;
- repository-specific ignore rules and contribution instructions.

Use targeted inspection such as:

```bash
git status --short --untracked-files=all
git diff --name-status
git diff --cached --name-status
git diff --check
git diff --cached --check
git check-ignore -v -- <path>
```

Inspect the actual diff for every candidate path before staging. Use safe, redacted inspection for files that may contain credentials or personal information. Do not print raw secrets while inspecting or reporting.

Classify each path into one of these groups:

| Classification | Required handling |
|---|---|
| Clearly intended source, test, documentation, or project configuration | Eligible for commit after review and validation |
| Staged changes with clear project intent | Preserve the current staged boundary; commit only after reviewing the exact staged content |
| Partially staged file or mixed staged/unstaged intent | Preserve the index and working-tree distinction; do not accidentally stage the entire file |
| Secret, private, personal, local, or runtime data | Exclude; preserve in place and report only the path/category when useful |
| Generated or disposable output | Follow project policy; do not assume it is either required or disposable without checking |
| Unrelated or unexplained user work | Leave untouched and uncommitted; report as outstanding |
| Unclear path or unclear intent | Do not stage; preserve and report the uncertainty |

### 4.1 Important file-handling rules

- Treat actual `.env` files and credential stores as sensitive. A documented `.env.example` containing placeholders may be eligible after inspection.
- Do not automatically exclude lockfiles, generated source, build output, migrations, assets, or snapshots. Determine whether the project tracks them by design and whether this change is intended.
- Check for accidental inclusion of `node_modules`, virtual environments, build caches, temporary files, logs, local databases, backups, editor state, and machine-specific configuration.
- Review new ignore rules carefully. Do not add ignore patterns merely to hide unresolved user changes or make status look clean.
- Treat executable-bit changes, symlink changes, and submodule pointer changes as real changes requiring review.
- If a local secret scanner is already available, it may be run without network access. Do not upload repository contents to a scanning service. Ensure scanner output does not expose secret values.

Do not proceed to staging until each candidate has a clear classification and intended commit boundary.

---

## 5. Phase 2 — Plan and Create Local Commits

### 5.1 Commit scope

Commit only changes that are clearly intended project work and fall within the user's authorization. Include the already-completed work that this finalization task is meant to preserve. Do not interpret this as permission to commit every file in the directory.

Preserve meaningful commit boundaries when the changes form separate, coherent units. Do not split changes artificially, combine unrelated changes, or create empty commits.

### 5.2 Preserve the index and partial staging

The Git index is user state. Before changing it, inspect both the staged and unstaged diffs.

- Do not unstage existing content merely to simplify the task.
- Do not use a path-level `git add` on a partially staged file if doing so would silently stage additional unstaged edits.
- If the exact intended patch cannot be staged safely without altering the user's staging boundary, leave that file untouched and report it as blocked.
- Stage reviewed paths explicitly. Use broad staging such as `git add -A` only when every changed, deleted, and untracked path has been inspected and is intentionally part of the same commit.
- Never use `git add .` as a substitute for reviewing the repository state.

For each planned commit:

1. State the intended commit scope and exact paths internally before staging.
2. Stage only those reviewed paths.
3. Inspect `git status --short` and the complete staged path list.
4. Review the staged diff, including binary/file-mode/submodule summaries where a text diff is unavailable.
5. Run `git diff --cached --check`.
6. Confirm no secret, private data, user database, upload, runtime artifact, or unrelated change is staged.
7. Run appropriate, safe pre-commit checks when practical. Do not run checks that require network access, destructive setup, production credentials, or data removal.
8. Create a new commit with an accurate, concise message describing the actual changes.
9. Verify the commit hash, message, parent, and file summary using local Git commands.

Example review commands:

```bash
git status --short
git diff --cached --name-status
git diff --cached --stat
git diff --cached
git diff --cached --check
git show --stat --oneline --decorate HEAD
```

Use `git add -- <explicit-paths>` for reviewed additions and modifications. For reviewed deletions, use an explicit path-scoped staging command. Never stage an entire directory unless all paths below it have been reviewed.

### 5.3 Commit identity, hooks, and signing

Check the effective author and committer identity and relevant repository-local settings without changing global configuration. If a valid, authorized identity is not configured, do not invent one. Leave the changes intact and report that a commit cannot be created until the repository owner configures identity.

Run `git commit` normally. If a hook, signing requirement, or policy check fails:

- inspect the failure and its cause;
- fix only a clearly understood issue within this task's scope;
- rerun the relevant check and retry normally only when safe;
- do not disable the hook, skip verification, alter signing policy, or fake a successful commit.

If a hook modifies files, inspect those modifications as new changes. Do not automatically include them. Classify and review them under Section 4.

### 5.4 When changes cannot all be committed

Do not force a partial or misleading commit. Commit independent, clearly intended changes when safe, and leave ambiguous or sensitive paths untouched. Record the exact remaining paths and reason.

If the integration target differs from the current branch, first preserve clearly intended work on the branch where it was created. Do not switch branches while uncommitted changes remain if the switch could alter, overwrite, or obscure them. Never stash or force a switch to get around this restriction.

---

## 6. Phase 3 — Select the Correct Integration Branch

Choose the target from the strongest repository evidence, in this order:

1. Explicit user instruction for this task.
2. Repository documentation or contributor instructions that define the integration branch.
3. Established project workflow evidenced by recent local merge history, branch naming, and repository configuration.
4. A clearly established local base branch such as `main`, `master`, `develop`, or another project-specific branch.

Do not assume the current branch is the integration branch. Do not rely solely on a remote-tracking symbolic reference such as `origin/HEAD`; it may be stale and must not be refreshed.

If evidence does not identify one safe target, do not guess. Preserve the work and report the exact ambiguity.

### 6.1 Review local branch candidates

Only branches under local `refs/heads/` are candidates. Review the local branch list and graph, then compare each candidate against the proposed target using ancestry and commit-range checks. Examples:

```bash
git branch --list
git log --oneline --graph --decorate --all
git merge-base <target> <candidate>
git log --oneline <target>..<candidate>
git diff --stat <target>...<candidate>
git merge-base --is-ancestor <candidate> <target>
```

Use the actual branch names safely quoted. Review the candidate's purpose, unique commits, changed paths, and relationship to the target. A branch's existence or unique commit count alone does not prove that it should be merged.

Classify every local branch as one of:

- **Already integrated:** its relevant commit is already an ancestor of the target.
- **Merge candidate:** contains relevant, intended project work not yet in the target.
- **Excluded:** archived, obsolete, experimental, unrelated, or superseded, with evidence and a reason.
- **Blocked:** relevant work exists but cannot be integrated safely, with the exact blocker.
- **Unclear:** purpose or intended integration cannot be established; do not merge by guesswork.

Do not silently omit a branch with potentially relevant unmerged work. Do not merge every branch indiscriminately. Do not treat remote-tracking branches as local candidates.

### 6.2 Verify branch stability and worktree ownership

Before integrating a candidate, record its exact local commit hash. Recheck that the branch still points to that hash immediately before the merge. If it changed during the task, pause and reassess its new commits and diff.

Do not switch to, commit on, or otherwise modify a branch checked out in another worktree. Do not disturb another worktree's uncommitted changes. If the intended target branch is checked out elsewhere, treat integration as blocked unless the task can be completed safely in the current worktree without modifying that other worktree.

If the current branch is not the target, switch only after the current work is safely committed and the index and working tree are in a state that permits a normal, non-forced switch. If Git refuses, do not force it, stash, or restore files. Report the blocker.

---

## 7. Phase 4 — Integrate Relevant Local Branches

Integrate only candidates classified as **Merge candidate**. Order them according to proven dependencies: foundational work before dependent work. Recheck ancestry and branch hashes after each successful integration.

Before each merge, confirm:

- the current branch is the chosen integration branch;
- the target working tree and index have no unintended tracked changes;
- no unrelated Git operation is in progress;
- the source branch is a local branch and still points to the reviewed commit hash;
- a merge base exists, unless repository documentation explicitly establishes a safe unrelated-history integration;
- the exact source-to-target diff has been reviewed;
- relevant tests and project checks are known.

Do not merge unrelated histories merely to force integration. Do not use rebase or squash as a shortcut. Preserve the original commits and their history.

### 7.1 Fast-forward case

If the target is an ancestor of the reviewed source branch, the histories are linear. After reviewing the complete branch diff and running any useful pre-merge checks, use a fast-forward-only merge. This avoids manufacturing an unnecessary merge commit.

A fast-forward updates the target reference directly; there is no separate merge commit to inspect before completion. Therefore, the source diff must be reviewed before the operation, and the resulting target hash and contents must be verified immediately afterward. Use the fast-forward-only form so Git refuses to create a merge commit if the history is not actually linear:

```bash
git merge --ff-only <source-branch>
```

### 7.2 Divergent-history case

If both target and source have unique commits, use a normal non-fast-forward merge while retaining the opportunity to inspect the merge result before finalizing the merge commit. Do not rewrite either branch's history. Start the merge without committing it:

```bash
git merge --no-commit --no-ff <source-branch>
```

If Git reports conflicts, follow Section 8. If the merge is clean, inspect the staged merge result and all affected files. Run the narrowest relevant tests, followed by broader checks for affected workflows when practical. Create the merge commit only when the result is understood and sufficiently validated. Use a truthful message identifying the source branch; do not create an empty or misleading merge commit. Do not run `git commit` while conflicts remain unresolved.

### 7.3 Branches already integrated or with no applicable work

If the source branch's relevant work is already contained in the target, do not create another merge commit. Record it as **Already integrated**. If a candidate has no applicable changes after review, record the reason and do not manufacture a merge.

### 7.4 Verify after every merge

After each integration:

- confirm Git no longer reports a merge in progress;
- verify the target branch and new `HEAD`;
- inspect the merge or fast-forward result and changed-file summary;
- run `git diff --check` and relevant tests;
- verify that the reviewed source commit is now contained in the target;
- confirm no unexpected files were modified or deleted;
- confirm the source branch reference itself was not moved or deleted.

Do not begin the next candidate until the previous merge is in a known, verified state.

---

## 8. Merge Conflict and Recovery Protocol

A conflict is a request for a correct integration decision, not permission to choose a side automatically.

### 8.1 Understand the conflict

For every conflicted path:

1. Identify the common base, target-side version, and source-side version.
2. Inspect the relevant commits and diffs from both sides.
3. Read the affected code in context, including callers, interfaces, data formats, tests, and project instructions.
4. Determine the intended combined behavior. Preserve valid work from both branches where possible.
5. Check for generated files, lockfiles, migrations, schemas, and configuration whose conflict resolution may affect runtime behavior.

Do not blindly select ours or theirs. Do not delete a conflicted file simply to clear the conflict. Do not invent business logic, data migrations, API contracts, or security behavior when the correct result is not established.

### 8.2 Resolve and validate

Only edit conflict files when the intended result is clear. After resolving:

- inspect the entire resolved file, not only the conflict markers;
- check that no required code, tests, configuration, or documentation was dropped;
- inspect the full staged merge diff;
- confirm no conflict markers remain in the affected files (while avoiding false positives in legitimate test fixtures or documentation);
- run focused tests, then broader relevant checks where practical;
- review `git status` and ensure every conflict path is resolved intentionally.

Do not stage unrelated files while resolving a merge.

### 8.3 When the conflict cannot be resolved safely

Stop the affected merge rather than inventing a result. If—and only if—the current merge was started by this task, no valuable user changes were introduced during it, and Git can safely restore the exact pre-merge state, abort that current merge using the normal merge-abort mechanism. Verify the repository returned to its recorded pre-merge state.

If those conditions cannot be proved, do not abort. Preserve the current merge state and report that manual resolution is required. Do not start another merge in that worktree.

After a safely aborted candidate, continue only with other independent branches if the repository is demonstrably back in a known, safe state. Record the blocked branch and the reason.

---

## 9. Pi Extension Interference — Narrow Exception

Temporarily disabling a Pi extension is permitted only when concrete evidence proves that a specific **Pi Agent extension** is interrupting Pi during an otherwise safe local commit or merge operation.

Examples of evidence include repeatable interruption tied to that extension, relevant extension logs, or clearly attributable extension behavior. The following are not evidence of extension interference by themselves: a Git conflict, failed test, missing author identity, signing failure, permission problem, branch/worktree restriction, human approval request, or legitimate safety warning.

If interference is confirmed:

1. Identify the exact extension and the behavior that blocks the operation.
2. Verify the installed Pi version's documented, supported mechanism for temporarily disabling that one extension.
3. Preserve its original configuration exactly before making any change. Record the setting and a safe restoration method. Do not expose tokens or other secrets.
4. Temporarily disable only the confirmed extension, and only for the minimum duration needed for the specific local Git operation.
5. Do not disable Pi core behavior, approval or permission controls, security safeguards, backup tools, Git hooks, signing, or unrelated extensions.
6. Confirm Pi still operates safely, complete the local operation, and verify Git state.
7. Restore the extension's original enabled/disabled state and configuration immediately, including after failure. Verify restoration from the actual configuration or supported status output.
8. Remove only the temporary backup created for this operation after restoration has been verified. Do not remove pre-existing backups.

Do not uninstall the extension, edit its installed source code, or alter global/user-wide settings unless its documented configuration can only be managed there and the change is narrow, backed up, reversible, and explicitly limited to this task. If safe temporary disablement or exact restoration is not possible, leave the extension enabled and report the blocker.

The extension exception never overrides Git safety rules or authorizes a risky operation.

---

## 10. Final Verification

After all safe integrations, remain on the intended integration branch unless documented project workflow requires another state. Verify the final repository using local commands, including:

```bash
git branch --show-current
git rev-parse HEAD
git status --short --branch
git status --porcelain=v2 --branch
git log --oneline --graph --decorate --all
git diff --check
git diff --cached --check
git worktree list --porcelain
```

Also verify, as applicable:

- no merge, rebase, cherry-pick, revert, or sequencer operation remains unintentionally in progress;
- every intended local commit exists and contains only its reviewed paths;
- every relevant source commit integrated during this task is an ancestor of the final target;
- every local branch with potentially relevant unique work is classified as merged, already integrated, excluded with evidence, unclear, or blocked;
- no branch or tag was deleted or rewritten;
- no accidental deletion, secret, private data, runtime artifact, or unrelated file entered a commit;
- conflict resolutions preserve the required behavior and pass the reported checks;
- the Pi extension's original state is restored and verified if it was temporarily changed;
- remaining staged, unstaged, untracked, and ignored user files are correctly described.

Run the project's established test/build/lint/type-check commands that apply to the integrated changes. Prefer focused tests first, then broader checks. Do not run destructive setup, production migrations, cleanup routines, deployment commands, or checks that require remote access. Do not claim a test passed unless it actually ran and returned a passing result.

A clean `git status` is not required if user data or unrelated work must remain uncommitted. Never hide or delete those files to make the status clean. Distinguish tracked source changes from intentionally retained untracked/ignored local data.

---

## 11. Required Final Report

Provide a concise but complete report based on actual command output. Use this structure:

### Repository

- Repository root:
- Starting branch and starting `HEAD`:
- Final integration branch and final `HEAD`:
- Shallow/incomplete-history limitation, if any:

### Local commits created

For each commit, report its full or unambiguous short hash, exact message, and a brief summary of the reviewed changes. State **None** if no commit was created and explain why.

### Local branches reviewed

List every relevant local branch and classify it as **MERGED**, **ALREADY INTEGRATED**, **EXCLUDED**, **BLOCKED**, or **UNCLEAR**. Give the evidence-based reason for every exclusion, blocker, or unclear result. Do not omit branches with potentially relevant unique commits.

### Conflicts and recovery

Report conflicts encountered, the paths affected, the basis for each resolution, validation performed, and whether any task-created merge was safely aborted. State **None** if no conflict occurred.

### Validation

List the exact commands or project checks run and their actual **PASS**, **FAIL**, **BLOCKED**, or **NOT RUN** results. Include relevant failure details without exposing secrets.

### Pi extension status

State whether an extension was temporarily disabled, the evidence for doing so, the exact extension involved, and whether its original configuration was restored and verified. State **Not changed** when no exception was needed.

### Workspace status

State whether tracked changes remain staged or unstaged, which untracked or ignored paths were intentionally preserved, and whether the working tree is clean. Never describe it as clean if it is not.

### Remote activity

Explicitly state: **No push, publish, deploy, fetch, pull, remote update, or remote merge was performed.** This statement must be true.

### Remaining blockers and next safe action

For each incomplete item, identify the precise blocker, its impact, and the next safe action. Do not ask the user to repeat information already present in the repository or conversation.

---

## 12. Execution Directive

Begin with read-only inspection. Establish the repository root, capture the starting state, identify any in-progress Git operation, inventory all changes, and map local branches and worktrees. Then commit only clearly intended, safe work; identify the integration target from evidence; integrate relevant local branches in a safe order; resolve only understood conflicts; run applicable validation; restore any temporarily changed Pi extension; and verify the final state.

Proceed autonomously through routine, reversible, local operations. Stop only the specific operation that risks data loss, alters unrelated work, violates a safeguard, requires unavailable authorization, or cannot be resolved safely. Continue other independent operations only when the repository remains in a known, safe state.

**Final invariant: local commits and local merges only. No push, no fetch, no pull, no remote synchronization, no publication, and no deployment under any circumstances.**
