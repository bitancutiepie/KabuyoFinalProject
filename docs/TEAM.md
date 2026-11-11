# KaBuyo — Team Sheet

This file is the source of truth for **who is who** and **which files belong to whom**.
The `/git` helper reads the block at the bottom every time it runs.

Plain version: you own the house. Everyone else owns a room. Nobody touches another person's room without asking.

---

## Who's who

| Person | GitHub | Role | What they do |
|---|---|---|---|
| Joshua | `bitancutiepie` | **Owner / Integrator** | Owns the shared setup, the server core, login, the admin dashboard. Hands out features, reviews every pull request, merges, releases. |
| Adrian | `adrianbalbuena26` | **Designer** | Does not code. Pulls the latest version to look at the site and reports what looks wrong. Never creates a branch. |
| Cejei | `Cejp16` | **Developer** | Builds the features assigned by the owner. Owns only the files listed in that feature's task. |
| Leann | `leannkirstenn` | **Developer** | Builds the features assigned by the owner. Owns only the files listed in that feature's task. |

Group of 4. Confirmed allowed for this project.

---

## The five rules

1. **`main` and `dev` are read-only for everyone except the owner.** You never push to them. You work on your own branch and send it back as a pull request.
2. **One task = one branch = one pull request.** When the owner gives you a feature, you start a branch. When it works, you send it. Then you stop and wait.
3. **You touch only the files the task lists.** If you think another file needs changing, say so — do not edit it.
4. **New styling or scripting for a feature goes in its own new file**, named after the page: `public/css/reserve.css`, `public/js/reserve.js`. The big shared `styles.css` and `main.js` stay with the owner.
5. **Push your branch the same day you create it.** Work that only exists on your laptop is invisible to the owner, cannot be reviewed, and cannot be recovered if your machine breaks. `/git-start` points you at this already — but if you ever work outside the helper, push first, ask questions later.

Why rule 4 matters: the shared files are the only place two people can overwrite each other's work. Separate files make that impossible.

---

## How work flows

```
task from owner
   ↓
you:  /git-start        → your own copy, nobody else affected
   ↓
you: build the feature  (with opencode)
   ↓
you:  /git-finish       → commit + send for review + link to pull request
   ↓
owner: review, then merge
   ↓
you:  /git-sync         → clean up, get the latest
```

Adrian skips all of it and just runs `/git-look`.

---

## When you get stuck

Never try to fix git by guessing. Run `/git-fix`, paste the exact error, and the helper walks you through it. `git rebase --abort` always puts things back the way they were — it is safe to ask for it.

If a conflict appears in a file you do not own: **do not resolve it.** Send the owner this:

> Conflict in `<file>` — that file is yours, can you take it?

---

## Machine-readable ownership

```yaml
repo: bitancutiepie/KabuyoFinalProject
dev_branch: dev
release_branch: main
owner: bitancutiepie

owner_only:
  - server/app.js
  - server/server.js
  - server/config/**
  - server/middleware/**
  - server/routes/**
  - server/models/**
  - server/utils/**
  - server/uploads/**
  - db/**
  - scripts/**
  - public/js/api.js
  - BACKEND_PROGRESS.md
  - package.json
  - package-lock.json
  - public/css/styles.css
  - public/js/main.js
  - AGENTS.md
  - CLAUDE.md
  - README.md
  - docs/**
  - .github/**
  - .gitattributes
  - "**/.env*"

# Per-page files follow the page, not the owner:
# `public/css/<page>.css` and `public/js/<page>.js` belong to whoever owns
# `public/<page>.html`. Example: public/cars.html + public/css/cars.css +
# public/js/cars.js are one task for the same person. The shared styles.css
# and main.js above stay with the owner.

members:
  - login: bitancutiepie
    name: Joshua
    role: owner
    owns: ["**"]
  - login: adrianbalbuena26
    name: Adrian
    role: designer
    owns: []
  - login: Cejp16
    name: Cejei
    role: developer
    owns: []
  - login: leannkirstenn
    name: Leann
    role: developer
    owns: []

# Developer `owns` lists start empty on purpose.
# The owner fills them in when handing out a task, or the /git-start flow records
# the task's file list in .opencode/state/team-git.json.
```

---

## Branch names

| Kind | Pattern | Example |
|---|---|---|
| Feature | `feat/<issue>-<slug>` | `feat/12-reservation-form` |
| Bug fix | `fix/<slug>` | `fix/compare-drawer-overlap` |
| Chore | `chore/<slug>` | `chore/seed-car-data` |

No spaces, no capitals, no names in the branch. The `/git` helper builds it for you.
