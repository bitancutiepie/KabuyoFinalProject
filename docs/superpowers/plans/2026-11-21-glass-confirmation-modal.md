# Glassmorphism 2.0 Confirmation Modal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace crude browser `window.confirm()` popups and protect high-stakes actions (releasing holds, finishing sales, rejecting consignments, signing out) with a unified, animated Glassmorphism 2.0 modal component.

**Architecture:** A reusable vanilla JavaScript component (`KabuyoModal.confirm()`) managing an accessible native HTML `<dialog>` element styled strictly with KaBuyo's Glassmorphism 2.0 design tokens (`--lg-*`) and GPU-accelerated enter/exit animations.

**Tech Stack:** Vanilla JavaScript (IIFE, CommonJS/ES5/ES6 baseline), HTML5 `<dialog>`, CSS3 Glassmorphism (`backdrop-filter: blur()`, CSS keyframes), Phosphor Icons.

**Spec:** [docs/superpowers/specs/2026-11-21-glass-confirmation-modal-design.md](file:///D:/KabuyoFinalProject/docs/superpowers/specs/2026-11-21-glass-confirmation-modal-design.md)

---

## Global Constraints

- Monochrome palette only: `#ffffff` for titles/accents, `#b6bdc4` / `#b3bac1` for body text, `#060708` for backdrop.
- Danger actions use subtle red accent outline/rim or red tinted button (`#e05252`), never blinding saturated blocks.
- Every button gets a Phosphor icon (`ph-*`) positioned left of the label.
- Native `<dialog>` top-layer API used for built-in keyboard trap and native `close()` event.
- No third-party UI libraries or frameworks (no jQuery, SweetAlert, or Bootstrap).

---

## Review Focus

1. **Backdrop click or Escape key dismissal**: User clicks the backdrop or presses `ESC` -> Modal dismisses and the Promise resolves to `false` without triggering the destructive action.
2. **Double-trigger prevention**: Rapid clicking on the confirm button while the async action executes -> Confirm button disables and prevents duplicate requests.
3. **Focus restoration**: Closing the modal -> Focus returns to the triggering button or body, keeping screen readers and keyboard users oriented.
4. **Offline / Fallback Resilience**: If `KabuyoModal` is unexpectedly unavailable on a page, fall back safely to `window.confirm()` so actions never silently hang.
5. **Mobile Viewport Scaling**: On screens `< 480px`, modal stays centered with comfortable touch targets (minimum 44px height).

---

## Tasks

### Task 1: Core Modal Component & Glass Styles

**Files:**
- Create: `frontend/js/components/modal.js`
- Modify: `frontend/css/base/glass-core.css`
- Test: `tests/unit/modal-contract.test.js`

**Interfaces:**
- Produces: `window.KabuyoModal.confirm({ title, message, confirmText, cancelText, tone, icon }) -> Promise<boolean>`

- [ ] **Step 1: Write the failing unit test for modal contract**
  In `tests/unit/modal-contract.test.js`, test that the modal module defines `window.KabuyoModal.confirm`, validates options, and handles resolutions.
- [ ] **Step 2: Run test to verify it fails**
  Run: `node tests/unit/modal-contract.test.js`
  Expected: FAIL (`Cannot find module` or `KabuyoModal undefined`).
- [ ] **Step 3: Implement `frontend/js/components/modal.js` and CSS in `glass-core.css`**
  - Create `<dialog id="kb-confirm-dialog" class="kb-modal-dialog">` with title, message, icon, confirm/cancel buttons.
  - Implement Promise lifecycle: resolve `true` on confirm, resolve `false` on cancel / ESC / backdrop click.
  - Add `@keyframes kbModalPop` and `.kb-modal-dialog` glass styles in `frontend/css/base/glass-core.css`.
- [ ] **Step 4: Run unit test to verify it passes**
  Run: `node tests/unit/modal-contract.test.js`
  Expected: PASS.
- [ ] **Step 5: Commit Task 1**
  ```bash
  git add frontend/js/components/modal.js frontend/css/base/glass-core.css tests/unit/modal-contract.test.js
  git commit -m "feat(ui): add glassmorphism confirmation modal component"
  ```

---

### Task 2: Wire Modal in Buyer Portal (`my-reservations.html`)

**Files:**
- Modify: `frontend/my-reservations.html`
- Modify: `frontend/js/pages/my-reservations.js:525-560`

**Interfaces:**
- Consumes: `window.KabuyoModal.confirm(options)`

- [ ] **Step 1: Add script tag to `frontend/my-reservations.html`**
  Add `<script src="js/components/modal.js"></script>` before `js/pages/my-reservations.js`.
- [ ] **Step 2: Update `cancelReservation` & `completeReservation` in `my-reservations.js`**
  Replace `window.confirm(...)` with `await window.KabuyoModal.confirm(...)`.
- [ ] **Step 3: Check syntax and run unit tests**
  Run: `npm run check`
  Expected: All files parse without syntax errors.
- [ ] **Step 4: Commit Task 2**
  ```bash
  git add frontend/my-reservations.html frontend/js/pages/my-reservations.js
  git commit -m "feat(reservations): use glass confirmation modal for hold release and completion"
  ```

---

### Task 3: Wire Modal in Admin Dashboard (`admin/index.html`)

**Files:**
- Modify: `frontend/admin/index.html`
- Modify: `frontend/js/pages/admin.js:985-1035, 1270-1285`

**Interfaces:**
- Consumes: `window.KabuyoModal.confirm(options)`

- [ ] **Step 1: Add script tag to `frontend/admin/index.html`**
  Add `<script src="../js/components/modal.js"></script>` before `js/admin.js`.
- [ ] **Step 2: Update `runAction` & `setReservation` in `admin.js`**
  Replace `window.confirm` for `res-complete`, `res-cancel`, and `sell-rejected` with `await window.KabuyoModal.confirm(...)`.
- [ ] **Step 3: Update Admin Sign Out in `admin.js`**
  In the `#adm-logout` click handler, prompt confirmation before calling `api().auth.logout()`.
- [ ] **Step 4: Verify syntax and regression**
  Run: `npm run check`
  Expected: PASS.
- [ ] **Step 5: Commit Task 3**
  ```bash
  git add frontend/admin/index.html frontend/js/pages/admin.js
  git commit -m "feat(admin): replace native confirms with glass confirmation modal"
  ```

---

### Task 4: Wire Modal for Global Navigation Sign Out (`main.js`)

**Files:**
- Modify: `frontend/js/components/main.js:195-215`
- Modify: All public pages loading `main.js` to also load `js/components/modal.js` if not already loaded (`index.html`, `cars.html`, `car-details.html`, `compare.html`, `sell.html`, `contact.html`, `buyer-dashboard.html`, `test-drive.html`).

**Interfaces:**
- Consumes: `window.KabuyoModal.confirm(options)`

- [ ] **Step 1: Include `js/components/modal.js` in public pages**
  Ensure `<script src="js/components/modal.js"></script>` loads before `js/components/main.js`.
- [ ] **Step 2: Update Sign Out click handler in `main.js`**
  Prompt confirmation: "Are you sure you want to sign out of your account?" with confirm button "Sign Out".
- [ ] **Step 3: Check syntax across all files**
  Run: `npm run check`
  Expected: PASS.
- [ ] **Step 4: Commit Task 4**
  ```bash
  git add frontend/js/components/main.js frontend/*.html
  git commit -m "feat(auth): add confirmation modal to user sign out"
  ```

---

### Task 5: End-to-End Verification & Smoke Test

**Files:**
- Test: `npm run smoke`

- [ ] **Step 1: Run complete check & smoke test**
  Run: `npm test` (`npm run check` + `npm run smoke`).
  Expected: All 99+ JS files parse, 112/112 smoke assertions pass.
- [ ] **Step 2: Manual UI smoke verification**
  Verify modal styling, animation, keyboard ESC dismissal, and backdrop click on `http://localhost:5000/my-reservations.html` and `http://localhost:5000/admin/index.html`.
