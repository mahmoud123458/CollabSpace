# CollabSpace Reference Screen Alignment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Align CollabSpace with the supplied reference screens, add a full-page AI chat and profile overview/settings, remove unrepresented UI routes, and remove code comments.

**Architecture:** Keep React, TypeScript, React Router, Tailwind, and existing API services. Reuse existing endpoint-backed data and interactions, change `/chat` from project conversations to the AI chat in the references, and retain only represented standalone workspace routes plus required login/profile access.

**Tech Stack:** React 18, TypeScript, React Router 6, Tailwind CSS 3, Vite 6, Node `node:test` with Vite SSR helpers.

**Spec:** `docs/superpowers/specs/2026-11-27-reference-screen-alignment-design.md`

## Global Constraints

- No backend, database, endpoint, or authentication-contract changes.
- No invented metrics, fake activities, mock chat answers, sample projects, or unsupported profile fields.
- No changes to deployment, GitHub, or Vercel.
- Keep login, and keep Meetings because it is explicitly present in the screenshot navigation.
- Use only current API responses; keep unavailable data absent or explicitly unavailable.
- Preserve legally required copyright and license notices; do not edit Markdown documents or package lockfiles as part of comment cleanup.
- Preserve user changes already in the worktree and do not commit or publish.
- Use test-first development for behavior changes.

## Review Focus

1. **AI endpoint returns no answer or fails:** chat must show an explicit error and never fabricate a success response. Pin in `tests/ai-chat.test.mjs`.
2. **Profile fields or task/file requests are missing:** profile views must distinguish empty, loading, and failed states without mock values. Pin in `tests/profile-pages.test.mjs`.
3. **Removed routes still have links or imports:** no UI action should lead to `/teams`, `/files`, `/admin/*`, `/projects/:id`, or project-chat endpoints. Pin route inventory and browser navigation in Task 1 and Task 7.
4. **Dashboard or Reports omit optional data and zero-valued fields:** only show supported values and preserve zero. Pin in the existing dashboard/report model tests.
5. **Small screens have long labels or a file list:** six primary tabs and profile tabs remain operable at 375px without document overflow. Pin in browser acceptance for Tasks 1 and 3.

---

### Task 1: Reference route inventory and shared navigation

**Files:**
- Modify: `src/App.tsx`
- Create: `src/appRouteModel.ts`
- Modify: `src/components/layout/AppLayout.tsx`
- Modify: `src/pages/projects/ProjectDetailsPage.tsx`
- Delete: `src/components/layout/appNavigationModel.ts`
- Delete: `tests/app-navigation-model.test.mjs`
- Delete: `src/pages/teams/TeamsPage.tsx`
- Delete: `src/pages/files/FilesPage.tsx`
- Delete: `src/pages/admin/UserManagementPage.tsx`
- Delete: `src/pages/admin/AISettingsPage.tsx`
- Delete: `src/pages/admin/AuditLogsPage.tsx`
- Delete: `tests/admin-pages.test.mjs`
- Create: `tests/app-route-inventory.test.mjs`

**Interfaces:**
- Retain primary navigation destinations `/dashboard`, `/projects`, `/kanban`, `/chat`, `/meetings`, and `/reports`.
- Retain `/login`, `/profile`, and `/profile/settings`.
- Remove `/projects/:id`, `/teams`, `/files`, and `/admin/*` from the client route table.
- Keep the un-routed project-details implementation, date fallback model, and tests to preserve the prior start/deadline behavior.
- Remove More navigation, its role-filtered links, the admin profile-menu link, and the Assistant drawer trigger. Keep profile, notifications, search, and sign-out.
- `src/appRouteModel.ts` exports `APP_ROUTES` and `PRIMARY_NAVIGATION`; `App.tsx` and `AppLayout.tsx` consume these constants so route tests cover the actual route inventory.

- [ ] **Step 1: Write a failing route-inventory test**

Add tests that assert `PRIMARY_NAVIGATION` contains the six exact reference destinations in order and `APP_ROUTES` contains only retained route paths. Assert removed standalone paths are absent and `/login` remains the guest route.

- [ ] **Step 2: Run the test and confirm it fails**

Run: `node --test tests/app-route-inventory.test.mjs`
Expected: FAIL because the existing route table includes removed pages and has no reference-screen route inventory.

- [ ] **Step 3: Implement the route inventory and remove unrepresented pages**

Create `src/appRouteModel.ts` with the named route/navigation constants and use them from `App.tsx` and `AppLayout.tsx`. Remove obsolete Teams, global Files, and Admin page files and their tests. Remove the project-details route but retain its source, date fallback model, and regression tests because the user previously requested this behavior. Update the stale Files link in that source to the profile Files view. Preserve dashboard data services for its Teams panel and profile APIs for personal files; do not remove API methods only because a standalone page is gone.

- [ ] **Step 4: Run route tests and build**

Run: `node --test tests/app-route-inventory.test.mjs`
Expected: PASS for retained routes and no More/admin navigation.

Run: `npm run build`
Expected: TypeScript and Vite build succeed with no references to deleted pages.

### Task 2: Full-page AI Chat

**Files:**
- Create: `src/pages/chat/AIChatPage.tsx`
- Create: `src/pages/chat/aiChatModel.ts`
- Create: `tests/ai-chat.test.mjs`
- Delete: `src/pages/chat/ProjectChatPage.tsx`
- Delete: `src/pages/chat/projectChatModel.ts`
- Delete: `tests/project-chat-model.test.mjs`
- Modify: `src/App.tsx`

**Interfaces:**
- `getAIResponseText(response: unknown): string | null` extracts only non-empty response text from supported API response fields.
- `/chat` renders the AI conversation layout and calls `api.askAI(prompt)`; transcript state is page-local and is not presented as persisted.

- [ ] **Step 1: Write failing response-normalization and empty-answer tests**

Add tests for valid `answer`, `response`, and `text` payloads; missing/blank answers return `null`. Assert the model never returns the old success-shaped fallback.

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `node --test tests/ai-chat.test.mjs`
Expected: FAIL because the AI chat model does not exist.

- [ ] **Step 3: Implement the response model and ChatBot page**

Create the full-page empty greeting, message history, and bottom composer shown in the screenshots. Submit through `api.askAI`, display only returned responses, and surface request errors distinctly. Do not retain project selector, overdue audit modes, quick-action chips, unsupported voice features, or mock fallback text.

- [ ] **Step 4: Run AI chat tests and build**

Run: `node --test tests/ai-chat.test.mjs`
Expected: PASS for valid, empty, and missing response payloads.

Run: `npm run build`
Expected: production build succeeds.

### Task 3: Profile Overview, Tasks, Files, and Settings

**Files:**
- Modify: `src/pages/profile/ProfilePage.tsx`
- Create: `src/pages/profile/profilePageModel.ts`
- Create: `tests/profile-pages.test.mjs`
- Modify: `src/App.tsx`
- Modify: `src/components/layout/AppLayout.tsx`
- Modify: `src/pages/dashboard/DashboardPage.tsx`

**Interfaces:**
- `/profile` provides Overview, Tasks, and Files tabs.
- `/profile/settings` uses the existing profile update/avatar endpoints.
- Personal tasks and files continue to use `api.getUserTasks()` and `api.getUserFiles()`; downloads continue to use `downloadFile`.
- `getProfileTasks` and `getProfileFiles` normalize existing response envelopes without hiding request failures.

- [ ] **Step 1: Write failing profile model and view tests**

Test supported task/file response envelopes, missing data behavior, the three profile tabs, settings route, and that absent hours-worked/recent-activity data is not rendered as fabricated content.

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `node --test tests/profile-pages.test.mjs`
Expected: FAIL because the profile currently uses separate Profile/Security tabs and has no Overview page.

- [ ] **Step 3: Implement the profile views and Settings page**

Use the current `User` fields, `created_at`, task data, and file data only. Keep email read-only unless the current API contract explicitly allows changes. Retain the existing name/job title/experience/phone/avatar update behavior; remove the separate password-change tab as specified. Keep loading, error, empty, and download states explicit.

- [ ] **Step 4: Update shell and Dashboard links**

Route the settings control to `/profile/settings`; route profile and Dashboard recent-file links to the correct retained profile view. Remove the Dashboard standalone Teams link but retain its represented Teams data panel.

- [ ] **Step 5: Run profile and dashboard regression tests**

Run: `node --test tests/profile-pages.test.mjs tests/dashboard-report-model.test.mjs`
Expected: PASS; zero-valued dashboard fields remain intact and profile data is not fabricated.

### Task 4: Dashboard and Projects reference layouts

**Files:**
- Modify: `src/pages/dashboard/DashboardPage.tsx`
- Modify: `src/pages/projects/ProjectsListPage.tsx`
- Modify: `src/pages/projects/projectListModel.ts`
- Modify: `tests/dashboard-report-model.test.mjs`
- Modify: `tests/project-list-model.test.mjs`

**Interfaces:**
- Dashboard values remain sourced from `api.getDashboard()` and `getDashboardMetrics`.
- Project search/status/sort behavior remains in `filterAndSortProjects`.
- Recent Files links to profile Files; project rows do not link to the removed detail route.

- [ ] **Step 1: Add failing presentation/model tests**

Cover displayed dashboard panels represented in the reference, the retained file destination, project-list columns and filters, and non-navigation of project rows. Preserve tests for missing, failed, and zero-valued API data.

- [ ] **Step 2: Run focused tests and confirm new assertions fail**

Run: `node --test tests/dashboard-report-model.test.mjs tests/project-list-model.test.mjs`
Expected: existing model behavior remains green; new reference-navigation assertions fail before implementation.

- [ ] **Step 3: Align Dashboard and All Projects**

Match the reference's panel hierarchy, spacing, blue accents, and compact project table. Keep the Teams panel, recent-file list, tasks, upcoming meetings, and Ask AI entry only when supported by live payloads. Keep project creation, search, status filtering, and sorting; remove the unrepresented team filter if it is not shown in the reference screen.

- [ ] **Step 4: Run Dashboard and Projects tests**

Run: `node --test tests/dashboard-report-model.test.mjs tests/project-list-model.test.mjs`
Expected: all assertions pass and no screenshot sample data appears.

### Task 5: Tasks and Reports reference layouts

**Files:**
- Modify: `src/pages/tasks/KanbanPage.tsx`
- Modify: `src/pages/reports/ReportsPage.tsx`
- Modify: `src/pages/reports/reportModel.ts`
- Modify: `tests/kanban-model.test.mjs`
- Modify: `tests/dashboard-report-model.test.mjs`

**Interfaces:**
- Kanban continues to use the current project/task API calls, filters, create/move/assign behavior, and `kanbanModel`.
- Reports continue to normalize live personal, project, task, and team report responses; no data contract changes.

- [ ] **Step 1: Add failing tests for reference-derived reporting behavior**

Add only tests for report values/series that are supported by actual response shapes, zero preservation, and unavailable metrics staying unavailable. Keep existing Kanban selection/menu/column behavior tests.

- [ ] **Step 2: Run focused tests and confirm new assertions fail**

Run: `node --test tests/kanban-model.test.mjs tests/dashboard-report-model.test.mjs`
Expected: existing Kanban tests pass; new report-layout model assertions fail until implemented.

- [ ] **Step 3: Align Tasks and Reports**

Match the task board and report visual hierarchy to the supplied references. Keep current task actions and report categories. Render chart points only from returned time-series data; do not invent percentages, historical comparisons, or dates. Keep loading, empty, and error states distinct.

- [ ] **Step 4: Run Tasks and Reports tests**

Run: `node --test tests/kanban-model.test.mjs tests/dashboard-report-model.test.mjs`
Expected: PASS with no fabricated task or report data.

### Task 6: Remove code comments

**Files:**
- Modify: project-owned source files under `src/`
- Modify: project-owned tests and JavaScript/TypeScript/CSS configuration files that contain comments
- Create: `tests/source-comments.test.mjs`

**Interfaces:**
- No runtime behavior or public API changes.
- Preserve legally required copyright/license notices and all Markdown documentation.

- [ ] **Step 1: Write a failing code-comment inventory test**

Use the installed TypeScript scanner to find comments in project-owned source, test, and configuration files while ignoring strings and regular expressions. Exclude generated files, dependencies, Markdown, and recognized legal notices. Assert that no other comments remain.

- [ ] **Step 2: Run the test and confirm it fails**

Run: `node --test tests/source-comments.test.mjs`
Expected: FAIL because existing source, JSX, CSS, and configuration comments are present.

- [ ] **Step 3: Remove non-legal comments**

Remove line, block, JSX, and CSS comments without changing executable code or formatting unrelated lines.

- [ ] **Step 4: Run the comment test and verify the result**

Run: `node --test tests/source-comments.test.mjs`
Expected: PASS with no explanatory or structural comments remaining.

- [ ] **Step 5: Run the full tests and build**

Run: `node --test`
Expected: all tests pass.

Run: `npm run build`
Expected: production build succeeds.

### Task 7: Full regression and visual acceptance

**Files:**
- Read-only verification across all modified pages, routes, and tests.

- [ ] **Step 1: Run the full test suite**

Run: `node --test`
Expected: all retained and newly added tests pass.

- [ ] **Step 2: Run production build and whitespace check**

Run: `npm run build`
Expected: TypeScript and Vite production build succeed.

Run: `git diff --check`
Expected: no whitespace errors.

- [ ] **Step 3: Browser-check reference routes**

At desktop and 375px, inspect Dashboard, Projects, Tasks, Chat, Meetings, Reports, Profile Overview/Tasks/Files, and Settings. Verify ChatBot success/error/loading behavior, profile navigation/downloads, project/task controls, no horizontal overflow, and removed routes have no remaining links. Do not submit a real AI query if the current account has live side effects; use controlled API interception or a safe test account.

- [ ] **Step 4: Verify removed page inventory and comment cleanup**

Confirm removed paths are absent from the React route table and app navigation, while login and all six screenshot navigation paths remain. Confirm only legal comment notices remain in project code.

### Task 8: Correct Dashboard reference mismatch

**Files:**
- Modify: `src/pages/dashboard/DashboardPage.tsx`
- Modify: `src/pages/dashboard/dashboardModel.ts`
- Modify: `tests/dashboard-report-model.test.mjs`
- Read: `src/pages/chat/aiChatModel.ts`

**Interfaces:**
- Dashboard cards use only `overview.tasks.pending`, `in_progress`, `completed`, and `completion_rate`.
- The Project overview line chart uses the existing monthly `project_overview.data[].projects` values.
- Team selection and member progress use the existing teams and members payload; meeting participants use the existing meeting payload.
- Dashboard AI replies use the shared response parser; meeting dates and participants tolerate the response shapes in the repository's dashboard sample.
- Existing API-backed panels and controls remain functional; do not copy screenshot values or add nonfunctional dropdowns.

- [ ] **Step 1: Add failing metric and chart-series tests**

Assert metric mapping uses the four screenshot metrics and preserves zero. Assert the project chart series is derived from monthly API data, keeps the provided year/month order, and does not invent values for missing data. Assert team selection resolves only to a team returned by the dashboard API, meeting dates fall back to `date`, and malformed participants are ignored safely.

- [ ] **Step 2: Run focused tests and confirm they fail**

Run: `node --test tests/dashboard-report-model.test.mjs`
Expected: FAIL because the dashboard model currently exposes Total/Active/Overdue metrics and no project chart series.

- [ ] **Step 3: Implement the screenshot composition using live data**

Change the top row to Pending Tasks, In Progress, Completed, and Completion Rate. Replace paired task bars with a responsive blue project-count line/area chart, use the reference's 6/3/3 middle-row proportions, and rename the task panel to Tasks. Keep the four lower panels and all displayed values backed by the existing dashboard response. Use a functional team selector and render returned team members/meeting participants where available. Normalize optional meeting dates and participant objects before rendering. Reuse the shared AI response parser. Match the reference panel density with responsive minimum heights and a multiline Ask AI composer. Show the aggregate project scope as a label rather than a fake filter.

- [ ] **Step 4: Run focused tests**

Run: `node --test tests/dashboard-report-model.test.mjs`
Expected: PASS for the new metric and chart-series behavior plus existing report regressions.

- [ ] **Step 5: Run full regression and build**

Run: `node --test`
Expected: all tests pass.

Run: `npm run build`
Expected: production build succeeds.
