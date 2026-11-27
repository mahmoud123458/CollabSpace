import React, { Suspense, lazy } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import { AppLayout } from './components/layout/AppLayout';
import { APP_ROUTES, PROJECT_DETAILS_ROUTE } from './appRouteModel';

const LoginPage         = lazy(() => import('./pages/auth/LoginPage'));
const DashboardPage     = lazy(() => import('./pages/dashboard/DashboardPage').then(m => ({ default: m.DashboardPage })));
const ProjectsListPage  = lazy(() => import('./pages/projects/ProjectsListPage').then(m => ({ default: m.ProjectsListPage })));
const ProjectDetailsPage = lazy(() => import('./pages/projects/ProjectDetailsPage').then(m => ({ default: m.ProjectDetailsPage })));
const KanbanPage        = lazy(() => import('./pages/tasks/KanbanPage').then(m => ({ default: m.KanbanPage })));
const MeetingsPage      = lazy(() => import('./pages/meetings/MeetingsPage').then(m => ({ default: m.MeetingsPage })));
const ProjectChatPage   = lazy(() => import('./pages/chat/ProjectChatPage').then(m => ({ default: m.ProjectChatPage })));
const AIChatPage        = lazy(() => import('./pages/chat/AIChatPage').then(m => ({ default: m.AIChatPage })));
const ReportsPage       = lazy(() => import('./pages/reports/ReportsPage').then(m => ({ default: m.ReportsPage })));
const ProfilePage       = lazy(() => import('./pages/profile/ProfilePage').then(m => ({ default: m.ProfilePage })));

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

function RequireAuth({ children }: { children: JSX.Element }) {
  const { token, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!token) {
    return <Navigate to={APP_ROUTES.login} state={{ from: location }} replace />;
  }
  return children;
}

function GuestOnly({ children }: { children: JSX.Element }) {
  const { token, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (token) return <Navigate to={APP_ROUTES.dashboard} replace />;
  return children;
}

function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path={APP_ROUTES.login} element={<GuestOnly><LoginPage /></GuestOnly>} />

        <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
          <Route path={APP_ROUTES.dashboard} element={<DashboardPage />} />
          <Route path={APP_ROUTES.projects} element={<ProjectsListPage />} />
          <Route path={PROJECT_DETAILS_ROUTE} element={<ProjectDetailsPage />} />
          <Route path={APP_ROUTES.tasks} element={<KanbanPage />} />
          <Route path={APP_ROUTES.meetings} element={<MeetingsPage />} />
          <Route path={APP_ROUTES.chat} element={<ProjectChatPage />} />
          <Route path={APP_ROUTES.askAI} element={<AIChatPage />} />
          <Route path={APP_ROUTES.reports} element={<ReportsPage />} />
          <Route path={APP_ROUTES.profile} element={<ProfilePage />} />
          <Route path={APP_ROUTES.profileSettings} element={<ProfilePage />} />
        </Route>

        <Route path="/" element={<Navigate to={APP_ROUTES.dashboard} replace />} />
        <Route path="*" element={<Navigate to={APP_ROUTES.dashboard} replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
