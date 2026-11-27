# Reports Responsive Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Reports page readable and usable on phone, tablet, and desktop widths.

**Architecture:** Keep the existing React page and Tailwind responsive utilities. Adjust only Reports page layout classes, containing dense chart overflow inside its chart, and preserving desktop presentation.

**Tech Stack:** React, TypeScript, Tailwind CSS, Node test runner, Vite.

**Spec:** `docs/superpowers/specs/2026-11-27-reports-responsive-design.md`

## Global Constraints

- Do not change report calculations, API calls, CSV contents, or desktop behavior.
- Use the existing React and Tailwind patterns; do not add dependencies.
- Keep project filters and report controls accessible.

## Review Focus

- At 320px, cards, form controls, and page must not cause horizontal overflow; verify in a narrow viewport.
- At 375px, date inputs must fit and remain operable; verify in a phone viewport.
- At 768px, summary cards must use available width without clipped content; verify at tablet width.
- With many teams, chart scrolling must stay inside the chart and not widen the page; verify overflow container boundaries.
- At desktop width, retain the two-column charts and original spacing; verify a wide viewport.

---

### Task 1: Make Reports layout responsive

**Files:**
- Modify: `src/pages/reports/ReportsPage.tsx`
- Test: `tests/dashboard-report-model.test.mjs`

**Interfaces:**
- Consumes: Current report view-model data and Tailwind breakpoints.
- Produces: Responsive layout without changes to report data or interactions.

- [ ] **Step 1: Add a failing rendered-layout test** that checks summary cards and report controls retain their responsive layout wrappers and the team chart keeps overflow contained.
- [ ] **Step 2: Run `node --test tests/dashboard-report-model.test.mjs`** and confirm the new layout assertion fails.
- [ ] **Step 3: Update `ReportsPage.tsx`** with mobile-first spacing, responsive card/chart/form layout, and chart-local overflow; keep desktop layout unchanged.
- [ ] **Step 4: Run the targeted test, then `node --test` and `npm run build`**; verify the page at 320px, 375px, 768px, and desktop width.
- [ ] **Step 5: Commit the responsive page, test, spec, and plan; push the commit to `origin/main`.**
