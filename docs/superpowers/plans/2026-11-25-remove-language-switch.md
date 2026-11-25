# Remove App Language Switching Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove language switching from the entire app and keep all rendered UI English and left-to-right.

**Architecture:** Remove `LanguageProvider` and `LanguageContext`, replacing context-driven labels and RTL branches with the existing English copy. Declare English/LTR in `index.html` so the document stays stable without runtime language state.

**Tech Stack:** React, TypeScript, Vite, Node.js built-in test runner, React server rendering.

**Spec:** `docs/superpowers/specs/2026-11-25-remove-language-switch-design.md`

## Global Constraints

- Add no dependencies and make no backend changes.
- Do not translate other pages or redesign the login page.
- Existing `collabspace_lang` storage may remain unused; it must no longer affect rendered language or direction.
- Preserve authentication, navigation, theme selection, API behavior, and visual design outside the language control.

## Review Focus

- An old `collabspace_lang=ar` preference cannot change the login copy or document direction; Task 1 tests this with an Arabic preference seed and an `index.html` language/direction assertion.
- No switch control remains on the login screen; Task 1 asserts the target-language labels are absent.
- The unused `Navbar` cannot retain a language switch; Task 1 includes a repository search for language-toggle references.
- Login rendering no longer requires `LanguageProvider`; Task 1 renders it without that provider.
- English login/auth labels remain present; Task 1 asserts the sign-in title, email placeholder, and submit label.

---

### Task 1: Remove app-wide language switching

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/components/layout/AppLayout.tsx`
- Modify: `src/components/layout/Navbar.tsx`
- Modify: `src/components/layout/Sidebar.tsx`
- Modify: `src/pages/auth/LoginPage.tsx`
- Modify: `src/index.css`
- Modify: `index.html`
- Delete: `src/context/LanguageContext.tsx`
- Rename and modify: `tests/auth-language.test.mjs` to `tests/login-page.test.mjs`

**Interfaces:**
- Consumes: Existing English labels, authentication providers, and app navigation.
- Produces: English/LTR UI without language context, switch controls, or RTL-specific layout branches.

- [ ] **Step 1: Write the failing SSR regression test** in `tests/login-page.test.mjs`. Render `LoginPage` inside `StaticRouter`, `ToastProvider`, and `AuthProvider` without `LanguageProvider`, after setting `localStorage.collabspace_lang` to `ar`. Assert the markup contains `Sign In`, `Your Email`, and `Log in`, and does not contain `العربية` or `Switch to Arabic`. Also read `index.html` and assert its `<html>` element declares `lang="en"` and `dir="ltr"`; assert `index.html` and `src/index.css` no longer reference Cairo or `[dir="rtl"]`.
- [ ] **Step 2: Run the test to verify it fails** with the current login page's dependency on `LanguageProvider` or its language control.

Run: `node --test tests/login-page.test.mjs`
Expected: FAIL before the implementation, proving the current page still depends on the language context or renders the switch.

- [ ] **Step 3: Remove language state and references.** Remove `LanguageProvider` from `App.tsx`; restore fixed English copy in `LoginPage.tsx` and `Sidebar.tsx`; remove `useLanguage` usage and language/RTL controls from `AppLayout.tsx` and `Navbar.tsx`; delete `LanguageContext.tsx`; set `dir="ltr"` beside `lang="en"` in `index.html`; remove the Cairo font link and RTL rule from `index.html` and `src/index.css`.
- [ ] **Step 4: Run the regression test** and confirm the login page renders in English without a language provider or switch, even with an Arabic preference stored.

Run: `node --test tests/login-page.test.mjs`
Expected: PASS with all assertions satisfied.

- [ ] **Step 5: Confirm no language-switch implementation remains** in routed or unused UI components.

Run: `rg -n "LanguageProvider|useLanguage|toggleLanguage|collabspace_lang|Cairo|\\[dir=\\"rtl\\"\\]" src index.html`
Expected: No matches.

- [ ] **Step 6: Run the production build** to verify TypeScript and Vite.

Run: `npm run build`
Expected: TypeScript and Vite finish successfully.

- [ ] **Step 7: Commit the focused change** after the checks pass.

```bash
git add docs/superpowers/specs/2026-11-25-remove-language-switch-design.md docs/superpowers/plans/2026-11-25-remove-language-switch.md index.html src/App.tsx src/components/layout/AppLayout.tsx src/components/layout/Navbar.tsx src/components/layout/Sidebar.tsx src/pages/auth/LoginPage.tsx src/index.css src/context/LanguageContext.tsx tests/auth-language.test.mjs tests/login-page.test.mjs
git commit -m "remove app language switching" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```
