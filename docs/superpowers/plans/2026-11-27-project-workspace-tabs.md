# Project Workspace Tabs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every project open a project-scoped workspace with Overview, Tasks, Teams, and Files tabs matching the supplied references.

**Architecture:** Add a protected `/projects/:id` route and link project titles to it. Keep tab selection in local component state; load project overview and teams for the shared shell, and load task/file data from focused tab components using the existing API.

**Tech Stack:** React 18, TypeScript, React Router 6, Tailwind CSS, existing API service, Node `node:test` with Vite SSR helpers.

**Spec:** `docs/superpowers/specs/2026-11-27-project-workspace-tabs-design.md`

## Global Constraints

- No backend, database, or API contract changes.
- Keep project tabs in local state; entering `/projects/:id` or refreshing opens Overview.
- Use only existing API data and operations; do not invent metrics, chart points, dates, teams, members, tasks, or file metadata.
- Reuse upload multipart fields `file` and `project_id`, 25 MB maximum, and PDF, DOC, DOCX, PNG, JPG, or JPEG file selection.
- Preserve the existing start/deadline fallback and authenticated download helper.
- Keep explicit loading, empty, malformed-response, and request-error states.

## Review Focus

1. **Project ID changes while requests are pending:** previous project content must not flash in the new project's workspace. Pin in Task 1 with a deferred-response or request-identity test.
2. **Overview omits optional statistics, contains zero, or lacks a project-specific time series:** preserve zero and do not synthesize chart data. Pin in Task 1 model tests.
3. **Task board response is malformed or create/status updates fail:** distinguish unavailable board data from an empty board and report failures. Pin in Task 2 model/component tests.
4. **Teams omit member counts/progress or have no members:** show available data only and preserve zero completion. Pin in Task 3 model tests.
5. **File is oversized/unsupported or upload fails:** reject invalid selection, preserve the selected file on request failure, and refresh after success. Pin in Task 4 tests.

---

### Task 1: Project entry, workspace shell, and Overview

**Files:**
- Create: `docs/superpowers/specs/2026-11-27-project-workspace-tabs-design.md`
- Create: `docs/superpowers/plans/2026-11-27-project-workspace-tabs.md`
- Modify: `src/appRouteModel.ts`
- Modify: `src/App.tsx`
- Modify: `src/pages/projects/ProjectsListPage.tsx`
- Modify: `src/pages/projects/ProjectDetailsPage.tsx`
- Modify: `src/pages/projects/projectDetailsModel.ts`
- Create: `src/pages/projects/ProjectOverviewTab.tsx`
- Create: `src/pages/projects/projectWorkspaceModel.ts`
- Modify: `tests/app-route-inventory.test.mjs`
- Modify: `tests/project-list-model.test.mjs`
- Create: `tests/project-workspace-model.test.mjs`
- Create: `tests/project-workspace-page.test.mjs`

**Interfaces:**
- `PROJECT_DETAILS_ROUTE` is `/projects/:id`; `buildProjectDetailsPath(projectId: number | string): string` returns `/projects/${projectId}`.
- `PROJECT_WORKSPACE_TABS` contains `overview`, `tasks`, `teams`, and `files`; `ProjectWorkspaceTab` is derived from that tuple.
- `getProjectProgress(project: Project): number | null` preserves returned zero and otherwise derives progress only from returned completed/total task counts.
- `ProjectDetailsPage` loads the selected project's details and team summary, uses local tab state initialized to `overview`, and passes `{ projectId }` to Tasks/Files and `{ teams, error }` to Teams. Team loading is covered by the initial page request; a team failure does not hide a successfully loaded project.

- [ ] **Step 1: Write failing route, list-link, and workspace-model tests**

Update route tests to assert `/projects/:id` is registered under `RequireAuth`. Update project-list tests to assert a project title links through `buildProjectDetailsPath` and remove the former assertion that rows do not link. Add model tests for the four local tabs, progress at `0`, progress derived from real task counts, and `null` when the required fields are missing.

- [ ] **Step 2: Run focused tests and confirm they fail**

Run: `node --test tests/app-route-inventory.test.mjs tests/project-list-model.test.mjs tests/project-workspace-model.test.mjs tests/project-workspace-page.test.mjs`

Expected: FAIL because the route, link, workspace model, and tabbed detail shell are not implemented.

- [ ] **Step 3: Implement project routing, tab shell, and Overview**

Add the protected detail route and project-title link. Refactor `ProjectDetailsPage` to load only project details plus teams needed by the Overview/team summary, keep the selected tab in component state, and ignore late responses after the project ID changes. Preserve date fallback through `getProjects`. Build Overview from returned description, product fields, dates, progress, task statistics, and team members. Render a project-specific chart only if the existing response includes a valid series; otherwise show a clear unavailable state, never workspace-wide or invented points.

- [ ] **Step 4: Run focused tests and production build**

Run: `node --test tests/app-route-inventory.test.mjs tests/project-list-model.test.mjs tests/project-workspace-model.test.mjs tests/project-workspace-page.test.mjs`

Expected: PASS for protected project routes, accessible local tabs, project links, zero-safe progress, and no fabricated chart values.

Run: `npm run build`

Expected: TypeScript and Vite build succeed.

- [ ] **Step 5: Commit Task 1**

```bash
git add docs/superpowers/specs/2026-11-27-project-workspace-tabs-design.md docs/superpowers/plans/2026-11-27-project-workspace-tabs.md src/appRouteModel.ts src/App.tsx src/pages/projects/ProjectsListPage.tsx src/pages/projects/ProjectDetailsPage.tsx src/pages/projects/projectDetailsModel.ts src/pages/projects/ProjectOverviewTab.tsx src/pages/projects/projectWorkspaceModel.ts tests/app-route-inventory.test.mjs tests/project-list-model.test.mjs tests/project-workspace-model.test.mjs tests/project-workspace-page.test.mjs
git commit -m "feat: add project workspace overview and tabs" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 2: Project-scoped Tasks board

**Files:**
- Modify: `src/pages/projects/ProjectDetailsPage.tsx`
- Create: `src/pages/projects/ProjectTasksTab.tsx`
- Modify: `src/pages/projects/projectWorkspaceModel.ts`
- Create: `tests/project-tasks-tab.test.mjs`
- Modify: `tests/project-workspace-model.test.mjs`

**Interfaces:**
- `getProjectTaskColumns(response: unknown): ProjectTaskColumns | null` returns the four known columns or `null` for a malformed payload; an empty valid response returns four empty arrays.
- `ProjectTaskColumns` is `{ pending: Task[]; in_progress: Task[]; in_review: Task[]; completed: Task[] }`.
- Column normalization accepts `data.columns.{Pending, "In Progress", "In Review", Completed}.tasks` and the direct `data.{pending, in_progress, in_review, completed}` arrays.
- `ProjectTasksTab` receives `{ projectId: number | string }`, reads `api.getKanbanBoard(projectId)`, creates tasks with that ID, and persists moves via `api.updateTaskStatus`.

- [ ] **Step 1: Write failing board and task-action tests**

Test nested `data.columns` and direct column response envelopes; malformed data returns `null`, while valid empty columns remain empty. Assert the project task tab scopes board loads and task creation to the provided ID, creates tasks through `api.createTask`, and persists moves through `api.updateTaskStatus`.

- [ ] **Step 2: Run focused tests and confirm they fail**

Run: `node --test tests/project-tasks-tab.test.mjs tests/project-workspace-model.test.mjs`

Expected: FAIL because project board normalization and the project task tab do not exist.

- [ ] **Step 3: Implement the four-column project board**

Render To-do, In Progress, In Review, and Completed Tasks. Add task creation for the selected project and status movement using existing APIs. On failed writes, show the error and reload/restore the authoritative board rather than leaving optimistic state behind. Keep task loading, empty columns, and board errors distinct.

- [ ] **Step 4: Run focused tests and build**

Run: `node --test tests/project-tasks-tab.test.mjs tests/project-workspace-model.test.mjs`

Expected: PASS for all supported response shapes, project-scoped create/move calls, and error recovery.

Run: `npm run build`

Expected: production build succeeds.

- [ ] **Step 5: Commit Task 2**

```bash
git add docs/superpowers/plans/2026-11-27-project-workspace-tabs.md src/pages/projects/ProjectDetailsPage.tsx src/pages/projects/ProjectTasksTab.tsx src/pages/projects/projectWorkspaceModel.ts tests/project-tasks-tab.test.mjs tests/project-workspace-model.test.mjs
git commit -m "feat: add project task board tab" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 3: Project Teams tab

**Files:**
- Modify: `src/pages/projects/ProjectDetailsPage.tsx`
- Create: `src/pages/projects/ProjectTeamsTab.tsx`
- Modify: `src/pages/projects/projectWorkspaceModel.ts`
- Create: `tests/project-teams-tab.test.mjs`

**Interfaces:**
- `getTeamCompletion(team: Team): number | null` uses `completion_percentage` or a valid `completed_tasks / total_tasks` ratio; it does not replace zero.
- `getMemberCompletion(member: TeamMember): number | null` uses `progress_percentage` or valid task counts.
- `ProjectTeamsTab` receives `{ teams: Team[] | null; error: string | null }` loaded for the current project by `ProjectDetailsPage`.

- [ ] **Step 1: Write failing team progress and rendering tests**

Test actual zero, derived task ratios, missing/zero-denominator statistics, empty teams, and teams without member details. Assert the tab renders only returned teams and members.

- [ ] **Step 2: Run focused tests and confirm they fail**

Run: `node --test tests/project-teams-tab.test.mjs tests/project-workspace-model.test.mjs`

Expected: FAIL because project team display and progress helpers do not exist.

- [ ] **Step 3: Implement reference-style team cards**

Render one responsive card per returned team, with team completion only when available, member names/roles/avatars, and per-member task progress only when supported. Keep API failure, no teams, and no member data as distinct states.

- [ ] **Step 4: Run focused tests and build**

Run: `node --test tests/project-teams-tab.test.mjs tests/project-workspace-model.test.mjs`

Expected: PASS for returned team/member data and zero-safe progress.

Run: `npm run build`

Expected: production build succeeds.

- [ ] **Step 5: Commit Task 3**

```bash
git add src/pages/projects/ProjectDetailsPage.tsx src/pages/projects/ProjectTeamsTab.tsx src/pages/projects/projectWorkspaceModel.ts tests/project-teams-tab.test.mjs
git commit -m "feat: add project teams tab" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

### Task 4: Project Files tab and final verification

**Files:**
- Modify: `src/pages/projects/ProjectDetailsPage.tsx`
- Create: `src/pages/projects/ProjectFilesTab.tsx`
- Modify: `src/pages/projects/projectWorkspaceModel.ts`
- Create: `tests/project-files-tab.test.mjs`
- Modify: `tests/project-workspace-model.test.mjs`

**Interfaces:**
- `validateProjectFile(file: { name: string; size: number }): string | null` validates the accepted file extensions and 25 MB limit.
- `getRecentProjectFiles(files: ProjectFile[]): ProjectFile[]` returns at most three files; sort by `created_at` only when every candidate has a valid timestamp, otherwise preserve API order.
- `ProjectFilesTab` receives `{ projectId: number | string }`, loads `api.getFiles({ project_id: projectId })`, uploads FormData fields `file` and `project_id`, and downloads through `downloadFile`.

- [ ] **Step 1: Write failing upload-validation, recency, and file-action tests**

Test supported extensions, unsupported extension, exactly 25 MB, over-limit size, latest-three behavior when timestamps exist, API-order fallback, and scoped file loading. Assert failed upload preserves the file selection and shows an error; successful upload refreshes the list; download calls the existing authenticated helper.

- [ ] **Step 2: Run focused tests and confirm they fail**

Run: `node --test tests/project-files-tab.test.mjs tests/project-workspace-model.test.mjs`

Expected: FAIL because project-scoped file handling and upload validation do not exist.

- [ ] **Step 3: Implement Recent Files, All Files, upload, and download**

Render Recent Files and All Files from the selected project's API response. Add the supported file input and upload dialog using the previous multipart contract. Keep the dialog and selected file on server error; after a successful upload, clear the selection, close the dialog, and refresh the list. Download files with the existing helper and show failures explicitly.

- [ ] **Step 4: Run focused tests and full verification**

Run: `node --test tests/project-files-tab.test.mjs tests/project-workspace-model.test.mjs`

Expected: PASS for validation, project scoping, failure persistence, refresh, and download behavior.

Run: `node --test`

Expected: all tests pass.

Run: `npm run build`

Expected: TypeScript and Vite production build succeed.

Run: `git diff --check`

Expected: no whitespace errors.

- [ ] **Step 5: Commit Task 4**

```bash
git add src/pages/projects/ProjectDetailsPage.tsx src/pages/projects/ProjectFilesTab.tsx src/pages/projects/projectWorkspaceModel.ts tests/project-files-tab.test.mjs tests/project-workspace-model.test.mjs
git commit -m "feat: add project files tab" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```
