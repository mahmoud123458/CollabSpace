# CollabSpace Visual Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle every existing CollabSpace route to match the supplied blue-and-light UI references while preserving current routes, API behavior, permissions, and interactions.

**Architecture:** Keep the existing React Router pages, API services, contexts, and `AppLayout`. Establish the shared blue visual system and secondary navigation first, then restyle the dashboard, chat, the remaining workflow screens, and account/administration screens in page-sized groups. Do not change data flow or endpoint semantics as part of this visual pass.

**Tech Stack:** React 18, TypeScript, React Router 6, Tailwind CSS 3, Vite 6, Node `node:test` with Vite SSR helpers.

**Spec:** `docs/superpowers/specs/2026-11-26-collabspace-visual-redesign-design.md`

## Global Constraints

- Use the existing React, TypeScript, Router, API service, and `node:test`/Vite SSR patterns in the repository.
- Do not add dependencies, backend endpoints, database changes, or product capabilities.
- Keep all current routes, API calls, permissions, and working interactions.
- Use only API response fields for dashboard metrics and chart data; never invent values or persistence.
- Keep loading, error, and empty states distinct and truthful.
- Preserve accessible labels, keyboard use, focus indicators, readable contrast, and responsive navigation.
- Preserve the uncommitted project-date fallback changes in `ProjectDetailsPage.tsx`, `projectDetailsModel.ts`, and `tests/project-details-model.test.mjs`.
- Keep supplied reference files outside the repository unless a specific asset is deliberately selected as product content.

## File Map

- `tailwind.config.js`: align the existing `brand` color scale to the reference's blue accent.
- `src/index.css`: establish shared base colors, canvas, and type defaults without adding a styling dependency.
- `src/components/layout/AppLayout.tsx`: update the shared header and responsive navigation while preserving existing search, notifications, assistant, account, and sign-out actions.
- `src/components/layout/appNavigationModel.ts` (new): provide the role-filtered secondary route list used by the More menu.
- `tests/app-navigation-model.test.mjs` (new): verify secondary route visibility for members, project managers, and admins.
- `src/pages/dashboard/DashboardPage.tsx`: restyle and arrange the existing API-backed dashboard panels.
- `src/pages/chat/ProjectChatPage.tsx`: restyle the project-channel two-pane chat and make it usable on mobile.
- `src/pages/projects/ProjectsListPage.tsx`, `src/pages/projects/ProjectDetailsPage.tsx`, `src/pages/tasks/KanbanPage.tsx`, `src/pages/teams/TeamsPage.tsx`: restyle primary work-management pages without changing request or mutation behavior.
- `src/pages/meetings/MeetingsPage.tsx`, `src/pages/files/FilesPage.tsx`, `src/pages/reports/ReportsPage.tsx`: restyle operational pages and preserve existing actions.
- `src/pages/auth/LoginPage.tsx`, `src/pages/profile/ProfilePage.tsx`, `src/pages/admin/UserManagementPage.tsx`, `src/pages/admin/AISettingsPage.tsx`, `src/pages/admin/AuditLogsPage.tsx`: restyle account and administration pages.
- Existing model tests remain the regression checks for their respective API-data and interaction logic; do not rewrite them just to test CSS.

## Review Focus

1. **Small screens and long navigation labels:** More and account menus must remain reachable without horizontal clipping; check at 375px and desktop width in a browser.
2. **Role-specific navigation:** Members see only Teams and Files in More; project managers additionally see Audit Logs; admins see all permitted admin routes. Pin with `tests/app-navigation-model.test.mjs`.
3. **Missing, empty, zero, or failed dashboard data:** Cards and chart must display only returned values and must not imply a successful request on failure. Run `tests/dashboard-report-model.test.mjs` and inspect loading/error/empty states.
4. **Chat project changes while requests are in flight:** Messages must not leak between project panes and existing drafts remain intact. Run `tests/project-chat-model.test.mjs` and browser-check selecting projects on desktop and mobile.
5. **Existing record details and operation errors:** Missing project dates, nested project data, file download/upload, and meeting calendar states must remain correct. Run the project-details, project-list, file, and meeting test files listed in the owning tasks.

---

### Task 1: Shared color system and navigation

**Files:**
- Modify: `tailwind.config.js`
- Modify: `src/index.css`
- Modify: `src/components/layout/AppLayout.tsx`
- Create: `src/components/layout/appNavigationModel.ts`
- Create: `tests/app-navigation-model.test.mjs`

**Interfaces:**
- Produces `getSecondaryNavigation(isAdmin: boolean, isPM: boolean): NavigationItem[]`, where each item has `to: string` and `label: string`.
- The More menu contains Teams and Files for all authenticated users, `/admin/audit-logs` for admins and project managers, and `/admin/users` plus `/admin/ai-settings` for admins. Profile remains in the account menu.
- Primary navigation order is Dashboard, Projects, Tasks, Chats, Meetings, Reports. Keep all existing shell actions.

- [x] **Step 1: Write failing role-visibility tests**

Add tests named `shows workspace routes to all users` and `shows only permitted administration routes` in `tests/app-navigation-model.test.mjs`. Assert exact `to` order for a standard member, a project manager, and an admin.

- [x] **Step 2: Run the tests and confirm they fail because the navigation model is missing**

Run: `node --test tests/app-navigation-model.test.mjs`
Expected: FAIL because the imported model/helper is not defined.

- [x] **Step 3: Implement the secondary route model and wire it into AppLayout**

Create `getSecondaryNavigation` in `src/components/layout/appNavigationModel.ts`. Add an accessible More menu in `AppLayout` using `isAdmin` and `isPM`; retain existing account-menu behavior and make the menu keyboard-dismissable. Align the header with the six reference tabs and keep every current route discoverable.

- [x] **Step 4: Align shared colors and base styles**

Set the Tailwind `brand-600` color to `#0062FF` and update its surrounding `brand` shades to a coherent blue scale. Establish the shared light canvas and surface defaults in `src/index.css`; retain the existing font stack and dark-mode support.

- [x] **Step 5: Run navigation tests and build**

Run: `node --test tests/app-navigation-model.test.mjs`
Expected: PASS for member, PM, and admin route visibility.

Run: `npm run build`
Expected: TypeScript and Vite production build succeed.

- [x] **Step 6: Browser-check navigation at desktop and mobile widths**

At 1280px and 375px, verify primary tabs, More, account menu, active route treatment, Escape dismissal, and access to Teams, Files, Profile, and permitted administration routes. Verify no horizontal clipping.

### Task 2: Dashboard reference layout

**Files:**
- Modify: `src/pages/dashboard/DashboardPage.tsx`
- Read-only regression coverage: `tests/dashboard-report-model.test.mjs`

**Interfaces:**
- Consumes the existing `DashboardData`, `getDashboardMetrics`, API service, and Toast context.
- Produces a reference-inspired summary row, activity visualization, and panels for projects, files, tasks, teams, meetings, and Ask AI; no API contract changes.

- [x] **Step 1: Restyle the dashboard content using the shared surfaces and reference layout**

Rearrange the existing panels into a compact metric row, a wide project/activity chart, and cards for active projects and recent files, followed by task, team, meeting, and Ask AI panels. Use the blue accent and neutral page canvas. Keep API-backed values, current links, chart labels, AI submission, and existing loading/error/empty states. Use reference metric labels only where the response provides matching data.

- [x] **Step 2: Run dashboard/report regression tests**

Run: `node --test tests/dashboard-report-model.test.mjs`
Expected: PASS with no changes to model semantics.

- [x] **Step 3: Run the production build and inspect dashboard states**

Run: `npm run build`
Expected: build succeeds. In a browser, inspect populated, empty, and failed dashboard states; confirm no placeholder metric or chart data appears.

### Task 3: Project chat reference layout

**Files:**
- Modify: `src/pages/chat/ProjectChatPage.tsx`
- Read-only regression coverage: `tests/project-chat-model.test.mjs`

**Interfaces:**
- Retain the current project channel model and `getProjectMessages`/`sendMessage` flows.
- Desktop uses a project list and selected project conversation pane. Mobile adds a list/detail transition without introducing direct messages, inbox data, unread status, or attachment controls.

- [x] **Step 1: Restyle the desktop chat view to match the supplied two-pane reference**

Update the project list, selected-project header, message history, and composer using the shared design system. Preserve search, API response order, errors, empty states, sent-message behavior, and request isolation.

- [x] **Step 2: Add a mobile list/detail transition**

At narrow widths, show either project selection or the selected conversation at a time; provide an accessible control to return to the project list. Keep the desktop split-pane view at wide widths.

- [x] **Step 3: Run chat regression tests and build**

Run: `node --test tests/project-chat-model.test.mjs`
Expected: PASS, including project-switch send isolation.

Run: `npm run build`
Expected: build succeeds.

- [x] **Step 4: Browser-check project selection and messaging**

At desktop and 375px, verify project search/selection, mobile back-to-list flow, loading and empty messages, message sending, and no cross-project message display. Use an authenticated test session; do not send real messages if only a live account is available.

### Task 4: Project, task, and team pages

**Files:**
- Modify: `src/pages/projects/ProjectsListPage.tsx`
- Modify: `src/pages/projects/ProjectDetailsPage.tsx`
- Modify: `src/pages/tasks/KanbanPage.tsx`
- Modify: `src/pages/teams/TeamsPage.tsx`
- Regression tests: `tests/project-list-model.test.mjs`, `tests/project-details-model.test.mjs`

**Interfaces:**
- Keep existing route params, data models, service calls, form submissions, filters, task actions, and role checks.
- Reuse the shared color, card, heading, table/list, and responsive spacing conventions; do not change API behavior.

- [x] **Step 1: Restyle projects list and project details**

Apply consistent headings, filters, cards/tables, status indicators, dates, and responsive layouts while preserving current project actions and truthful loading/error/empty states. Preserve the existing missing-date fallback and nested response handling.

- [x] **Step 2: Restyle Tasks/Kanban and Teams**

Apply the same visual language to board columns, task cards, team/member lists, forms, and menus. Keep selection, task menus, assignments, and team actions behavior unchanged.

- [x] **Step 3: Run project regression tests and build**

Run: `node --test tests/project-list-model.test.mjs tests/project-details-model.test.mjs`
Expected: PASS, including the uncommitted project-date fallback regression.

Run: `npm run build`
Expected: build succeeds.

- [x] **Step 4: Browser-check project, task, and team workflows**

Verify project search/filter and navigation to details, displayed start/deadline values when present, task selection and menus, and team page actions at desktop and mobile widths.

### Task 5: Meetings, files, and reports

**Files:**
- Modify: `src/pages/meetings/MeetingsPage.tsx`
- Modify: `src/pages/files/FilesPage.tsx`
- Modify: `src/pages/reports/ReportsPage.tsx`
- Regression tests: `tests/meeting-calendar.test.mjs`, `tests/file-model.test.mjs`, `tests/file-download-util.test.mjs`, `tests/download-file.test.mjs`, `tests/dashboard-report-model.test.mjs`

**Interfaces:**
- Keep existing endpoint contracts, calendar calculations, upload/download behavior, report data models, and error handling.
- Use the shared page/card/form/table conventions without inventing file or report data.

- [x] **Step 1: Restyle Meetings and Files**

Update calendar headers and meeting cards/forms, then file filters, lists, and upload surfaces. Preserve date navigation, scheduling, file selection/upload/download, API authorization, and loading/error/empty states.

- [x] **Step 2: Restyle Reports**

Apply the shared design to report summaries, charts, tabs, and tables. Keep values tied to existing report responses; retain explicit missing-data and request-failure behavior.

- [x] **Step 3: Run meetings, files, and reports tests**

Run: `node --test tests/meeting-calendar.test.mjs tests/file-model.test.mjs tests/file-download-util.test.mjs tests/download-file.test.mjs tests/dashboard-report-model.test.mjs`
Expected: PASS, with no change to service semantics.

- [x] **Step 4: Run the production build and browser-check operations**

Run: `npm run build`
Expected: build succeeds. In a browser, verify calendar navigation and meeting form, file filtering/upload/download controls, report tabs, and visible error/empty states. Avoid live mutations unless using a test account.

### Task 6: Login, profile, and administration pages

**Files:**
- Modify: `src/pages/auth/LoginPage.tsx`
- Modify: `src/pages/profile/ProfilePage.tsx`
- Modify: `src/pages/admin/UserManagementPage.tsx`
- Modify: `src/pages/admin/AISettingsPage.tsx`
- Modify: `src/pages/admin/AuditLogsPage.tsx`
- Regression tests: `tests/login-page.test.mjs`

**Interfaces:**
- Retain authentication, profile updates, role restrictions, settings mutations, audit-data requests, and existing navigation behavior.
- Use the same blue accent, neutral canvas, white surfaces, consistent form states, and responsive layouts.

- [x] **Step 1: Restyle Login and Profile**

Keep login validation, OAuth/reset flows, profile editing, account actions, and error messages unchanged while applying the shared visual system.

- [x] **Step 2: Restyle administration pages**

Apply the same page headers, cards, tables, forms, and feedback states to user management, AI settings, and audit logs. Preserve role checks and existing mutation behavior.

- [x] **Step 3: Run login regression tests and build**

Run: `node --test tests/login-page.test.mjs`
Expected: PASS for existing login validation and request behavior.

Run: `npm run build`
Expected: build succeeds.

- [x] **Step 4: Browser-check account and role-restricted routes**

Verify login layout, profile form states, admin links visibility for member/PM/admin roles, and administration route access when an authenticated test session is available. Do not use the live account for state-changing tests.

### Task 7: Full regression and visual acceptance

**Files:**
- Read-only verification across all modified pages and current regression tests.

- [x] **Step 1: Run the full test suite**

Run: `node --test`
Expected: all tests pass, including the new secondary-navigation tests and all existing model/API-flow tests.

- [x] **Step 2: Run the production build and whitespace check**

Run: `npm run build`
Expected: TypeScript and Vite build succeed.

Run: `git diff --check`
Expected: no whitespace errors.

- [x] **Step 3: Review all routes against the visual acceptance criteria**

At desktop and mobile widths, inspect `/login`, every protected route, More/account menus, loading/error/empty states, and key links/actions. Confirm all route access remains role-aware and no live values were replaced by mock content. Record routes that could not be checked because an authenticated browser session was unavailable.
