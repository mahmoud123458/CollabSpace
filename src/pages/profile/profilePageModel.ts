import type { ProjectFile, Task } from '../../types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function getCollection<T>(response: unknown, key: 'tasks' | 'files', label: string): T[] {
  if (Array.isArray(response)) return response as T[];
  if (!isRecord(response)) throw new Error(`Invalid ${label} response.`);

  const candidates = [response.data, response];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate as T[];
    if (!isRecord(candidate)) continue;
    if (Array.isArray(candidate[key])) return candidate[key] as T[];
    if (Array.isArray(candidate.data)) return candidate.data as T[];
  }

  throw new Error(`Invalid ${label} response.`);
}

export function getProfileTasks(response: unknown): Task[] {
  return getCollection<Task>(response, 'tasks', 'task');
}

export function getProfileFiles(response: unknown): ProjectFile[] {
  return getCollection<ProjectFile>(response, 'files', 'file');
}
