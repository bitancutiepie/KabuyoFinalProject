# Design Specification: Glassmorphism 2.0 Confirmation Modal Component

**Date:** 2026-11-21  
**Author:** Joshua (Sole Maintainer) / Antigravity Assistant  
**Topic:** Unified Glass Confirmation Modal for High-Stakes Actions  
**Context:** Academic Capstone / Final Project Demonstration  

---

## 1. Intent & Why
In the current application, several critical actions (cancelling a vehicle hold, completing a sale, rejecting consignments) rely on browser-native `window.confirm()` popups. These alerts look outdated, pause execution synchronously, and completely clash with the custom dark Glassmorphism 2.0 design language of KaBuyo. Additionally, clicking "Sign out" currently logs users out immediately with no warning.

The intent is to provide an elegant, reusable, asynchronous confirmation dialog (`KabuyoModal.confirm()`) styled strictly under the project's Glassmorphism 2.0 design system with smooth entry/exit animations, ensuring professors and evaluators experience a seamless, modern web app.

---

## 2. Goals & Non-Goals

### Goals
- **Unified Visual Contract**: 100% compliant with `DESIGN.md` and `frontend/css/base/glass-core.css` (monochrome palette, ambient rims, top-layer `<dialog>` element, `#060708` backdrop blur).
- **Smooth Animations**: Hardware-accelerated GPU transitions (scale `0.96` to `1.0`, opacity `0` to `1`, backdrop blur fade).
- **Asynchronous Promise API**: Drop-in async replacement for `window.confirm()` (`const confirmed = await KabuyoModal.confirm({...})`).
- **Targeted High-Stakes Actions**:
  1. `frontend/js/pages/admin.js`: Release vehicle hold (`res-cancel`), complete sale (`res-complete`), reject seller request (`sell-rejected`).
  2. `frontend/js/pages/my-reservations.js`: Cancel active reservation hold, mark reservation complete.
  3. `frontend/js/components/main.js` & `frontend/js/pages/admin.js`: Account Sign Out.
- **Accessibility**: Full keyboard support (Escape key dismisses with `false`, Tab trapping within dialog, autofocus on primary action).

### Non-Goals
- Adding confirmation modals to low-stakes or reversible interactions (e.g., clearing comparison slots, clicking vehicle filters, closing tooltips).
- Introducing third-party modal libraries (SweetAlert, Bootstrap, etc.) — must remain 100% vanilla JavaScript.

---

## 3. Approaches Considered & Selected

- **Approach 1 (Selected): Shared Async Component (`KabuyoModal.confirm()`)**
  - Managed by `frontend/js/components/modal.js` and styled in `frontend/css/base/glass-core.css`.
  - Injects a single reusable `<dialog id="kb-confirm-dialog" class="kb-modal-dialog lg-glass">` into the DOM on demand.
  - Returns a `Promise<boolean>` resolving to `true` on confirmation or `false` on cancel/escape/backdrop click.
  - *Why selected:* Zero code repetition across pages, perfect encapsulation, completely respects vanilla HTML/CSS/JS architecture.

- **Approach 2 (Rejected): Bespoke HTML Dialogs in Each Template**
  - Duplicating markup across `admin/index.html`, `my-reservations.html`, `index.html`.
  - *Why rejected:* High maintenance, risk of visual drift between pages.

- **Approach 3 (Rejected): Monkey-patching `window.confirm`**
  - *Why rejected:* `window.confirm` is fundamentally synchronous and blocking; cannot be cleanly polyfilled with asynchronous DOM animations without breaking execution flow.

---

## 4. Component Specification

### Javascript API (`frontend/js/components/modal.js`)
```javascript
window.KabuyoModal = {
  confirm: function(options) {
    // options:
    // - title: string (e.g., 'Release Reservation Hold?')
    // - message: string (e.g., 'The 48-hour hold will be cancelled and the car will return to the showroom.')
    // - confirmText: string (default: 'Confirm')
    // - cancelText: string (default: 'Cancel')
    // - tone: 'danger' | 'primary' | 'neutral' (default: 'primary')
    // - icon: Phosphor icon class (e.g., 'ph-warning-circle')
    // Returns Promise<boolean>
  }
};
```

### CSS & Animation (`frontend/css/base/glass-core.css`)
- **Dialog Container**:
  - `background: rgba(18, 20, 24, 0.88)`
  - `backdrop-filter: blur(20px)`
  - `border: 1px solid rgba(255, 255, 255, 0.12)`
  - `box-shadow: 0 24px 64px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.16)`
  - `border-radius: 16px`
  - Max-width: `440px`
- **Backdrop**:
  - `background: rgba(6, 7, 8, 0.72)`
  - `backdrop-filter: blur(8px)`
- **Keyframe Animation**:
  - `@keyframes kbModalPop`: `transform: scale(0.96) translateY(8px); opacity: 0;` to `transform: scale(1) translateY(0); opacity: 1;` (duration: `240ms`, ease: `cubic-bezier(0.16, 1, 0.3, 1)`).

---

## 5. Verification Plan
1. **Syntax Check**: `npm run check` across all modified JS files.
2. **Smoke Test Run**: `npm run smoke` to ensure no regression in automated API and page flows.
3. **Manual Browser Test**:
   - Test Sign Out in navigation.
   - Test Cancel/Complete in `my-reservations.html`.
   - Test Hold Release, Sale Completion, and Consignment Rejection in `admin/index.html`.
   - Verify keyboard `Escape` dismisses without taking action.
