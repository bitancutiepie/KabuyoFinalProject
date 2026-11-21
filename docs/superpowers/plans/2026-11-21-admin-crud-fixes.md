# Admin Dashboard CRUD Fixes & Test Drive Stabilization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix Admin Dashboard Test Drive date serialization/calendar crashes, resolve inventory form validation casing errors, and add the missing soft-delete (Hide car) UI action with confirmation modals.

**Architecture:** Modifies the admin repository query to output MySQL formatted ISO date strings, updates the frontend admin modal markup and controller to handle lowercase body types and soft-deletion, and extends the smoke test suite to lock in admin test-drive invariants.

**Tech Stack:** CommonJS, Node.js native test runner, Express, MySQL 8 / TiDB, vanilla JS, Phosphor icons.

**Spec:** Option 1 as approved in conversation.

## Global Constraints
- Preserve soft-delete semantics: `status = 'hidden'`. No physical `DELETE FROM cars`.
- Use `KabuyoModal.confirm` for destructive actions; native `window.confirm` is strictly forbidden.
- Follow verification order: `npm run check` -> `npm run test:unit` -> `npm run smoke`.

---

### Task 1: Fix Test Drive Date Serialization in Backend Admin Repository
**Files:**
- Modify: `backend/src/modules/admin/admin-repository.js`

- [ ] **Step 1: Update `listTestDrives` SQL to format `preferred_date`**
  Add `DATE_FORMAT(t.preferred_date, '%Y-%m-%d') AS preferred_date_str` to the `SELECT` projection.
- [ ] **Step 2: Map `preferredDate` safely to ISO date string**
  Use `row.preferred_date_str || (row.preferred_date ? (row.preferred_date instanceof Date ? row.preferred_date.toISOString().slice(0, 10) : String(row.preferred_date).slice(0, 10)) : null)`.
- [ ] **Step 3: Verify output format via node script**
  Run inline node script to verify `preferredDate` is `'YYYY-MM-DD'`.

---

### Task 2: Align Inventory Form Options and Pre-selection
**Files:**
- Modify: `frontend/admin/index.html`
- Modify: `frontend/js/pages/admin.js`

- [ ] **Step 1: Lowercase bodyType option values in `frontend/admin/index.html`**
  Change values in `<select name="bodyType">` to `sedan`, `suv`, `hatchback`, `pickup`, `mpv`, `van`, `coupe`, `wagon`.
- [ ] **Step 2: Remove unsupported `lpg` option from `fuel` select**
- [ ] **Step 3: Update `openCarDialog` and `bindCarDialog` in `frontend/js/pages/admin.js`**
  Ensure bodyType is lowercased upon dialog population and form submission.

---

### Task 3: Add Vehicle Soft-Delete / Hide Action in Admin UI
**Files:**
- Modify: `frontend/js/pages/admin.js`

- [ ] **Step 1: Add eye-slash hide action button in `renderInventory`**
  Show button for cars where `car.status !== 'hidden'`.
- [ ] **Step 2: Wire `'car-hide'` in `ACTIONS`**
  Invoke `api().admin.hideCar(id)`.
- [ ] **Step 3: Wire `'car-hide'` in `CONFIRM`**
  Configure `KabuyoModal.confirm` modal options.
- [ ] **Step 4: Protect test drive click handler against invalid date formats**
  Add guard check in `td-list` click event listener.

---

### Task 4: Automated Verification in Smoke Tests
**Files:**
- Modify: `scripts/smoke.js`

- [ ] **Step 1: Add assertion for `GET /api/admin/test-drives` in `scripts/smoke.js`**
  Assert 200 OK and that items return valid `preferredDate` strings (`/^\d{4}-\d{2}-\d{2}$/`).
- [ ] **Step 2: Run verification sequence**
  Execute `npm run check`, `npm run test:unit`, and `npm run smoke`.
