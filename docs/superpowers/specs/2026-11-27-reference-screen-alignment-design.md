# CollabSpace Reference Screen Alignment

## Intent

Align CollabSpace with the ten reference screenshots supplied on 2026-11-27. The user wants overlapping content preserved, missing reference content added, and non-reference interface surfaces removed. The user explicitly selected removal of the project-chat, standalone Teams, global Files, and administration screens. The user also requested removal of code comments throughout the project.

## Goals

- Match the reference shell and page layouts for Dashboard, Projects, Tasks, Chat, Reports, and the personal profile views.
- Turn `/chat` into the full-page AI conversation shown in the reference, using the existing `api.askAI` endpoint.
- Organize the profile into Overview, Tasks, and Files views, with profile editing available as Settings.
- Keep the six primary navigation links shown in the screenshots: Dashboard, Projects, Tasks, Chats, Meetings, Reports.
- Remove project-channel chat, standalone Teams, global Files, More navigation, and administration UI routes that are not in the reference set.
- Remove explanatory and structural comments from project-owned source, test, and configuration code. Retain legally required copyright and license notices and leave Markdown documentation unchanged.
- Keep data truthful: use existing API responses and only derive values directly supported by those responses.
- Keep authentication, notification actions, project creation, task management, meeting workflows, profile updates, file downloads, and report access working where represented.

## Non-Goals

- No backend, database, endpoint, or authentication-contract changes.
- No invented metrics, fake activities, mock chat answers, sample projects, or unsupported profile fields.
- No changes to deployment, GitHub, or Vercel.
- No removal of login; it remains necessary to reach protected workspace pages.
- No attempt to redesign screens absent from the reference set.

## Approaches

1. **Treat the references as the complete product UI for this pass — selected by the user.** Match their visible screens, replace project chat with the existing AI ask flow, remove the explicitly unrepresented standalone surfaces, and preserve the API-backed controls still represented. This follows the user's clarification and minimizes unrelated interface.
2. **Use screenshots only as visual inspiration while retaining every existing route and feature.** This reduces functional change but conflicts with the user's explicit direction to remove features absent from the images.
3. **Recreate the screenshots with static example data.** This could match sample numbers closely, but would misrepresent live workspace data and break existing interactions; rejected.

## Current Product Evidence

- `AppLayout` already has the six reference tabs, plus More, an Assistant drawer button, search, notifications, settings, and a user menu.
- `/chat` currently displays project-channel conversations; the Assistant drawer and Dashboard already call `api.askAI`.
- The profile API supports name, email, job title, about, experience, phone, avatar, availability status, and creation timestamp. Existing user task and file endpoints back the profile's tasks/files views. No hours-worked or recent-activity endpoint was found.
- Dashboard and Reports already load live workspace data. Their charts and metrics must remain bound to returned fields; no screenshot values or percentages may be copied as data.
- The screenshots include a Meetings primary navigation tab, a Teams panel on the Dashboard, and files inside the profile. Preserve these represented elements while removing their standalone routes where requested.
- The project-details route is removed, but retain its existing source, date fallback helper, and regression tests in the worktree to preserve the earlier requested start/deadline behavior. The page is not part of the resulting route inventory.

## Design and Behavior

### Shared shell

- Keep the white header, pale neutral canvas, blue selected pill, search, notification control, and user identity treatment.
- Keep exactly the six primary navigation tabs from the references. Remove More and the standalone Assistant drawer trigger.
- Keep settings reachable from the profile controls. Keep the existing user menu and sign-out flow.
- Keep the existing responsive navigation and accessible focus/keyboard behavior, adjusting layout only as required by the screenshots.

### Dashboard

- Match the reference's compact metric row, activity chart, Active Projects, Recent Files, Tasks, Teams, Upcoming Meetings, and Ask AI panels.
- Use only dashboard API fields. Derive a rate only when both numerator and denominator are available and semantically equivalent; otherwise display the available source metric or an explicit unavailable value.
- Keep Ask AI connected to the existing endpoint and link the panel to the full-page chat.
- Preserve the Teams panel because it appears in the Dashboard screenshot; remove only the standalone Teams page and navigation entry.

### Projects

- Match the All Projects table and its search, status, and sort controls. Keep existing project creation, fields, and truthful empty/loading/error states.
- Do not add screenshot sample projects or sample dates.
- Remove the unreferenced project-detail route and make project rows non-navigating, unless an existing screenshot-derived interaction requires otherwise.

### Tasks

- Keep the current API-backed Kanban columns, task creation, task movement, assignment, filtering, and task menus.
- Align the page toolbar and task-card density with the reference. Keep project/task filters only where they are represented or necessary for the existing board interaction.

### Chat

- Replace the project-channel view at `/chat` with the full-page chatbot layout shown in `chat.png` and `Ask AI.png`.
- Use `api.askAI` for submitted prompts. Keep the transcript in page state only because no conversation-history endpoint exists; it is not presented as persisted history.
- Display a response only when the endpoint returns one. Surface request failures as explicit errors; remove the drawer's success-shaped fallback response.
- Do not add voice recording, external links, generated attachments, or message persistence.

### Profile and settings

- `/profile` presents Overview, Tasks, and Files views matching the screenshots. Overview uses returned profile fields (name, avatar, job title, about, availability, and creation date) where present.
- Keep assigned tasks and personal files backed by their current endpoints; file downloads continue using the authenticated download helper.
- Provide a Settings view using the existing profile update/avatar operations. Keep email read-only unless the current API contract explicitly permits updates.
- Do not display hours-worked or recent-activity sections without API data. Do not retain the separate password-change tab because it is not represented in the reference screens.
- The settings button and profile controls must link to the settings view without losing access to profile overview.

### Reports and Meetings

- Preserve the Reports and Meetings primary routes because both are named in the reference navigation.
- Restyle reports toward the reference's summary/chart composition using returned report fields only. Missing metrics and time series remain explicitly unavailable; do not generate example trend lines or comparative percentages.
- Keep the current report-category data where supported by live endpoints.
- Preserve the current meeting workflow and API actions; no dedicated meeting screenshot was supplied, so keep its existing information hierarchy with the shared reference visual language.

### Routes and removed interface

- Keep `/login`, `/dashboard`, `/projects`, `/kanban`, `/chat`, `/meetings`, `/reports`, and `/profile`, plus `/profile/settings` if a distinct settings route is needed.
- Remove `/projects/:id`, `/teams`, `/files`, `/admin/users`, `/admin/ai-settings`, and `/admin/audit-logs` from the client route table and navigation.
- The Files tab in profile remains. Dashboard and profile links must point to retained routes.
- Keep the un-routed project-details source and date fallback tests, but update any stale link in that source from `/files` to the profile Files view.
- Remove the obsolete project-chat page/model, AI drawer, More-menu model, and removed-page route imports only when no remaining call sites use them.
- Do not remove backend service methods or API endpoints solely because their screen was removed.

### Code comments

- Remove source comments, JSX comments, CSS comments, test comments, and configuration comments in project-owned code.
- Preserve legal notices, copyright attributions, and license headers. Do not edit Markdown documents or package lockfiles as part of comment cleanup.

## Constraints

- React 18, TypeScript, React Router 6, Tailwind, current API services, and current Node test setup remain in use.
- No dependencies or backend changes.
- Preserve uncommitted user work and do not publish or commit.
- Use test-first development for behavior changes, especially chatbot request/error/empty states, profile tabs/settings, and route removal.

## Acceptance Criteria

1. The reference primary navigation and page layouts are present at desktop and mobile widths.
2. The AI chat submits real prompts through `api.askAI`, shows returned responses, and reports errors without fabricated success.
3. Dashboard, project, task, profile, files, reports, and meetings data remain connected to current endpoints.
4. No screenshot numbers, hours-worked values, activity items, or chat messages are fabricated.
5. Profile Overview/Tasks/Files/Settings interactions work, and existing profile data updates and downloads remain functional.
6. Removed standalone routes have no remaining UI links and resolve through the existing fallback behavior.
7. Project-owned code comments are absent except legally required notices; Markdown documentation is untouched.
8. Focused tests, full tests, production build, and `git diff --check` pass.

## Builder Decisions

- The user's reference screenshots are the source of truth for page inventory and visible composition.
- Preserve the Meetings route because it is explicitly present in the screenshot navigation, and preserve the Dashboard Teams panel because it appears in the Dashboard screenshot.
- Preserve login and the authenticated user menu as necessary application access/account behavior, although they are not shown in a dedicated screenshot.
- Keep unavailable profile/report data absent rather than filling reference-shaped cards with placeholders or fabricated content.
