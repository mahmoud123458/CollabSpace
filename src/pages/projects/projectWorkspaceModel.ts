import type { Project } from '../../types';

export const PROJECT_WORKSPACE_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'teams', label: 'Teams' },
  { id: 'files', label: 'Files' },
] as const;

export type ProjectWorkspaceTab = (typeof PROJECT_WORKSPACE_TABS)[number]['id'];

export function getProjectProgress(project: Project): number | null {
  const progress = project.progress_percentage ?? project.progress;
  if (typeof progress === 'number' && Number.isFinite(progress)) {
    return Math.max(0, Math.min(100, progress));
  }

  const total = project.tasks_statistics?.total ?? project.tasks_total;
  const completed = project.tasks_statistics?.completed ?? project.tasks_completed;
  if (typeof total !== 'number' || typeof completed !== 'number' || total <= 0) return null;

  return Math.max(0, Math.min(100, (completed / total) * 100));
}
