# Backend Git Tracking and Push Investigation

Date: 2026-11-28 (Africa/Nairobi)

## Scope and method

This investigation was limited to the local checkout of `Smarderve/digitalclubwebdesign` and its nested backend checkout. No Git state or application files were changed during the investigation. The only file created is this report.

Commands used were read-only inspection commands such as `git status`, `git log`, `git ls-tree`, `git ls-files`, `git submodule status`, `git rev-parse`, `git ls-remote`, and nested-repository equivalents. No `add`, `commit`, `push`, `pull`, reset, restore, checkout, clean, remote change, or submodule operation was run.

## 1. Repository identity

### Confirmed facts

- Parent root: `C:/Users/Smarderve/Desktop/Projects/Digital Club`
- Parent Git directory: `.git`
- Current branch: `main`
- Parent `origin` fetch and push URL:
  `https://github.com/Smarderve/digitalclubwebdesign.git`
- Parent branch configuration: `main` tracks `origin/main`.
- Live read of the parent remote succeeded:

  ```text
  bba71645a4fa3d21f545569931a5c2ac739b68f8 refs/heads/main
  ```

- The parent worktree is clean at the time of inspection:

  ```text
  ## main...origin/main [ahead 6]
  ```

- The local parent branch is six commits ahead of its local `origin/main` tracking ref. `git diff origin/main..HEAD` is empty, so those six commits currently produce no net file-tree difference.

### Relevant parent history

The six local-only commits are:

```text
3e56cb8 Revert "Upgrade public background illustration system"
043210d Revert "Replace primitive drawings with authored editorial artwork"
b12ce03 Revert "Refine illustration placement and visual hierarchy"
49f36b1 Refine illustration placement and visual hierarchy
1bcb0f6 Replace primitive drawings with authored editorial artwork
ea2e673 Upgrade public background illustration system
```

The local parent history is therefore ahead in commit history, but not in its resulting tree. This is relevant to a push, but it does not make the backend source part of the parent repository.

## 2. Actual Git architecture

### Confirmed facts

The backend directory is:

```text
current-website/DIgital-Club
```

It contains its own `.git` directory and is an independent worktree:

```text
git -C current-website/DIgital-Club rev-parse --is-inside-work-tree
true

git -C current-website/DIgital-Club rev-parse --git-dir
.git

git -C current-website/DIgital-Club rev-parse --git-common-dir
.git
```

The parent index contains exactly one entry for that directory, with Git mode `160000`:

```text
160000 ad837d68fcf8d5bea295df58afb48d0ecea69e6a 0 current-website/DIgital-Club
```

The parent tree at both `HEAD` and `origin/main` likewise contains a commit gitlink, not ordinary backend files:

```text
160000 commit ad837d68fcf8d5bea295df58afb48d0ecea69e6a current-website/DIgital-Club
```

The parent has no `.gitmodules` file. `git submodule status` reports:

```text
fatal: no submodule mapping found in .gitmodules for path 'current-website/DIgital-Club'
```

Therefore this is not a correctly configured Git submodule. It is a manually recorded gitlink pointing at an independently initialized nested repository.

There is no evidence of a linked worktree configuration. The nested checkout has its own `.git` directory, not a `.git` file pointing at another repository’s worktree metadata.

## 3. Backend tracking status

### Confirmed facts

The nested repository tracks 290 files, including 15 files under `app/api/`. The parent tracks only the gitlink for the entire backend directory. It does not track the backend source files as normal blobs.

The parent has no tracked mode-`100644` or mode-`100755` paths under `current-website/DIgital-Club`; its only path there is the mode-`160000` gitlink.

The parent’s `.gitignore` does not explain the backend omission. The omission is caused by the gitlink entry and nested `.git` repository architecture, not by a parent ignore rule.

The nested repository has its own `.gitignore`, including normal Python exclusions such as `.venv/`, `.env`, `instance/`, and generated files. Those rules apply to the nested repository and are not a substitute for parent-repository tracking.

## 4. Commit analysis and reachability

### Confirmed facts

The previously reported commit exists in the nested repository as:

```text
ad837d68fcf8d5bea295df58afb48d0ecea69e6a
Integrate member and public platform updates
```

Its parent is `2f325d96cf74c2a68e76e3a96919ae32d8dcac15`.

The nested branch is locally:

```text
## master...origin/master [ahead 2]
```

The two local commits relative to the nested repository’s local tracking ref are:

```text
2f325d9 feat(api): add versioned JSON API and activate new students immediately
ad837d6 Integrate member and public platform updates
```

The nested delta contains 128 changed files and approximately 7,777 insertions / 590 deletions. It includes the API modules, services, model and route changes, templates, migrations, and uploaded digital-ID images shown by `git diff --name-status origin/master..HEAD`.

The parent does not contain the nested commit object:

```text
git cat-file -t ad837d68fcf8d5bea295df58afb48d0ecea69e6a
fatal: git cat-file: could not get object info
```

The parent’s commit `f60291a` explicitly changed the parent gitlink from `f047929` to `2f325d9`, and `bba7164` changed it from `2f325d9` to `ad837d6`. Those commits recorded pointers only; they did not import backend file contents or nested commit objects into the parent repository.

### Important remote-tracking uncertainty

The nested checkout’s local `origin/master` tracking ref is `f047929`, but a live read of the nested remote reported:

```text
359e22e75f12af72488794104345b551352b7ad3 refs/heads/master
```

No fetch was performed. Consequently, the exact current ahead/behind relationship between local nested `master` and the live `KIUT-DIGITAL-CLUB/DIgital-Club` remote is not established. This does not change the confirmed parent-repository problem.

## 5. Push-failure assessment

### Confirmed facts

- The parent remote URL is correct and was not changed.
- Read access to the parent remote succeeded with `git ls-remote`.
- The parent local branch is six commits ahead of its local `origin/main` ref.
- The parent and `origin/main` currently have identical file trees.
- The backend changes are not represented in the parent as source files; only the gitlink is present.
- The live remote read does not prove push permission.

### Not established from this checkout

There is no captured `git push` error, HTTP 403 response, branch-protection response, or authentication failure in the available local evidence. Because the task prohibited running `git push`, the exact server-side write failure cannot be proven here.

The configured credential helper is Git Credential Manager. No credentials, tokens, passwords, or authorization headers were exposed.

### Likely contributing causes

1. **Confirmed structural cause:** backend work is in a separate Git repository and the parent contains only a gitlink. Pushing the parent cannot upload the nested backend source files as part of `Smarderve/digitalclubwebdesign`.
2. **Possible write-side cause:** if the attempted parent push returned HTTP 403, the remaining cause would be GitHub write authorization, repository policy, or branch protection. Read access alone cannot distinguish those cases.
3. **History-state complication:** the parent has six unpublished commits even though its current tree matches `origin/main`. A push would publish those commits, subject to server-side authorization and policy.

## 6. Data-loss and integration risks

- Deleting the nested `.git` directory before preserving its history could permanently discard the only local copy of nested commits and refs.
- Removing or replacing the gitlink without first checking the nested working tree could lose backend changes if they are not committed. The current nested worktree was clean during inspection, but this must be rechecked immediately before remediation.
- The nested repository contains an `.env` file and likely other local-only material. It must not be blindly staged into the parent.
- The nested repository contains uploaded binary assets and a large backend delta. Review size, sensitivity, and whether every asset belongs in Git before integration.
- The nested local tracking ref is stale relative to the live nested remote ref observed by `ls-remote`; fetching or reconciling that history requires an explicit later decision.
- The parent’s six local-only commits should be reviewed before publishing, even though their resulting tree currently matches `origin/main`.

## 7. Safest recommended solution

The safest route is a deliberate two-phase integration:

1. Preserve the nested repository’s complete local history in a recoverable bundle and separately verify the nested worktree is clean.
2. Decide whether the desired outcome is a clean snapshot import or a full history import. For the stated requirement—one repository tracking all frontend and backend source—the lower-risk path is to import the reviewed backend working tree as ordinary files under the existing path, while retaining the bundle as an audit/rollback artifact.
3. Remove the parent gitlink from the index, remove the nested repository metadata only after the bundle is verified, and stage the backend files as ordinary parent-repository files.
4. Explicitly exclude secrets, virtual environments, runtime databases, caches, generated artifacts, and any files not approved for publication.
5. Review the staged file list and diff, commit the integration, then push only after the user approves the exact commit set and any GitHub permission/branch-policy issue has been resolved.

If preserving nested commit history inside the parent is required, use a planned subtree/history-import procedure instead of simply deleting `.git`; test it in a disposable clone first. The current evidence supports a safe source integration, but it does not justify rewriting the parent’s history automatically.

## 8. Proposed remediation commands (not executed)

These are a proposed order only. They intentionally require review and approval before execution.

```powershell
# From the parent repository root
Set-Location 'C:\Users\Smarderve\Desktop\Projects\Digital Club'

# 1. Re-check both worktrees and preserve nested history before any metadata change.
git status --short --branch
git -C 'current-website\DIgital-Club' status --short --branch
git -C 'current-website\DIgital-Club' bundle create 'backend-history.bundle' --all

# 2. Verify the bundle before proceeding (do not continue if this fails).
git bundle verify 'backend-history.bundle'

# 3. Remove only the parent gitlink from the index; preserve the working directory.
git rm --cached 'current-website\DIgital-Club'

# 4. After confirming the bundle and making a separate filesystem backup,
#    remove nested Git metadata so Git can track ordinary files.
Remove-Item -LiteralPath 'current-website\DIgital-Club\.git' -Recurse -Force

# 5. Review ignored/secrets candidates before staging. Do not stage .env,
#    .venv, instance data, caches, or other local-only material.
git status --short --untracked-files=all
git add 'current-website\DIgital-Club'
git diff --cached --stat
git diff --cached --name-status

# 6. Commit only after review and approval.
git commit -m 'Integrate backend source into parent repository'

# 7. Verify the parent now tracks ordinary backend files.
git ls-files --stage -- 'current-website\DIgital-Club'
git status --short --branch

# 8. Push only after explicit approval and after resolving any GitHub policy
#    or permission error observed by the repository owner.
git push origin main
```

The command sequence above is intentionally not a complete history rewrite. It preserves the nested history in `backend-history.bundle` and integrates the reviewed current source tree. A history-preserving subtree import should be designed and tested separately if that requirement is mandatory.

## 9. Direct answers

1. **Is the backend currently part of the parent Git repository?**
   No—not as ordinary tracked source. The parent contains a gitlink pointing to it.

2. **Is it independently initialized as another Git repository?**
   Yes. `current-website/DIgital-Club` has its own `.git` directory, branch, history, and remote.

3. **Are backend source files actually tracked by `Smarderve/digitalclubwebdesign`?**
   No. The parent tracks only mode `160000` at the backend path.

4. **Are any backend commits trapped in nested Git history?**
   Yes. `2f325d9` and `ad837d6` exist in the nested repository, while the parent does not contain the corresponding commit object or backend blobs.

5. **What exactly prevents the backend changes from being pushed?**
   The confirmed blocker is the nested-repository/gitlink architecture: a parent push can publish only the pointer, not the nested source history and files. A separate HTTP 403 or other server-side push rejection is not evidenced in this checkout because no push was run and no error log was supplied.

6. **What is the safest way to integrate everything into the single parent repository?**
   Preserve the nested history first, review and exclude local secrets/generated data, remove the gitlink and nested metadata only after backup verification, add the backend as ordinary parent files, review the staged diff, commit, and push after approval and any GitHub permission/policy issue is resolved.

