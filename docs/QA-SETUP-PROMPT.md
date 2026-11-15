# KaBuyo — Local Setup Prompt for Testing

Hand this to an OpenCode/Claude Code/Cursor agent so it prepares the machine for **manual** testing. The agent sets up and verifies only; it does not edit code, create branches, or touch the shared database.

---

## How to use

1. Open the agent in an empty folder, or in an already-cloned `KabuyoFinalProject` folder.
2. Paste everything inside the prompt block below.
3. Answer only if the agent hits a hard stop (missing `.env`, Node too old, port busy).
4. When it prints the setup report, open the URL it gives you and work through `docs/QA-CHECKLIST.xlsx` → sheet **QA Checklist**.
5. Stop the server with `Ctrl + C` in the terminal the agent used.

---

## Prompt

```text
You are setting up the KaBuyo project on this machine so I can test it MANUALLY.
Do not implement features, do not fix bugs, do not edit any file, do not commit,
do not create branches, do not open PRs. Setup and verification only.

PROJECT
- Repo: https://github.com/bitancutiepie/KabuyoFinalProject
- Test branch: dev (read-only for me; I never push to it)
- Stack: Node.js >= 20, npm, Express, MySQL/TiDB
- Run command: npm run dev
- The site is served BY Express. I must open http://localhost:<PORT>/index.html,
  never a VS Code Live Server / static server.

STEP 1 - CHECK THE MACHINE
1. Run: node --version  and  npm --version
2. If Node is below v20, STOP and tell me exactly what to install. Do not continue.
3. Confirm git is installed: git --version

STEP 2 - GET THE CODE
If the folder does not exist yet:
  git clone https://github.com/bitancutiepie/KabuyoFinalProject.git
  cd KabuyoFinalProject
If it already exists:
  cd KabuyoFinalProject
  git status
  If there are uncommitted changes, STOP and show me `git status`. Do not stash,
  discard, reset, or clean anything.
  git fetch
  git switch dev
  git pull --ff-only
Report the current branch and the latest commit hash.

STEP 3 - ENVIRONMENT FILE (do not invent values)
1. Check that a `.env` file exists in the repo root.
2. If it is missing, STOP and say:
   "I need the .env file from the project owner. Do not guess database
    credentials or JWT_SECRET."
3. If it exists, verify these keys are present (names only - never print values):
   DB_HOST, DB_USER, DB_NAME, JWT_SECRET
4. Confirm JWT_SECRET is at least 32 characters WITHOUT printing it.
5. Never print, log, screenshot, or commit the .env file.

STEP 4 - INSTALL
  npm install
If it fails, STOP and show me the full error. Do not run `npm audit fix --force`,
do not change package.json, do not delete node_modules more than once.

STEP 5 - STATIC CHECK
  npm run check
Expect no syntax errors. If it fails, STOP and show the output.

STEP 6 - DATABASE SAFETY (mandatory)
NEVER run any of these, under any circumstance:
  npm run db:reset
  npm run db:seed -- --force
  npm run smoke
They destroy or mutate the shared database. If the database looks wrong or empty,
STOP and report it to me instead of fixing it.

STEP 7 - START THE SERVER
Run `npm run dev` in the background (or in a separate terminal) and keep it running.
Read the boot log and extract the ACTUAL port. Expect lines like:
  ✔ database  <host>:<port>/<db>  (NN ms[, TLS])
  ✔ KaBuyo    http://localhost:<PORT>
  Site       http://localhost:<PORT>/index.html
Do not assume the port is 5000 - use the one in the log.

STEP 8 - VERIFY BEFORE HANDING OVER
1. GET http://localhost:<PORT>/api/health
   Expect: {"ok":true,...,"database":{"reachable":true,...}}
2. GET http://localhost:<PORT>/index.html
   Expect HTTP 200 and HTML that references js/api.js
3. GET http://localhost:<PORT>/api/cars
   Expect {"ok":true,"data":{"items":[...]}} with at least one car.
4. Confirm the dev process is still running when you finish.

STEP 9 - REPORT BACK (use this exact format)
  Branch:            <branch> @ <short hash>
  Node / npm:        <versions>
  .env:              present, required keys OK (values hidden)
  npm install:       OK / failed
  npm run check:     OK / failed
  Server:            running on http://localhost:<PORT>
  /api/health:       ok / failed (with the error)
  /index.html:       200 / failed
  /api/cars:         <count> cars returned / failed
  Stop the server:   <exact command or instruction>

STEP 10 - HAND OVER FOR MANUAL TESTING
Tell me:
- The exact URL to open.
- The test accounts:
    admin@kabuyo.ph / Admin123!
    buyer@kabuyo.ph / Buyer123!
    maria@example.com / Buyer123!
- That the test plan is in docs/QA-CHECKLIST.xlsx, sheet "QA Checklist".
- That I should record Pass / Fail / Blocked in the Status column and use the
  "Bug Report Template" sheet for failures.
- That I must not run npm run db:reset, npm run smoke, or push to dev/main.

HARD STOPS - stop and report, do not improvise:
- Node < 20
- .env missing or missing DB_* / JWT_SECRET
- uncommitted changes in the working tree
- database unreachable from the boot log
- port already in use (EADDRINUSE) - report it, do not kill unknown processes
- npm install or npm run check fails
- anything that would require editing a file
```

---

## For the tester

After the agent prints its report:

- Open the URL it gave you (through Express, not Live Server).
- Use `docs/QA-CHECKLIST.xlsx` → **QA Checklist** for the test steps.
- Mark **Pass / Fail / Blocked** in the Status column.
- Log every failure in the **Bug Report Template** sheet (page, role, browser + size, steps, expected, actual, severity).
- Fill the **Sign-off** sheet when your session is done.

---

## For the owner

- **Share the `.env` privately.** The prompt intentionally blocks the agent from inventing credentials. Never post it in group chat, a PR, or a commit.
- **`npm run smoke` is blocked on purpose** because the shared database is the default. A teammate with their own scratch DB can run it separately.
- To test a **feature branch** instead of `dev`, change step 2 to `git switch <branch>` and add: *"do not commit, do not push, this branch is read-only for you."*
- If a teammate cannot run background processes in their agent, have them run `npm run dev` in a normal terminal after step 6, and skip step 7 in the agent.