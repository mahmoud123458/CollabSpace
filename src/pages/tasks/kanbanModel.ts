import type { Task } from '../../types';

export function getKanbanFailureState(error: unknown): {
  columns: Record<string, Task[]>;
  error: string;
} {
  return {
    columns: {
      pending: [],
      in_progress: [],
      in_review: [],
      completed: [],
    },
    error: error instanceof Error && error.message
      ? error.message
      : 'Failed to load tasks.',
  };
}
