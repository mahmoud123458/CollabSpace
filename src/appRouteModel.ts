export const APP_ROUTES = {
  login: '/login',
  dashboard: '/dashboard',
  projects: '/projects',
  tasks: '/kanban',
  chat: '/chat',
  askAI: '/ask-ai',
  meetings: '/meetings',
  reports: '/reports',
  profile: '/profile',
  profileSettings: '/profile/settings',
} as const;

export const PROJECT_DETAILS_ROUTE = '/projects/:id';

export function buildProjectDetailsPath(projectId: number | string): string {
  return `/projects/${projectId}`;
}

export const PRIMARY_NAVIGATION = [
  { to: APP_ROUTES.dashboard, label: 'Dashboard' },
  { to: APP_ROUTES.projects, label: 'Projects' },
  { to: APP_ROUTES.tasks, label: 'Tasks' },
  { to: APP_ROUTES.chat, label: 'Chats' },
  { to: APP_ROUTES.meetings, label: 'Meetings' },
  { to: APP_ROUTES.reports, label: 'Reports' },
] as const;
