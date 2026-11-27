# CollabSpace Visual Redesign

**Status:** Approved

## Intent

Bring the existing CollabSpace application in line with the supplied 2025 UI/UX case-study references while keeping its current workflows and API behavior intact. The dashboard and chat references are the most concrete screen designs; the information-architecture image guides navigation, and the same visual language will extend to the remaining application screens.

## Current State

- `src/App.tsx` defines 13 protected route patterns plus `/login`.
- `AppLayout` is the active shared shell. It currently uses a horizontal header and a second mobile tab row; the separate `Navbar` and `Sidebar` components are not used by this route layout.
- The current dashboard already loads API-backed metrics, project activity, files, tasks, teams, meetings, and AI answers. Its content is arranged as metric cards, a bar chart, and summary panels.
- Other routes already contain API-backed project, task, chat, meeting, file, report, profile, and administration workflows. Their current layouts use page-specific utility classes rather than one consistent design system.
- The supplied references establish a bright blue accent, pale gray page canvas, white rounded cards, a compact horizontal pill navigation, a multi-panel dashboard, and a two-pane chat layout. They do not provide a complete visual for every route.

Reference files supplied by the user (kept outside the repository):

- `C:\Users\TEESLA\Downloads\Telegram Desktop\Cover.png` and `Cover-1.png`: dashboard screen embedded in the case-study cover.
- `C:\Users\TEESLA\Downloads\Telegram Desktop\Chats.png`: two-pane chats screen.
- `C:\Users\TEESLA\Downloads\Telegram Desktop\Frame 2147224589.png` and `Frame 2147224558.png`: application information architecture.
- `C:\Users\TEESLA\Downloads\Telegram Desktop\Competitive Analysis.png` and `Competitive Analysis-1.png`: competitor comparison, not page mockups.

## Goals

- Apply one coherent visual system to every existing route, including the login and role-restricted administration pages.
- Bring the dashboard and chat closest to their supplied screen references, and use the information-architecture reference to keep app navigation coherent.
- Keep all existing routes, API calls, permissions, and working interactions. Restyle and reorganize presentation without inventing features, data, or persistence.
- Make less-documented screens feel like part of the same product through consistent typography, spacing, color, cards, forms, tables, dialogs, and responsive behavior.
- Keep loading, error, and empty states visually distinct and truthful.
- Preserve accessible labels, keyboard use, focus indicators, and readable contrast through the redesign.

## Non-Goals

- No backend endpoints, database changes, new product capabilities, or changes to authentication and authorization behavior.
- No migration to a different framework or replacement of the current route/page architecture.
- No new dependency solely for styling, charts, or component primitives.
- No use of screenshots, personas, or research diagrams as in-app decorative content.
- No unrelated fixes to existing workflows. Preserve the current uncommitted project-date fallback and its tests.

## Anti-Goals

- Do not substitute sample values or pretend unavailable API data exists to match a screenshot.
- Do not remove existing routes or useful controls merely to simplify the visual match.
- Do not make the desktop navigation overflow on small screens or hide important navigation without an accessible alternative.
- Do not allow the redesign to change existing request, mutation, or error semantics.

## Approaches Considered

1. **Refit the existing routes and shared shell — selected.** Keep React Router, page components, API services, contexts, and current interactions; standardize shared visual tokens and components, then update each page layout. This best balances fidelity with preserving working functionality.
2. **Rebuild the UI structure and reconnect the APIs.** Replace the existing page and shell structures around the design references, then reattach current API behavior. This could make large visual changes easier to coordinate but increases regression risk and implementation scope without adding capabilities.
3. **Redesign only the dashboard and chat.** Match the two detailed screen references while leaving all other pages as they are. This is smaller but does not meet the selected all-pages scope or provide a consistent application.

## Design

### Visual language

- Use the supplied dashboard and chat screens as the primary visual references: a bright blue primary accent, light neutral canvas, white surfaces, restrained borders and shadows, rounded cards, clear page headings, and compact controls.
- Retain the existing font setup and icon library unless a concrete visual requirement cannot be met with them.
- Establish reusable styles for page headers, cards, metric summaries, filters, forms, tables, menus, dialogs, buttons, and feedback states. Avoid introducing a second competing shell or page-specific palette.
- Keep spacing and content density appropriate to each workflow; do not force every page into the dashboard's card grid.

### Shared navigation and shell

- Keep `AppLayout` as the shared authenticated shell and align its header with the reference's brand, pill-style primary navigation, project search, notification control, assistant access, and user menu.
- Use the primary navigation order shown in the screen references: Dashboard, Projects, Tasks, Chats, Meetings, Reports.
- Add a clearly labeled **More** menu for Teams, Files, and role-restricted administration; keep Profile in the existing account menu. Ensure both menus remain discoverable on desktop and mobile and preserve role visibility.
- Replace the current duplicated/overflowing small-screen navigation with a responsive navigation treatment that keeps all permitted destinations usable.
- Preserve existing search, notifications, profile, sign-out, and AI drawer behavior.

### Dashboard

- Reorganize the existing API-backed dashboard into a reference-inspired summary row, a project overview visualization, and panels for active projects, recent files, tasks, teams, upcoming meetings, and Ask AI.
- Use only fields present in the dashboard response. Prefer the reference's pending/in-progress/completed/completion summary when the endpoint supports those exact values; otherwise retain accurate current metrics rather than infer or fabricate them.
- Keep existing links, AI submission behavior, loading/error handling, and empty states. Chart styling may change, but the plotted values and labels must still correspond to the returned data.

### Chat

- Move the current chat presentation toward the supplied two-pane reference: a conversation/project list and a selected conversation view, adapted to the existing project-channel and message APIs.
- Preserve project selection, message history, sending, loading/error feedback, and project-switch isolation. Do not introduce unsupported direct messages, inbox data, or attachment behavior.
- Continue using the project list and project-message responses in their existing API order; do not infer unread indicators, direct-message threads, or other unsupported channel metadata.
- Make the two panes usable on mobile by switching to a single-pane selection/detail flow.

### Remaining routes

- Apply the shared design system to Projects and Project Details, Tasks/Kanban, Teams, Meetings, Files, Reports, Profile, Login, User Management, AI Settings, and Audit Logs.
- Preserve each route's current information hierarchy and working controls unless a layout change is needed for consistency or responsive use.
- Use the existing information architecture as a guide to section naming and navigation, not as authorization to add absent screens such as workflows or a standalone AI Assistant page.
- Keep page-specific loading, empty, validation, and error states explicit and consistent.

### Constraints and implementation decisions

- Continue using React 18, TypeScript, React Router, Tailwind CSS, existing contexts, and the existing API service. Do not add dependencies.
- Reuse existing page components and shared helpers wherever practical; keep behavior changes separate from presentation changes.
- Keep the dashboard and chat as the closest matches because they have concrete screen mockups. Treat the visual treatment of other routes as an implementation call within this design.
- Keep the six reference tabs as the primary navigation; put Teams, Files, and role-visible administration in More instead of adding them to the primary pill. Keep Profile in the account menu.
- Treat the chat page as a project-channel inbox only; its existing data model does not provide direct messages or unread status.
- Supplied source images remain external design references unless an individual asset is deliberately selected as product content.
- The worktree currently has uncommitted changes in `ProjectDetailsPage.tsx`, `projectDetailsModel.ts`, and `project-details-model.test.mjs`; these date-fallback changes must be preserved.

## Acceptance Criteria

1. All 13 protected route patterns and `/login` remain reachable under their existing authentication and authorization rules.
2. Every page uses the shared visual language, with the dashboard and chat layout clearly reflecting their supplied references.
3. All existing working API-backed actions, links, forms, menus, search, and navigation still behave as before; no workflow is replaced with mock behavior.
4. No dashboard value, chart point, file, message, or status is fabricated to make a screen resemble a mockup.
5. Desktop and mobile navigation and page layouts remain usable without clipped or inaccessible controls.
6. Loading, error, and empty states remain distinguishable and accessible.
7. Focused tests for any behavior changes, the full existing test suite, and the production build pass; route-level browser checks are performed where an authenticated test session is available.

## Remaining for the Builder

- Inspect each page's existing structure and styles before making visual changes; reuse shared patterns rather than duplicating them.
- Verify which dashboard response fields support the reference's exact metric labels before deciding which summary cards to show.
- Implement the six-tab primary navigation, a responsive More menu for Teams/Files/role-visible administration, and the account menu for Profile.
- Keep the design pass scoped to presentation unless a concrete regression is found and separately verified.
