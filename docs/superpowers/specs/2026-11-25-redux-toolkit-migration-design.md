# Redux Toolkit Migration Design

## Intent

Move application-wide state, page data, and API request workflows to Redux
Toolkit with `createAsyncThunk`, while keeping CollabSpace's current screens,
routes, and user-visible behavior intact. The goal is one consistent place to
coordinate state and asynchronous work across the application.

## Goals

- Add Redux Toolkit and React Redux and provide a typed Redux store to the app.
- Represent authentication, language, and the light-only theme in Redux.
- Move API-backed reads and mutations used by pages and shared UI into
  feature-oriented async thunks and reducers.
- Expose loading, success, and error state to the components that need it.
- Preserve existing API endpoints, request/response behavior, authorization,
  route protection, persistence, and UI behavior.
- Keep state serializable and use typed dispatch and selector hooks.

## Non-goals

- Changing the backend, API contracts, visual design, route structure, or
  product features.
- Introducing RTK Query or another data-fetching/caching library.
- Moving short-lived presentation state (for example, open dialogs, unsubmitted
  input values, and temporary selection) into Redux unless multiple parts of
  the app need to share it.
- Reworking the existing API service beyond the changes required to use it
  reliably from thunks.

## Current project context and constraints

- This is a React 18, TypeScript, and Vite application.
- `AuthContext` owns user, token, loading, login/register/logout, profile
  refresh, and role-derived flags. The API service persists the token and emits
  an `auth:unauthorized` browser event on an expired session.
- `LanguageContext` owns English/Arabic selection and synchronizes document
  language/direction and local storage.
- `ThemeContext` currently enforces light mode; that behavior must remain
  light-only.
- Pages and shared UI call the singleton API service directly. API-backed
  workflows occur in authentication, dashboard, projects, tasks, teams,
  meetings, files, chat, reports, profile, administration, the navbar, sidebar,
  and AI assistant drawer.
- Several pages also own local form, modal, filter, and display state. Keep
  transient UI state local as described under Non-goals.
- The app currently has no Redux dependencies or visible test script. The
  existing production build (`npm run build`) is the baseline validation.

## Approaches considered

1. **Redux Toolkit with `createAsyncThunk` (chosen):** use feature slices and
   explicit pending/fulfilled/rejected reducers for API operations. This is
   the requested approach and fits the existing API service without requiring
   an API-layer rewrite. It requires deliberate request-state and cache
   handling in reducers.
2. **Redux Toolkit with RTK Query:** use generated endpoint hooks and caching
   for server data. This reduces request boilerplate, but differs from the
   selected async-thunk approach and introduces a different API workflow.
3. **Legacy Redux with hand-written actions and middleware:** offers low-level
   control but requires more repetitive setup and is not the recommended
   modern Redux approach for a new Redux integration.

## Design

- Configure a single Redux store with `configureStore`, typed `RootState` and
  `AppDispatch`, and reusable typed hooks.
- Install the React Redux provider at the application entry point.
- Organize slices and thunks by domain. The builder should choose the smallest
  coherent domain boundaries after reviewing the API calls, avoiding one
  oversized slice or one thunk per trivial helper.
- Use `createAsyncThunk` for API operations. Reducers should explicitly track
  request status and meaningful errors where components need them; use
  `rejectWithValue` for API errors that can be presented to users.
- Keep the API service as the HTTP boundary and have thunks call its existing
  methods. Do not duplicate endpoint construction or `fetch` behavior in
  components.
- Move auth lifecycle and role selectors to Redux, preserving token
  persistence, the unauthorized-session behavior, loading guards, and existing
  login/registration/social-auth behavior.
- Move language preference to Redux and preserve local-storage persistence plus
  `document.documentElement.lang` and `dir` synchronization. Keep theme state
  light-only and preserve the current light-mode configuration.
- Migrate API-backed state and operations for every existing page and shared
  component, including notifications and assistant requests. Components should
  dispatch thunks and select state rather than call API methods directly.
- Keep ephemeral presentation state local. Do not put promises, errors as
  `Error` objects, DOM objects, or other non-serializable values in Redux.
- Remove obsolete Context providers/hooks once all their consumers use Redux.
  Keep unrelated providers, such as toast notifications, unchanged.
- Preserve lazy-loaded routing and the current `RequireAuth` / `GuestOnly`
  behavior by reading auth state from the store.

## Migration boundaries

The migration covers the following current API consumers:

- Authentication: `src/pages/auth/LoginPage.tsx` and auth state in
  `src/context/AuthContext.tsx`.
- Workspace shell and assistant: `src/components/layout/Navbar.tsx`,
  `src/components/layout/Sidebar.tsx`, and
  `src/components/ai/AIAssistantDrawer.tsx`.
- Dashboard and projects: `src/pages/dashboard/DashboardPage.tsx`,
  `src/pages/projects/ProjectsListPage.tsx`, and
  `src/pages/projects/ProjectDetailsPage.tsx`.
- Tasks, teams, meetings, files, chat, and reports:
  `src/pages/tasks/KanbanPage.tsx`, `src/pages/teams/TeamsPage.tsx`,
  `src/pages/meetings/MeetingsPage.tsx`, `src/pages/files/FilesPage.tsx`,
  `src/pages/chat/ProjectChatPage.tsx`, and
  `src/pages/reports/ReportsPage.tsx`.
- Profile and administration: `src/pages/profile/ProfilePage.tsx`,
  `src/pages/admin/AISettingsPage.tsx`,
  `src/pages/admin/AuditLogsPage.tsx`, and
  `src/pages/admin/UserManagementPage.tsx`.

## Open to the builder

- Exact slice boundaries and state shape, provided domain ownership remains
  clear and duplicated server state is avoided.
- Whether a shared request-state helper is justified by repeated patterns.
- The best testing setup for thunk and reducer behavior; do not add a new test
  framework solely for incidental coverage.
- How to sequence the migration so the application remains buildable after
  each coherent batch.

## Acceptance criteria

- All listed API consumers use Redux async thunks for API-backed workflows;
  no page/shared component directly invokes the API service for those
  workflows.
- Auth, language, and theme behavior matches the current app, including
  persisted token/language and a light-only theme.
- Route guards, loading/error states, and existing user-visible interactions
  continue to work.
- TypeScript and the production Vite build pass with `npm run build`.
