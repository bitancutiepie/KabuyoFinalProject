# Setup — read this once, takes 3 minutes

You only do this one time. After that, you just use `/git`.

## 1. Get the project on your laptop

If you already have the folder, skip to step 2.

```powershell
git clone https://github.com/bitancutiepie/KabuyoFinalProject.git
cd KabuyoFinalProject
```

## 2. Work on the `dev` branch

```powershell
git switch dev
git pull
```

If it says `dev` does not exist yet: `git switch -c dev --track origin/dev`

## 3. Tell git who you are

Use the **same name as your GitHub account**, otherwise your work gets credited to the wrong person.

```powershell
git config user.name "Cejp16"
git config user.email "the email on your GitHub account"
```

Check it stuck: `git config user.name` should print your GitHub name.

## 4. Restart opencode

Close opencode completely and open it again **inside the `KabuyoFinalProject` folder**. The helper is loaded at startup, so a running session will not see it.

## 5. Test that it works

Type this and press enter:

```
/git
```

You should see 8 choices. If you do, you are done — close this file and never think about git again.

## If you get lost

You do not need to know the right command. Just say it in plain words inside opencode:

> "I'm lost" · "where am I" · "what do I do next" · "did I break anything"

The helper reads your repo, tells you where you are in one sentence, says whether anything is at risk, and gives you **one** thing to type. Anything you did on your own branch cannot break the project — there is nothing to panic about.

---

## What each role does

| You are | Your everyday command |
|---|---|
| Developer (Cejp16, leannkirstenn) | `/git start` when the owner gives you a task, `/git finish` when it works |
| Designer (adrianbalbuena26) | `/git look` to see the latest site |
| Owner (bitancutiepie) | `/git review` before merging, `/git release` at milestones |

Full list of commands and when to use them: `docs/TEAM.md`.

---

## If `/git` is not there

Check these in order — it is almost always the first one:

1. **Wrong branch.** `git branch --show-current` must say `dev`. If not: `git switch dev` then `git pull`.
2. **Did not restart opencode.** Close it fully and reopen.
3. **Old copy.** `git pull` again — the helper lives in `.opencode/`, which you only get after pulling.
4. **You are in the wrong folder.** opencode must be opened inside `KabuyoFinalProject`, not its parent.

## Three rules you must not break

1. Never type git commands to "fix" something. Run `/git fix` and paste the error.
2. Never edit `public/css/styles.css`, `public/js/main.js`, `package.json`, `server/app.js`, or anything in `docs/` — those belong to the owner.
3. Never resolve a merge conflict in a file you do not own. Send it to the owner instead.

## If you are stuck

```
/git fix
```

Then paste the exact error message. Nothing you do on your own branch can break the project, so there is nothing to panic about.
