import type { DashboardData } from '../../types';

export interface DashboardMetrics {
  totalTasks: number | null;
  activeTasks: number | null;
  completedTasks: number | null;
  overdueTasks: number | null;
}

export function getDashboardMetrics(data: DashboardData | null): DashboardMetrics | null {
  const tasks = data?.overview?.tasks;
  if (!tasks) return null;

  return {
    totalTasks: tasks.total ?? null,
    activeTasks: tasks.in_progress ?? null,
    completedTasks: tasks.completed ?? null,
    overdueTasks: tasks.overdue ?? null,
  };
}
