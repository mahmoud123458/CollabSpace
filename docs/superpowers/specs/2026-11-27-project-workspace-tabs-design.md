# Project Workspace Tabs

## Intent

When a user opens a project from All Projects, show a project workspace matching the supplied Alpha references. The project workspace must contain Overview, Tasks, Teams, and Files views, with the selected view switching locally inside the project page.

## Goals

- Make each project in the projects list open its own detail workspace.
- Match the reference page structure: project breadcrumb and title, completion indicator, date summary, and four tabs.
- Keep each view scoped to the currently selected project.
- Use existing API data and operations for project details, task board, teams, and files.
- Keep loading, empty, and error states explicit; do not make up projects, members, task counts, chart points, dates, or file metadata.
- Preserve responsive behavior and accessible tab controls.

## Non-goals

- No backend, database, or API contract changes.
- No standalone project-detail route for each tab and no URL query state for tabs.
- No direct-message chat, global Teams/Files pages, or changes to unrelated workspace screens.
- No fabricated history or chart data when the project endpoint does not return a usable series.

## Approaches

1. **Local tabs inside `/projects/:id` — selected by the user.** The project route stays stable while the active view changes in component state. It is the closest match to the supplied single-page tab interaction and avoids adding route complexity. Reloading a project opens Overview.
2. **A distinct URL for every tab.** Direct links and browser Back would preserve tab selection, but the user chose not to use this approach.
3. **Separate global pages for each project section.** This would lose project context and duplicate navigation; it does not match the references.

## Design and behavior

### Project entry and shared header

- Add a protected `/projects/:id` route while retaining `/projects` as the list.
- Make each project title in the list link to its matching detail workspace.
- Show `Projects > {project name}`, the project title, a completion badge when supported by the API, and a compact start/deadline summary.
- Render four accessible tabs: Overview, Tasks, Teams, and Files. Tab changes remain local to the page; selecting a different project starts at Overview.
- Load data for the requested project only. Clear stale project data while loading or switching IDs, and ignore responses for an old ID.

### Overview

- Show the project description and product details from the project response.
- Show project progress only when returned or directly derivable from returned completed/total task counts.
- Show a task-progress visualization from actual project task statistics.
- Show the project overview time-series chart only if the API returns a valid project-specific series. If not, show a truthful unavailable/empty state rather than a synthetic curve.
- Show associated teams and members only from project/team responses. Do not duplicate example names or metrics from the screenshots.

### Tasks

- Show the four reference columns: To-do, In Progress, In Review, and Completed Tasks.
- Load the selected project's board with the existing Kanban API.
- Allow creating a task in the selected project using the existing task API. If task movement is exposed, persist it with the existing status update API and restore the board on failure.
- Preserve clear loading, empty-column, and request-error states.

### Teams

- Show a card for each team associated with the project, with team name and completion only when available.
- Show the returned member names, roles, avatars, and task progress only when those fields exist.
- Do not add screenshot-only teams or substitute placeholder members.

### Files

- Show Recent Files and All Files scoped to the current project, following the API-returned ordering; use timestamps only when returned.
- Support uploading a file to the selected project through the existing upload API and downloading returned files through the existing authenticated helper. Reuse the previous Files upload workflow contract: multipart fields `file` and `project_id`, a 25 MB maximum, and PDF, DOC, DOCX, PNG, JPG, or JPEG selection.
- On upload failure, keep the selected file/dialog available for correction or retry and show the actual error. On success, refresh the project file list.
- Preserve explicit loading, empty, and error states.

## Data sources and constraints

- Project: `getProjectOverview(id)`; project-list response may supply missing start/deadline fields through the existing date fallback.
- Tasks: `getKanbanBoard(id)`, `createTask`, and `updateTaskStatus`.
- Teams: `getProjectTeams(id)`.
- Files: `getFiles({ project_id: id })`, `uploadFile`, and the authenticated `downloadFile` helper.
- Do not add endpoints or change request schemas. If a desired display field is absent from the existing response, omit that value or show an explicit unavailable state.

## Acceptance criteria

1. Opening any project by its title from All Projects loads that project's Overview.
2. Overview, Tasks, Teams, and Files switch without leaving the project page; the selected tab is visually and accessibly identifiable.
3. Each tab uses only the selected project's API data and handles loading, empty, and errors without stale or fabricated content.
4. Project task creation, task status updates where provided, file upload, and file download use existing API methods and report failures honestly.
5. Date fallback continues to work for project details.
6. Direct `/projects/:id` navigation works behind authentication; unknown or unavailable projects show an explicit error and a way back to All Projects.
7. Focused tests, the full test suite, production build, and `git diff --check` pass.

## Builder decisions

- Tabs use local component state because the user explicitly selected this behavior; reload defaults to Overview.
- The project title is the accessible link from the projects table into the workspace.
- Existing project API methods and data shapes are authoritative; screenshot values are for visual structure only.
- If the overview endpoint has no valid project-specific time series, show no chart data rather than reusing workspace-wide or invented values.
- File upload preserves the former Files page's multipart field names and UI validation; server errors remain authoritative and visible.
