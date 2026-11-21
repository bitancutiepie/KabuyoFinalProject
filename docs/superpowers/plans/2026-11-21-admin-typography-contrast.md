# Admin Dashboard Typography & Contrast Elevation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Overhaul the typography and color contrast across the KaBuyo Admin Dashboard to eliminate hard-to-read micro-typography and low-contrast murky grays, bringing the interface into full compliance with Modern Web Accessibility Guidance (WCAG 2.1 AA / APCA).

**Architecture:** Updates `frontend/css/pages/admin-glass.css` and `frontend/css/pages/admin.css` to lift font sizes to 14.5px/13px/12.5px and replace low-contrast grays with crisp Slate/White contrast tiers.

**Tech Stack:** CSS, Modern Web Accessibility (WCAG 2.1 AA / APCA).

**Spec:** Typography and contrast specification as approved.

## Global Constraints
- Monochrome glass design language: no rainbow colors or gradient text.
- Minimum contrast ratio: 4.5:1 for normal text, 3:1 for large text / borders.
- Smallest text floor: 12px minimum (no 8px–11px copy).

---

### Task 1: Update Table and Content Typography in `admin-glass.css`
**Files:**
- Modify: `frontend/css/pages/admin-glass.css`

- [ ] **Step 1: Update table headers, cells, and metadata styles**
  - Set `.grid thead th` to 12.5px, weight 600, color `#cbd5e1`.
  - Set `.grid tbody td` to 14px, color `#f8fafc`.
  - Set `.unit-name`, `.cell-strong`, `.num` to 14.5px, weight 600, color `#ffffff`.
  - Set `.unit-meta`, `.cell-muted` to 13px, color `#cbd5e1`.
- [ ] **Step 2: Update KPI cards and action queue typography**
  - Set `.kpi .value` to 32px, weight 600, color `#ffffff`.
  - Set `.kpi .label` to 13px, weight 600, color `#cbd5e1`.
  - Set `.kpi .hint` to 12.5px, color `#cbd5e1`.
- [ ] **Step 3: Update Test Drive appointments and calendar typography**
  - Set `.appt-main strong` to 14.5px (`#ffffff`), `.appt-main span` and `.appt-time` to 13px (`#cbd5e1`).
  - Set `.cal-col-label` to 12.5px (`#cbd5e1`), `.cal-day-num` to 13.5px.
  - Set `.dossier dt` to 13.5px (`#cbd5e1`), `.dossier dd` to 14px (`#ffffff`).

---

### Task 2: Standardize Fallback Contrast in `admin.css`
**Files:**
- Modify: `frontend/css/pages/admin.css`

- [ ] **Step 1: Replace low-contrast gray references (`#55585e`, `#6b7280`, `#8b8f96`)**
  Replace with `#cbd5e1` or `#94a3b8` to ensure fallback rules don't dim readability.
- [ ] **Step 2: Lift micro font sizes in base `admin.css`**
  Update sub-11px font sizes to minimum 12px–13px.

---

### Task 3: Verification
- [ ] **Step 1: Run `npm run check` and `npm run test:unit`**
- [ ] **Step 2: Visual confirmation on running dev server**
