# Short Design Doc: Admin Car Dialog Centering & Glassmorphism 2.0

- **Date**: 2026-11-21
- **Status**: Approved by User ("Approve and build it now")
- **Topic**: Admin Inventory Add/Edit Car Modal (`#car-dialog`)

## 1. Intent & Why
- Fix the bug where `<dialog class="adm-dialog" id="car-dialog">` opens pinned to the top-left of the viewport instead of centered.
- Bring `#car-dialog` in line with the KaBuyo Glassmorphism 2.0 design language (frosted gradient surface, backdrop blur scrim, ambient rim lighting, and smooth entrance animation).

## 2. Root Cause Analysis
- In `frontend/css/base/styles.css` line 54, the universal reset `*, *::before, *::after { margin: 0; }` overrides the HTML user-agent `<dialog:modal>` stylesheet rule (`margin: auto;`).
- Because `.adm-dialog` in `admin.css` and `admin-glass.css` had no explicit centering properties (`margin: auto; position: fixed; inset: 0;`), the browser positioned the modal at `(0, 0)` at the top-left.

## 3. Approaches Considered
- **Approach 1 (Selected)**: Apply native `<dialog>` centering (`position: fixed; inset: 0; margin: auto;`) and port the proven `.kb-modal-dialog` Glassmorphism 2.0 tokens (frosted glass surface, rim gradient, 28px blur, `kbModalPop` entrance animation, and blurred backdrop scrim).
- **Approach 2 (Rejected)**: Transform translation (`top: 50%; left: 50%; transform: translate(-50%, -50%)`) — risks subpixel blurriness and clashes with scale transforms during animations.

## 4. Scope of Changes
- `frontend/css/pages/admin.css` & `frontend/css/pages/admin-glass.css`:
  - Update `.adm-dialog` with `position: fixed; inset: 0; margin: auto; max-height: calc(100vh - 48px); overflow-y: auto;`.
  - Add glass gradient fill, rim lighting (`box-shadow` + `inset 0 1px 0 rgba(255, 255, 255, 0.22)`), and backdrop blur.
  - Add `kbModalPop` animation on `[open]`.
  - Add `::backdrop` styling with `-webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); background: rgba(6, 7, 8, 0.76);`.
- Verification via `npm run check`, `npm run test:unit`, and `npm run smoke`.
