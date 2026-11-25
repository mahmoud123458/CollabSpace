# Functional Controls Reliability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make visible controls across every current CollabSpace route produce a real, observable result without inventing API capabilities or success.

**Architecture:** Keep the existing React pages and API service. Add small page-level model helpers for behavior that can be tested without a browser, connect the affected pages to existing endpoints, and remove inert or unsupported affordances rather than simulating persistence. Validate complete interaction flows in the integrated browser with intercepted API responses.

**Tech Stack:** React 18, TypeScript, React Router 6, Vite, existing API service, Node.js `node:test`.

**Spec:** `docs/superpowers/specs/2026-11-25-functional-controls-design.md`

## Global Constraints

- Use the existing API only; do not add endpoints, database changes, dependencies, or fake persistence.
- Do not show sample data, fabricated AI answers, or success messages after failed or unmade requests.
- Preserve existing working workflows and visual design; remove or clearly disable unsupported actions.
- API failures must be visible, and empty results must remain distinct from loading and error states.
- Run the repository's existing tests with `node --test` and production build with `npm run build`.
- Load TypeScript helper modules in Node tests through the existing Vite middleware SSR pattern in `tests\login-page.test.mjs`; do not add a test dependency.

## Review Focus

1. Failed or empty API responses must not become fake rows or success-shaped values — tests: project-list and dashboard/report model tests (Tasks 1–2), plus browser failure-state checks (Tasks 3–6).
2. Search terms containing spaces, ampersands, or non-ASCII text must survive URL encoding and filtering — test: `buildProjectsSearchUrl encodes trimmed query` (Task 1).
3. Date-only meeting values and month/week boundaries must not shift dates or omit the visible first/last day — tests: `parseMeetingDate preserves calendar day` and `buildCalendarDays covers week and month boundaries` (Task 3).
4. No project selected or no file selected must not submit an invalid upload or meeting — browser checks for disabled/validated submission (Tasks 3–4).
5. Switching projects quickly or an API request failing must not show messages from the wrong chat or clear an unsent draft — browser checks for stale responses and send failure (Task 5).

---

### Task 1: Project Search, Filtering, and Sorting

**Files:**
- Create: `src/pages/projects/projectListModel.ts`
- Modify: `src/pages/projects/ProjectsListPage.tsx`
- Modify: `src/components/layout/AppLayout.tsx`
- Test: `tests/project-list-model.test.mjs`

**Interfaces:**
- Produces `filterAndSortProjects(projects: Project[], filters: { query: string; status: string; sort: 'newest' | 'oldest'; team?: string }): Project[]`.
- Produces `buildProjectsSearchUrl(query: string): string`, returning `/projects?search=<encoded trimmed query>`.
- Consumes the existing `api.getProjects` response and `Project` type.

- [ ] **Step 1: Write the failing model tests**

Add tests named `filters projects by case-insensitive query and status without mutating input`, `filters projects by available team`, `sorts dated projects newest-first and oldest-first`, and `buildProjectsSearchUrl encodes trimmed query`. Assert that the first returns only the matching project ID, the team case returns only projects with that team, the source ID order is unchanged, and the URL for ` München & beta ` is `/projects?search=M%C3%BCnchen%20%26%20beta`.

- [ ] **Step 2: Run the tests and verify the expected failures**

Run: `node --test tests\project-list-model.test.mjs`
Expected: FAIL because the model exports do not exist.

- [ ] **Step 3: Implement the project list model**

Filter on `title || name`, compare status/team without case sensitivity, sort by `created_at`, and keep undated projects after dated projects. Read team names from the existing `Project.teams` array or comma-separated string. Do not mutate the input array.

- [ ] **Step 4: Connect the project page and shared search**

Submit the header search to the helper URL, initialize the project search from `useSearchParams`, and render the filtered/sorted API response. Populate the team filter from returned team data. Remove the sample-project fallback and display distinct loading, error, and empty states. Remove fabricated date/status/file-count/priority values and the inert generic-filter/column controls.

- [ ] **Step 5: Run tests and build**

Run: `node --test tests\project-list-model.test.mjs`
Expected: PASS for all project model tests.
Run: `npm run build`
Expected: TypeScript and Vite build succeed.

- [ ] **Step 6: Commit**

```powershell
git add -- src/pages/projects/projectListModel.ts src/pages/projects/ProjectsListPage.tsx src/components/layout/AppLayout.tsx tests/project-list-model.test.mjs
git commit -m "fix: wire project search and filters" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 2: Dashboard and Reports Data Integrity

**Files:**
- Create: `src/pages/dashboard/dashboardModel.ts`
- Create: `src/pages/reports/reportModel.ts`
- Modify: `src/pages/dashboard/DashboardPage.tsx`
- Modify: `src/pages/reports/ReportsPage.tsx`
- Test: `tests/dashboard-report-model.test.mjs`

**Interfaces:**
- Produces `getDashboardMetrics(data: DashboardData | null): { totalTasks: number | null; activeTasks: number | null; completedTasks: number | null; overdueTasks: number | null } | null`; `activeTasks` uses the API's `in_progress` value.
- Produces `getReportScore(report: { productivity_score?: number; score?: number } | null): number | null`.
- Consumes the existing dashboard and report endpoint response types.

- [ ] **Step 1: Write the failing model tests**

Add tests named `returns dashboard values from the API and preserves zero`, `returns no dashboard metrics when data is absent`, and `does not invent a report score when the API omits it`. Assert a zero task count stays zero, absent dashboard data returns `null`, an absent score returns `null`, and an explicit score of zero stays zero.

- [ ] **Step 2: Run the tests and verify the expected failures**

Run: `node --test tests\dashboard-report-model.test.mjs`
Expected: FAIL because the model exports do not exist.

- [ ] **Step 3: Implement the dashboard and report models**

Use nullish checks so valid zero values remain zero; return `null` for missing API data instead of substituting sample values.

- [ ] **Step 4: Connect dashboard and report rendering to API results**

Use `project_overview.data`, `active_projects.items`, and the other fields present in `DashboardData`. Remove hard-coded chart/project/team/meeting content and the fake Ask AI success answer. Wire dashboard selectors only when the response supports them; otherwise remove/disable them, including the inert menu icon. Surface dashboard and AI failures through the existing toast pattern. In reports, do not convert individual request failures to `null` silently; show the API error and render unavailable values without the placeholder `88%`.

- [ ] **Step 5: Run focused tests and build**

Run: `node --test tests\dashboard-report-model.test.mjs`
Expected: PASS for all dashboard/report model tests.
Run: `npm run build`
Expected: TypeScript and Vite build succeed.

- [ ] **Step 6: Commit**

```powershell
git add -- src/pages/dashboard/dashboardModel.ts src/pages/dashboard/DashboardPage.tsx src/pages/reports/reportModel.ts src/pages/reports/ReportsPage.tsx tests/dashboard-report-model.test.mjs
git commit -m "fix: remove fabricated dashboard and report data" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 3: Meetings Calendar and Scheduling

**Files:**
- Create: `src/pages/meetings/meetingCalendar.ts`
- Modify: `src/pages/meetings/MeetingsPage.tsx`
- Test: `tests/meeting-calendar.test.mjs`

**Interfaces:**
- Produces `parseMeetingDate(value: string): Date | null`, interpreting `YYYY-MM-DD` as a local calendar date.
- Produces `buildCalendarDays(anchor: Date, view: 'week' | 'month'): Date[]`, with Monday as the first day.
- Consumes `Meeting`, `Project`, `api.getMeetings`, `api.getProjects`, and `api.scheduleMeeting`.

- [ ] **Step 1: Write the failing calendar tests**

Add tests named `parseMeetingDate preserves calendar day`, `buildCalendarDays covers week boundaries`, and `buildCalendarDays returns complete Monday-first month rows`. Compare local year/month/day components for date-only values; verify week output has seven days and month output starts Monday and ends Sunday.

- [ ] **Step 2: Run the tests and verify the expected failures**

Run: `node --test tests\meeting-calendar.test.mjs`
Expected: FAIL because the calendar exports do not exist.

- [ ] **Step 3: Implement the calendar helpers**

Parse date-only values from their year/month/day components, not UTC string parsing. Generate a seven-day week or complete Monday-first month grid.

- [ ] **Step 4: Connect calendar controls and scheduling to actual data**

Remove the hard-coded December 2025 week/cards and fallback meetings. Make previous/next and week/month controls update the displayed date range, and place fetched meetings by their actual date and time. Load selectable projects and submit the selected project ID instead of the hard-coded `1`; disable submission when no project is available. Link “Join” to the meeting's actual link and show errors for failed requests.

- [ ] **Step 5: Run focused tests and build**

Run: `node --test tests\meeting-calendar.test.mjs`
Expected: PASS for all calendar tests.
Run: `npm run build`
Expected: TypeScript and Vite build succeed.

- [ ] **Step 6: Commit**

```powershell
git add -- src/pages/meetings/meetingCalendar.ts src/pages/meetings/MeetingsPage.tsx tests/meeting-calendar.test.mjs
git commit -m "fix: connect meetings calendar to real dates" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 4: Files and Project Detail Assets

**Files:**
- Create: `src/pages/files/fileModel.ts`
- Modify: `src/pages/files/FilesPage.tsx`
- Modify: `src/pages/projects/ProjectDetailsPage.tsx`
- Test: `tests/file-model.test.mjs`

**Interfaces:**
- Produces `filterProjectFiles(files: ProjectFile[], query: string, projectId?: number): ProjectFile[]`.
- Consumes `api.getFiles`, `api.uploadFile`, `api.getDownloadUrl`, `api.getProjects`, `api.getProjectOverview`, `api.getProjectTeams`, and `api.getTasks`.

- [ ] **Step 1: Write the failing file-filter tests**

Add tests named `filters files by case-insensitive name and project`, `returns all files when filters are empty`, and `does not mutate the source file list`. Assert matching IDs, unchanged source order, and all IDs when both filters are empty.

- [ ] **Step 2: Run the tests and verify the expected failures**

Run: `node --test tests\file-model.test.mjs`
Expected: FAIL because the file model export does not exist.

- [ ] **Step 3: Implement the file filtering helper**

Match the query against the file name and filter by project ID only when one is selected.

- [ ] **Step 4: Connect file browsing, upload, download, and project detail data**

Render fetched files instead of sample cards; wire search/project selection to actual files; submit a selected file through `api.uploadFile` and refresh only after success; use `api.getDownloadUrl(file.id)` for downloads. Remove fake upload success and inert filters. On project details, use existing project/task/team/file endpoints, and remove static data and dropdowns that cannot be backed by available responses.

- [ ] **Step 5: Verify failure and empty states**

Use the integrated browser with intercepted API responses to verify failed upload keeps the dialog/input available, successful upload refreshes the list, and empty/error responses do not render sample files or project details.

- [ ] **Step 6: Run focused tests and build**

Run: `node --test tests\file-model.test.mjs`
Expected: PASS for all file model tests.
Run: `npm run build`
Expected: TypeScript and Vite build succeed.

- [ ] **Step 7: Commit**

```powershell
git add -- src/pages/files/fileModel.ts src/pages/files/FilesPage.tsx src/pages/projects/ProjectDetailsPage.tsx tests/file-model.test.mjs
git commit -m "fix: connect file controls to existing API" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 5: Project Chat

**Files:**
- Create: `src/pages/chat/projectChatModel.ts`
- Modify: `src/pages/chat/ProjectChatPage.tsx`
- Test: `tests/project-chat-model.test.mjs`

**Interfaces:**
- Produces `toProjectChannels(projects: Project[]): ProjectChannel[]`, where `ProjectChannel` contains `id`, `projectId`, `name`, `type: 'channel'`, and `avatarText`; preview text/time are optional and only come from loaded messages.
- Produces `filterProjectChannels(channels: ProjectChannel[], query: string): ProjectChannel[]`.
- Consumes `api.getProjects`, `api.getProjectMessages`, and `api.sendMessage`.

- [ ] **Step 1: Write the failing chat model tests**

Add tests named `builds channels only from projects`, `filters channels by project name`, and `does not create direct-message entries without an endpoint`. Assert the channel project IDs match the supplied projects, search returns only matching names, and every result has `type: 'channel'`.

- [ ] **Step 2: Run the tests and verify the expected failures**

Run: `node --test tests\project-chat-model.test.mjs`
Expected: FAIL because the chat model exports do not exist.

- [ ] **Step 3: Implement the project chat model**

Map actual projects to channel entries and apply case-insensitive search without adding synthetic direct-message records.

- [ ] **Step 4: Connect chat selection and sending to the API**

Load messages for the selected project and send through `api.sendMessage`. Ignore stale message responses after the user switches projects. Keep the draft and show an error if sending fails; clear it only after success. Remove the fake conversations, sample messages, and unused search icon behavior.

- [ ] **Step 5: Verify chat interaction states**

Use the integrated browser with intercepted API responses to verify project switching, search, sending, stale-response handling, and send failure preserving the draft.

- [ ] **Step 6: Run focused tests and build**

Run: `node --test tests\project-chat-model.test.mjs`
Expected: PASS for all chat model tests.
Run: `npm run build`
Expected: TypeScript and Vite build succeed.

- [ ] **Step 7: Commit**

```powershell
git add -- src/pages/chat/projectChatModel.ts src/pages/chat/ProjectChatPage.tsx tests/project-chat-model.test.mjs
git commit -m "fix: connect project chat to message API" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 6: Shared Notifications and Settings Controls

**Files:**
- Modify: `src/components/layout/AppLayout.tsx`
- Test: integrated browser checks with API interception; no new test dependency.

**Interfaces:**
- Use existing `AppNotification` and `api.getNotifications`, `api.getUnreadNotificationsCount`, `api.markNotificationRead`, and `api.markAllNotificationsRead`.
- Keep notification state local to the rendered `AppLayout`; do not wire the unused `Navbar`.

- [ ] **Step 1: Reproduce current header behavior**

Open an authenticated app page with mocked API responses. Verify that the notification bell routes to chat and the settings icon routes to user management instead of opening notifications or profile settings.

- [ ] **Step 2: Implement functional notification and settings actions**

Make the bell open a notification menu backed by existing API methods, with unread state and mark-read actions. Surface API errors instead of showing false success. Point the general settings action to `/profile`; retain role-aware admin links in the profile menu.

- [ ] **Step 3: Verify header interactions**

With successful and failing intercepted notification responses, verify menu open/close, unread count, mark-one/read-all actions, profile navigation, admin visibility, logout, and responsive navigation.

- [ ] **Step 4: Run build and commit**

Run: `npm run build`
Expected: TypeScript and Vite build succeed.

```powershell
git add -- src/components/layout/AppLayout.tsx
git commit -m "fix: wire shared notifications and settings" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 7: Full Route Interaction Smoke Test

**Files:**
- No source files unless the smoke test finds a concrete regression.
- Verify all registered routes in `src/App.tsx`.

**Interfaces:**
- Uses the integrated browser and intercepted responses for existing API paths; no credentials or new dependencies are required.

- [ ] **Step 1: Start the local Vite server and open `/login`**

Use the integrated browser tools only for browser actions. Confirm the login route still renders in English and LTR.

- [ ] **Step 2: Smoke-test every authenticated route**

Using mocked auth and API responses, visit `/dashboard`, `/projects`, `/projects/:id`, `/kanban`, `/teams`, `/meetings`, `/files`, `/chat`, `/reports`, `/admin/users`, `/admin/ai-settings`, `/admin/audit-logs`, and `/profile`. Exercise visible links, tabs, controls, forms, and menus; confirm each either works or is removed/clearly disabled.

- [ ] **Step 3: Run the complete test suite and production build**

Run: `node --test`
Expected: every test passes.
Run: `npm run build`
Expected: TypeScript and Vite build succeed.
Run: `git diff --check`
Expected: no whitespace errors.

- [ ] **Step 4: Commit any final smoke-test fixes**

Only if a concrete regression was found and fixed:

```powershell
git add -- <changed-files>
git commit -m "fix: address full-route interaction findings" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```
