# Admin Car Dialog Centering & Glassmorphism 2.0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Center the Admin Add/Edit Car modal (`#car-dialog`) natively in the viewport and apply KaBuyo's Glassmorphism 2.0 visual and motion styling.

**Architecture:** Use HTML5 native `<dialog:modal>` centering with `position: fixed; inset: 0; margin: auto;` to permanently override the universal margin reset in `styles.css`. Port proven Glassmorphism 2.0 tokens from `glass-core.css` (`.kb-modal-dialog`) into `admin.css` and `admin-glass.css`, including frosted glass gradients, rim edge lighting, backdrop blur scrim, and smooth pop-in entrance animation.

**Tech Stack:** HTML5 Dialog API, Vanilla CSS, Phosphor Icons.

**Spec:** `docs/superpowers/specs/2026-11-21-admin-car-dialog-glass-design.md`

## Global Constraints

- Monochrome glass only: white and grey, no colored borders or rainbow gradients.
- Contrast tiers must clear WCAG AAA on dark glass (`#ffffff` headings, `#cbd5e1` labels, `#94a3b8` hints).
- Verification order: `npm run check` → `npm run test:unit` → `npm run smoke`.
- Never use `window.confirm()`.

## Review Focus

1. Viewport centering on large displays (1080p, 1440p) and scrolling behavior when viewport height is small.
2. Backdrop blur and dimming scrim covering the full screen and preventing background interactions.
3. Smooth spring animation on open (`kbModalPop`) without subpixel jitter.
4. Clean responsive fallback on mobile devices (`< 768px`).

---

### Task 1: Update `.adm-dialog` Core Centering and Layout in `admin.css`

**Files:**
- Modify: `frontend/css/pages/admin.css:1259-1345`

- [ ] Step 1: Add `position: fixed; inset: 0; margin: auto; max-height: calc(100vh - 48px); overflow-y: auto;` to `.adm-dialog`.
- [ ] Step 2: Ensure `::backdrop` has `position: fixed; inset: 0;` with dark scrim and blur fallback.
- [ ] Step 3: Run `npm run check` to ensure syntax validity.

---

### Task 2: Apply Glassmorphism 2.0 Surface, Rim Lighting, and Animation in `admin-glass.css`

**Files:**
- Modify: `frontend/css/pages/admin-glass.css:1850-1910`

- [ ] Step 1: Add frosted glass gradient background `linear-gradient(150deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.025) 45%, rgba(255, 255, 255, 0.015) 100%), rgba(16, 17, 20, 0.94)`.
- [ ] Step 2: Add rim lighting: `box-shadow: 0 32px 72px -16px rgba(0, 0, 0, 0.9), inset 0 1px 0 rgba(255, 255, 255, 0.22); border: 1px solid rgba(255, 255, 255, 0.16);`.
- [ ] Step 3: Add `kbModalPop` keyframe animation on `.adm-dialog[open]` for smooth elevation on display.
- [ ] Step 4: Add `::backdrop` glass blur: `-webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); background: rgba(6, 7, 8, 0.76);`.

---

### Task 3: Verification & Smoke Test

- [ ] Step 1: Run `npm run check` (all 101 JS files).
- [ ] Step 2: Run `npm run test:unit` (all 29 unit tests).
- [ ] Step 3: Run `npm run smoke` (114 smoke assertions).
- [ ] Step 4: Verify visually in the browser that clicking "Edit vehicle" opens the dialog perfectly in the center with the full glass aesthetic.
- [ ] Step 5: Commit changes to `fix/admin-crud-test-drives`.
