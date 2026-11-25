# Functional Controls Reliability Design

**Status:** Approved

## Intent

Make the visible controls across CollabSpace's current pages behave honestly and consistently. Users should be able to tell whether an action changed a filter, opened a view, navigated to a page, or completed an API operation. The user chose to use the existing API only; this project will not add backend endpoints or persistence.

## Current State

The app has 13 authenticated routes plus `/login`, all registered in `src/App.tsx`. Several pages already use the API, but some visible controls do not affect their content. Other pages display hard-coded sample data or report success for actions that were never sent to the server. Examples found during reconnaissance:

- The projects list has status and sort state, but its filter pills do not update the results; its API-failure path substitutes sample projects.
- The meetings page loads meetings, but its month controls and view selector do not change the calendar; the rendered week and cards are hard-coded.
- The files page calls `getFiles`, but renders sample cards; its project selector is inert, and its upload dialog reports success without calling the existing upload endpoint.
- Dashboard selectors are inert and several panels use sample values; the AI widget returns a fabricated answer when the API fails.
- Reports hide individual API failures and can display a placeholder productivity score instead of distinguishing missing data from a real score.
- Project chat shows hard-coded conversations and messages despite existing project-message API methods.
- The shared header search has no submit action, its notification bell navigates to chat, and its settings icon points to user management.
- Kanban, teams, reports, profile, and admin forms already contain working API or state interactions; they should be preserved and checked rather than rewritten.

The `Navbar` component is not rendered by the current route layout; the visible shared navigation is `AppLayout`.

## Interaction Sketch

```text
Choose a filter or sort order
  -> the displayed API-backed rows change
  -> clearing the choice restores the unfiltered rows

Choose an action such as upload or send
  -> validate the required input
  -> call the existing API
  -> show success only after the API succeeds
  -> show a visible error and preserve retryable input on failure

An action with no existing API or meaningful local behavior
  -> do not claim it succeeded
  -> remove it or make its limitation clear
```

## Goals

- Review every current route and shared navigation control, including buttons, dropdowns, search fields, filters, sorting, date navigation, and form actions.
- Make controls that operate on fetched data update that data using existing client-side state or existing API parameters.
- Connect existing API-backed actions such as file upload, notifications, and project messages to their existing service methods.
- Remove fabricated success responses and fake sample fallbacks in the reviewed flows. Use clear loading, empty, and error states instead.
- Keep existing working workflows intact and add focused regression tests for repaired behavior.

## Non-Goals

- Add or change server endpoints, database schemas, authentication behavior, or deployment configuration.
- Make unsupported actions appear functional through local-only fake persistence.
- Redesign page layouts or replace the existing navigation structure.
- Rebuild controls that already work unless the audit finds a concrete regression.
- Modify the unused `Navbar` component beyond changes directly required by the removal of its old language control.

## Anti-Goals

- No toast, chart, row, or status that implies data was saved when no successful API response exists.
- No silent fallback to sample data after a request fails.
- No dead-looking control: unsupported actions should be removed or visibly disabled with an explanation rather than left clickable.
- No broad exception handling that hides API failures.

## Approaches Considered

1. **Use existing API and honest local state — selected.** Connect controls to existing API methods and filter/sort the actual fetched results locally when needed. If a capability is not supported by the service, remove or clearly disable the corresponding action. This meets the user's scope without inventing persistence or expanding backend risk.
2. **Add backend support.** Extend the server for missing capabilities such as direct messages or dashboard date-series queries. This could provide more complete persistence, but changes the requested scope and introduces server/database work.
3. **Local-only interaction on sample data.** Make controls change hard-coded arrays without persistence. This is quick but misleads users and was rejected.

## Design

### Shared Navigation

- Make global search submit to the existing projects search flow and initialize the projects page from the query string.
- Use the existing notifications API for the visible notification control, or remove the notification affordance if the current component cannot present it honestly.
- Point settings/profile actions only to routes the current user can access; preserve the existing profile and role-aware navigation behavior.
- Preserve desktop and mobile navigation routes and ensure they visibly indicate the active route.

### Page Controls and Data

- **Projects:** wire search, status, sort, and any supported project/team filters to the fetched project list or existing `getProjects` parameters. Remove the sample-project fallback on request failure.
- **Dashboard:** render values from `getDashboard`; do not invent KPI or AI results. Only expose project/date selectors if the returned data can support them; otherwise remove or disable them. Surface AI request failures.
- **Meetings:** use fetched meetings to render the selected calendar period and make previous/next and view controls change that period. Keep scheduling on the existing endpoint and show failures.
- **Files:** render fetched files, filter by search and selected project using existing data/API parameters, and use the existing upload endpoint for real file selection. A download control must use a real file URL/action or be removed.
- **Project details:** use existing project, task, team, and file endpoints where supported; remove inert selectors/actions and sample-only chart or team data where no real data is available.
- **Chat:** show conversations backed by existing project records and load/send messages through the current project-message API. Do not display fabricated direct-message threads that cannot be loaded or sent.
- **Reports:** surface failed requests and missing values instead of silently substituting placeholder scores; keep the existing working tabs.
- **Kanban, teams, profile, AI settings, user management, and audit logs:** verify visible actions and preserve working API flows; fix only controls found to be inert or misleading.
- **Login:** retain the already-approved English-only behavior; verify form, OAuth, reset-password, and navigation interactions remain intact.

### Error and Empty States

- API failures remain visible through the repository's existing toast or inline error patterns; they must not be replaced by sample data or success-shaped text.
- Empty results and loading states must be distinguishable from errors.
- Keep the user's filter or form input when an API request fails so the action can be retried.

## Constraints and Decisions

- Use the React, TypeScript, Router, API service, and `node:test`/Vite SSR patterns already in the repository.
- Do not add dependencies or backend changes.
- Keep the existing visual design unless a control must be removed or made clearly unavailable.
- The exact filter options and data mappings are left to implementation, based on the response shapes exposed by the existing API and types.

## Acceptance Criteria

1. Every visible actionable control on the current routes either changes state/content, navigates to a valid route, opens a functional form/menu, triggers an existing API action, or is removed/clearly disabled.
2. Project, meeting, file, and chat data shown as live content comes from existing API responses; request failures do not silently become sample data.
3. File upload, project messaging, notifications, and AI responses only show success/content after a successful API response.
4. Search, filters, sort order, month navigation, and view selection have observable effects wherever the underlying data supports them.
5. Focused regression tests cover each repaired interaction group; the full test suite and production build pass.
6. Smoke-test all registered routes and shared desktop/mobile navigation without requiring new server capabilities.

## Remaining for the Builder

- Confirm endpoint response shapes and permissions before wiring a control.
- Choose accessible menu/select primitives consistent with existing components.
- Decide which unsupported visual controls can be removed with the least disruption.
- Keep the implementation and tests split into page-sized tasks while delivering the single app-wide reliability pass.
