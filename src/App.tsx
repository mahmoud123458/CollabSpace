import React, { Suspense, lazy } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import { AppLayout } from './components/layout/AppLayout';

// ── Lazy‑loaded pages (named exports → wrap with default shim) ─────────────
const LoginPage         = lazy(() => import('./pages/auth/LoginPage'));
const DashboardPage     = lazy(() => import('./pages/dashboard/DashboardPage').then(m => ({ default: m.DashboardPage })));
const ProjectsListPage  = lazy(() => import('./pages/projects/ProjectsListPage').then(m => ({ default: m.ProjectsListPage })));
const ProjectDetailsPage= lazy(() => import('./pages/projects/ProjectDetailsPage').then(m => ({ default: m.ProjectDetailsPage })));
const KanbanPage        = lazy(() => import('./pages/tasks/KanbanPage').then(m => ({ default: m.KanbanPage })));
const TeamsPage         = lazy(() => import('./pages/teams/TeamsPage').then(m => ({ default: m.TeamsPage })));
const MeetingsPage      = lazy(() => import('./pages/meetings/MeetingsPage').then(m => ({ default: m.MeetingsPage })));
const FilesPage         = lazy(() => import('./pages/files/FilesPage').then(m => ({ default: m.FilesPage })));
const ProjectChatPage   = lazy(() => import('./pages/chat/ProjectChatPage').then(m => ({ default: m.ProjectChatPage })));
const ReportsPage       = lazy(() => import('./pages/reports/ReportsPage').then(m => ({ default: m.ReportsPage })));
const UserManagementPage= lazy(() => import('./pages/admin/UserManagementPage').then(m => ({ default: m.UserManagementPage })));
const AISettingsPage    = lazy(() => import('./pages/admin/AISettingsPage').then(m => ({ default: m.AISettingsPage })));
const AuditLogsPage     = lazy(() => import('./pages/admin/AuditLogsPage').then(m => ({ default: m.AuditLogsPage })));
const ProfilePage       = lazy(() => import('./pages/profile/ProfilePage').then(m => ({ default: m.ProfilePage })));

// ── Full‑page spinner ──────────────────────────────────────────────────────
function PageLoader() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin" />
        <span className="text-slate-500 text-sm">Loading…</span>
      </div>
    </div>
  );
}

// ── Protected route guard ─────────────────────────────────────────────────
function RequireAuth({ children }: { children: JSX.Element }) {
  const { token, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

// ── Guest route guard (redirects authenticated users away from /login) ────
function GuestOnly({ children }: { children: JSX.Element }) {
  const { token, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (token) return <Navigate to="/dashboard" replace />;
  return children;
}

// ── Inner router (needs AuthContext) ──────────────────────────────────────
function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />

        {/* Protected – wrapped in AppLayout */}
        <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
          <Route path="/dashboard"          element={<DashboardPage />} />
          <Route path="/projects"           element={<ProjectsListPage />} />
          <Route path="/projects/:id"       element={<ProjectDetailsPage />} />
          <Route path="/kanban"             element={<KanbanPage />} />
          <Route path="/teams"              element={<TeamsPage />} />
          <Route path="/meetings"           element={<MeetingsPage />} />
          <Route path="/files"              element={<FilesPage />} />
          <Route path="/chat"              element={<ProjectChatPage />} />
          <Route path="/reports"            element={<ReportsPage />} />
          <Route path="/admin/users"        element={<UserManagementPage />} />
          <Route path="/admin/ai-settings"  element={<AISettingsPage />} />
          <Route path="/admin/audit-logs"   element={<AuditLogsPage />} />
          <Route path="/profile"            element={<ProfilePage />} />
        </Route>

        {/* Fallback redirects */}
        <Route path="/"  element={<Navigate to="/dashboard" replace />} />
        <Route path="*"  element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}

// ── Root App ──────────────────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <LanguageProvider>
          <ToastProvider>
            <AuthProvider>
              <AppRoutes />
            </AuthProvider>
          </ToastProvider>
        </LanguageProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
