# KaBuyo — Team & Ownership Sheet

This file records the academic project roster for faculty grading, as well as current repository ownership.

---

## Academic Roster (Capstone Final Project)

Preserved for faculty oral defense and academic role evaluation:

| Person | GitHub | Academic Role | Description / Responsibilities |
|---|---|---|---|
| Joshua | `bitancutiepie` | **Owner / Integrator** | Lead architect, server core, auth, admin dashboard, deployment, repository integration. |
| Adrian | `adrianbalbuena26` | **Designer** | UI/UX design review, aesthetics evaluation, and design feedback. |
| Cejei | `Cejp16` | **Developer** | Assisted with assigned features during group phase. |
| Leann | `leannkirstenn` | **Developer** | Assisted with assigned features during group phase. |

Group of 4 confirmed allowed for this project.

---

## Current Status: Solo Maintainer Phase

The collaborative group phase is concluded. Joshua (`bitancutiepie`) is the **sole active developer and maintainer** across all modules and files. Multi-person file lockouts and handoff queues are decommissioned.

---

## Git Workflow (Solo Maintainer)

1. **`dev` (Working Trunk)**: Main line of active development. Routine enhancements, bug fixes, and maintenance can be committed directly to `dev` once local verification passes (`npm run check && npm run test:unit`).
2. **Feature Branches & PRs (`feat/*`, `fix/*`)**: Used when working on larger, multi-commit features or when desiring isolated GitHub Actions CI checks before integrating into `dev`.
3. **`main` (Production / Presentation)**: Pristine release branch for faculty demos and production. Synced from `dev`.

---

## Machine-readable ownership

```yaml
repo: bitancutiepie/KabuyoFinalProject
dev_branch: dev
release_branch: main
owner: bitancutiepie
maintainer_mode: solo

# Joshua maintains all modules and files
members:
  - login: bitancutiepie
    name: Joshua
    role: owner_and_maintainer
    owns: ["**"]
  - login: adrianbalbuena26
    name: Adrian
    role: designer (academic roster)
    owns: []
  - login: Cejp16
    name: Cejei
    role: developer (academic roster)
    owns: []
  - login: leannkirstenn
    name: Leann
    role: developer (academic roster)
    owns: []
```

---

## Branch Naming Convention

| Kind | Pattern | Example |
|---|---|---|
| Feature | `feat/<slug>` | `feat/admin-dark-mode` |
| Bug fix | `fix/<slug>` | `fix/compare-drawer-overlap` |
| Chore / Docs | `chore/<slug>` or `docs/<slug>` | `chore/update-dependencies` |
