import type { Project, ProjectFile, Task, Team, TeamMember } from '../../types';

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

const MAX_PROJECT_FILE_SIZE = 25 * 1024 * 1024;
const PROJECT_FILE_EXTENSIONS = new Set(['pdf', 'doc', 'docx', 'png', 'jpg', 'jpeg']);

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

function boundedPercentage(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function getTaskCompletion(completed: number | undefined, total: number | undefined): number | null {
  if (
    typeof completed !== 'number'
    || !Number.isFinite(completed)
    || typeof total !== 'number'
    || !Number.isFinite(total)
    || total <= 0
  ) {
    return null;
  }
  return boundedPercentage((completed / total) * 100);
}

export function getTeamCompletion(team: Team): number | null {
  if (typeof team.completion_percentage === 'number' && Number.isFinite(team.completion_percentage)) {
    return boundedPercentage(team.completion_percentage);
  }
  return getTaskCompletion(team.completed_tasks, team.total_tasks);
}

export function getMemberCompletion(member: TeamMember): number | null {
  if (typeof member.progress_percentage === 'number' && Number.isFinite(member.progress_percentage)) {
    return boundedPercentage(member.progress_percentage);
  }
  return getTaskCompletion(member.tasks_completed, member.tasks_total);
}

export function validateProjectFile(file: { name: string; size: number }): string | null {
  if (!Number.isFinite(file.size) || file.size < 0 || file.size > MAX_PROJECT_FILE_SIZE) {
    return 'Files must be 25 MB or smaller.';
  }
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!extension || !PROJECT_FILE_EXTENSIONS.has(extension)) {
    return 'Choose a supported PDF, DOC, DOCX, PNG, JPG, or JPEG file.';
  }
  return null;
}

export function getRecentProjectFiles(files: ProjectFile[]): ProjectFile[] {
  const hasValidTimestamps = files.every(file => (
    typeof file.created_at === 'string'
    && Number.isFinite(Date.parse(file.created_at))
  ));
  const orderedFiles = hasValidTimestamps
    ? [...files].sort((left, right) => Date.parse(right.created_at!) - Date.parse(left.created_at!))
    : files;
  return orderedFiles.slice(0, 3);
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
    return boundedPercentage(progress);
  }

  const total = project.tasks_statistics?.total ?? project.tasks_total;
  const completed = project.tasks_statistics?.completed ?? project.tasks_completed;
  if (typeof total !== 'number' || typeof completed !== 'number' || total <= 0) return null;

  return boundedPercentage((completed / total) * 100);
}
