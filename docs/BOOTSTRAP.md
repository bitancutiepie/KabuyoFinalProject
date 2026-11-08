# First run — paste one thing into opencode

If you already have a branch with work on it, and `/git-adopt` does not exist yet, do this once.

## 1. Open opencode in the project folder

Not the parent folder — inside `KabuyoFinalProject`.

## 2. Paste this whole block as your message

```text
Before doing anything: run `git fetch origin dev`, then read the team helper straight from that branch (do not switch my branch):

  git show origin/dev:.opencode/skills/team-git/SKILL.md
  git show origin/dev:docs/TEAM.md

Then follow "Action 9 — Adopt an existing branch" from those instructions, exactly as written, for my current branch.

Show me the plan first. Save my uncommitted work, make a backup branch, push it, rebase onto origin/dev, move any of my pages that belong in public/, and rename my branch to the feat/... pattern.

Stop and ask me if a file I do not own has a conflict. Never delete anything without asking.
```

## 3. Answer its questions

It will show you a plan and ask before changing anything. Read the plan, then say yes.

## 4. Restart opencode

Close it completely and open it again in `KabuyoFinalProject`. Your branch now contains the helper, so this is the last time you have to do this.

## 5. Check it worked

Type `/` and you should see:

```
/git-start  /git-finish  /git-sync  /git-status  /git-fix
/git-look   /git-review  /git-release  /git-adopt
```

Type `/git-status` to see where you are in one screen.

---

## If the paste did not work

Fallback — do it by hand, in this order:

```powershell
# 1. save your work first
git add <your files>
git commit -m "wip: save before team setup"

# 2. grab the helper from dev (no branch switching)
git fetch origin dev
git switch dev
git pull

# 3. copy it to your personal opencode folder, one time
New-Item -ItemType Directory -Force $env:USERPROFILE\.config\opencode\skills\team-git | Out-Null
Copy-Item .opencode\skills\team-git\SKILL.md $env:USERPROFILE\.config\opencode\skills\team-git\ -Force
New-Item -ItemType Directory -Force $env:USERPROFILE\.config\opencode\commands | Out-Null
Copy-Item .opencode\commands\*.md $env:USERPROFILE\.config\opencode\commands\ -Force

# 4. back to your own branch
git switch <your-branch>
```

Restart opencode, then run `/git-adopt`.

If git refuses to switch because of uncommitted changes: `git stash -u`, do the steps, switch back, then `git stash pop`.

## No branch yet?

Do nothing. Just `git switch dev` and `git pull`. When the owner gives you a task, run `/git-start`.
