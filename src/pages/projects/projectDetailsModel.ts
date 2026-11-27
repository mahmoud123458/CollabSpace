import type { Project } from '../../types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function responseList<T>(value: unknown): T[] | null {
  if (Array.isArray(value)) return value as T[];
  if (!isRecord(value)) return null;

  for (const key of ['data', 'items', 'teams']) {
    const nested = value[key];
    if (Array.isArray(nested)) return nested as T[];
    if (isRecord(nested)) {
      const list = responseList<T>(nested);
      if (list !== null) return list;
    }
  }
  return null;
}

export function mergeProjectDates(project: Project, fallback?: Project | null): Project {
  return {
    ...project,
    start_date: project.start_date || fallback?.start_date || null,
    deadline: project.deadline || fallback?.deadline || null,
  };
}
