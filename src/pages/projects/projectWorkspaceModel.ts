import type { Project, Task } from '../../types';

export const PROJECT_WORKSPACE_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'teams', label: 'Teams' },
  { id: 'files', label: 'Files' },
] as const;

export type ProjectWorkspaceTab = (typeof PROJECT_WORKSPACE_TABS)[number]['id'];

export interface ProjectTaskColumns {
  pending: Task[];
  in_progress: Task[];
  in_review: Task[];
  completed: Task[];
}

const TASK_COLUMN_SHAPES = [
  ['pending', 'Pending'],
  ['in_progress', 'In Progress'],
  ['in_review', 'In Review'],
  ['completed', 'Completed'],
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTask(value: unknown): value is Task {
  return isRecord(value)
    && typeof value.id === 'number'
    && typeof value.project_id === 'number'
    && typeof value.name === 'string'
    && typeof value.priority === 'string'
    && typeof value.status === 'string';
}

export function getProjectTaskColumns(response: unknown): ProjectTaskColumns | null {
  if (!isRecord(response)) return null;
  const data = isRecord(response.data) ? response.data : response;
  const nestedColumns = isRecord(data.columns) ? data.columns : null;
  const values: Partial<ProjectTaskColumns> = {};
  let hasColumnData = false;

  for (const [key, title] of TASK_COLUMN_SHAPES) {
    let tasks: unknown;
    if (nestedColumns && Object.prototype.hasOwnProperty.call(nestedColumns, title)) {
      const column = nestedColumns[title];
      if (Array.isArray(column)) {
        tasks = column;
      } else if (isRecord(column) && Array.isArray(column.tasks)) {
        tasks = column.tasks;
      } else {
        return null;
      }
    } else if (Object.prototype.hasOwnProperty.call(data, key)) {
      tasks = data[key];
      if (!Array.isArray(tasks)) return null;
    }

    if (Array.isArray(tasks)) {
      if (!tasks.every(isTask)) return null;
      values[key] = tasks;
      hasColumnData = true;
    } else {
      values[key] = [];
    }
  }

  if (!hasColumnData) return null;
  return {
    pending: values.pending ?? [],
    in_progress: values.in_progress ?? [],
    in_review: values.in_review ?? [],
    completed: values.completed ?? [],
  };
}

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
