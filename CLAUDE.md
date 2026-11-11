# Project Guidelines (KaBuyo)

These guidelines are mandatory for any AI assistant (or human) working on this project. They must be followed on every task. **Before making any change, summarize the intended change and ask the user for explicit confirmation. Do not proceed without approval.**

## Project Requirements

### 1. Group Formation
- Each group must consist of exactly 3 members.
- Clearly define roles and responsibilities within the group (e.g., developer, designer).

### 2. Website Functionality
- The website must be fully functional, incorporating front-end AND back-end components.
- Use HTML, CSS, JavaScript/TypeScript, and appropriate web technologies.
- Develop a backend using **Node.js and Express.js** to handle the system's data and API.
- Ensure the website is **responsive and optimized for multiple devices** (mobile, tablet, desktop).
- Include modern web features relevant to the track (Business Analytics), such as **dashboards, visualizations, reporting, or analytics**.

## Tech Stack (must follow)
- Front-end: HTML, CSS (Bootstrap or Tailwind), JavaScript
- Back-end: Node.js + Express.js (REST API)
- Database: MySQL 8 (hosted MySQL-compatible service; local MySQL 8 fallback)
- Auth: JWT or sessions, bcrypt for passwords
- Charts: Chart.js (or similar)
- Tools: Git/GitHub, Figma, Postman, VS Code

## Project Context
- Title: KaBuyo — automotive marketplace (browse, compare, inquire, reserve cars; admin manages inventory/requests/sales with analytics dashboards).
- Track: Business Analytics (BA), with System Management elements (inventory and reservations).
- See `CARabao_ WebDev Final Proj.md` for the full PRD.

## Working Rules
- Always ask for confirmation before editing, deleting, or creating files, or running commands that change state.
- Do not reduce group size below 3 or skip defined roles.
- Do not ship a front-end-only solution; the backend (Node/Express) is required.
- Do not ship non-responsive layouts.
- Prefer incremental, non-breaking changes; preserve existing working functionality.

## Git & Branch Workflow (mandatory)

Same rules as `AGENTS.md`. `docs/TEAM.md` is the source of truth for file ownership.

- `main` and `dev` are owner-only. Work on a `feat/`, `fix/`, or `chore/` branch and open a pull request into `dev`.
- Never `git push --force`, `git reset --hard`, `git clean -fd`, `git branch -D`, or `git add .`.
- Never commit `.env*`, `node_modules/`, logs, build output, or files over 5 MB.
- Only touch files listed in the task; shared files belong to the owner.
- New per-page styling/scripting goes in its own file (`public/css/<page>.css`, `public/js/<page>.js`).
- Use the `/git` helper instead of improvising git commands.