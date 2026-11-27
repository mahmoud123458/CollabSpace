import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarDays, MessageSquare, Plus, User, X } from 'lucide-react';
import { api } from '../../services/api';
import type { Task } from '../../types';
import { getProjectTaskColumns, ProjectTaskColumns } from './projectWorkspaceModel';

interface ProjectTasksTabProps {
  projectId: number | string;
}

type ProjectTaskColumnId = keyof ProjectTaskColumns;
type TaskPriority = 'low' | 'medium' | 'high';

const COLUMNS: Array<{ id: ProjectTaskColumnId; title: string; status: string; headerClass: string }> = [
  { id: 'pending', title: 'To-do', status: 'Pending', headerClass: 'bg-slate-50' },
  { id: 'in_progress', title: 'In Progress', status: 'In Progress', headerClass: 'bg-blue-50' },
  { id: 'in_review', title: 'In Review', status: 'In Review', headerClass: 'bg-pink-50' },
  { id: 'completed', title: 'Completed Tasks', status: 'Completed', headerClass: 'bg-emerald-50' },
];

function requestError(reason: unknown, fallback: string): string {
  return reason instanceof Error && reason.message.trim() ? reason.message : fallback;
}

function getPriorityClass(priority: string): string {
  switch (priority.toLowerCase()) {
    case 'critical':
    case 'high':
      return 'bg-rose-50 text-rose-600';
    case 'medium':
      return 'bg-amber-50 text-amber-700';
    case 'low':
      return 'bg-emerald-50 text-emerald-700';
    default:
      return 'bg-slate-100 text-slate-600';
  }
}

export const ProjectTasksTab: React.FC<ProjectTasksTabProps> = ({ projectId }) => {
  const [columns, setColumns] = useState<ProjectTaskColumns | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createTargetStatus, setCreateTargetStatus] = useState('Pending');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('medium');
  const [creating, setCreating] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null);
  const requestId = useRef(0);

  const loadBoard = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setLoadError(null);
    setColumns(null);
    try {
      const response = await api.getKanbanBoard(projectId);
      if (currentRequest !== requestId.current) return;
      const nextColumns = getProjectTaskColumns(response);
      if (!nextColumns) {
        setLoadError('Project tasks are unavailable.');
        return;
      }
      setColumns(nextColumns);
    } catch (reason: unknown) {
      if (currentRequest === requestId.current) {
        setLoadError(requestError(reason, 'Failed to load project tasks.'));
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadBoard();
    return () => {
      requestId.current += 1;
    };
  }, [loadBoard]);

  const openCreateDialog = (status: string) => {
    setCreateTargetStatus(status);
    setActionError(null);
    setCreateDialogOpen(true);
  };

  const handleCreateTask = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newTaskTitle.trim();
    const numericProjectId = Number(projectId);
    if (!name || !Number.isFinite(numericProjectId)) return;

    setCreating(true);
    setActionError(null);
    try {
      await api.createTask({
        project_id: Number(projectId),
        name,
        description: newTaskDescription.trim() || undefined,
        priority: newTaskPriority,
        status: createTargetStatus,
      });
      setCreateDialogOpen(false);
      setNewTaskTitle('');
      setNewTaskDescription('');
      setNewTaskPriority('medium');
      await loadBoard();
    } catch (reason: unknown) {
      setActionError(requestError(reason, 'Failed to create task.'));
    } finally {
      setCreating(false);
    }
  };

  const handleDrop = async (event: React.DragEvent, targetColumn: ProjectTaskColumnId) => {
    event.preventDefault();
    if (draggedTaskId === null || !columns) return;

    const sourceColumn = COLUMNS.find(column => columns[column.id].some(task => task.id === draggedTaskId));
    if (!sourceColumn || sourceColumn.id === targetColumn) {
      setDraggedTaskId(null);
      return;
    }

    const target = COLUMNS.find(column => column.id === targetColumn);
    if (!target) return;

    setUpdatingTaskId(draggedTaskId);
    setActionError(null);
    try {
      await api.updateTaskStatus(draggedTaskId, target.status);
      await loadBoard();
    } catch (reason: unknown) {
      setActionError(requestError(reason, 'Failed to update task status.'));
      await loadBoard();
    } finally {
      setDraggedTaskId(null);
      setUpdatingTaskId(null);
    }
  };

  return (
    <div className="space-y-4">
      {actionError && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {actionError}
        </p>
      )}

      {loadError ? (
        <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between">
          <p role="alert">{loadError}</p>
          <button type="button" onClick={() => void loadBoard()} className="self-start font-semibold underline sm:self-auto">
            Retry
          </button>
        </div>
      ) : loading && !columns ? (
        <p role="status" className="py-8 text-center text-sm text-slate-500">Loading project tasks...</p>
      ) : columns ? (
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map(column => {
            const tasks = columns[column.id];
            return (
              <section
                key={column.id}
                aria-label={column.title}
                onDragOver={event => event.preventDefault()}
                onDrop={event => void handleDrop(event, column.id)}
                className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <header className={`flex items-center justify-between px-4 py-4 ${column.headerClass}`}>
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-blue-600" />
                    {column.title}
                  </h2>
                  <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs text-slate-600">{tasks.length}</span>
                </header>
                <div className="p-3">
                  <button
                    type="button"
                    onClick={() => openCreateDialog(column.status)}
                    className="mb-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-blue-300 py-2.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50"
                  >
                    Add Task <Plus size={13} aria-hidden="true" />
                  </button>
                  <div className="space-y-3">
                    {tasks.length === 0 ? (
                      <p role="status" className="rounded-xl bg-slate-50 px-3 py-5 text-center text-xs text-slate-500">
                        No tasks in this column.
                      </p>
                    ) : tasks.map((task: Task) => (
                      <article
                        key={task.id}
                        draggable={updatingTaskId !== task.id}
                        onDragStart={event => {
                          setDraggedTaskId(task.id);
                          event.dataTransfer.setData('text/plain', String(task.id));
                        }}
                        className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:shadow-md active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="min-w-0 break-words text-sm font-semibold text-slate-900">
                            {task.title || task.name}
                          </h3>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${getPriorityClass(task.priority || '')}`}>
                            {task.priority || '—'}
                          </span>
                        </div>
                        <p className="line-clamp-2 text-xs leading-relaxed text-slate-500">
                          {task.description || 'No description provided.'}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[10px] text-slate-500">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <User size={12} aria-hidden="true" />
                            <span className="truncate">{task.assignee?.name || 'Unassigned'}</span>
                          </span>
                          <span className="flex items-center gap-3">
                            <span className="flex items-center gap-1">
                              <MessageSquare size={11} aria-hidden="true" />
                              {task.comments_count ?? '—'}
                            </span>
                            <span className="flex items-center gap-1">
                              <CalendarDays size={11} aria-hidden="true" />
                              {task.due_date || '—'}
                            </span>
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <p role="status" className="py-8 text-center text-sm text-slate-500">No task board is available.</p>
      )}

      {createDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-project-task-title"
            className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 id="create-project-task-title" className="text-base font-semibold text-slate-900">
                Add Task · {createTargetStatus}
              </h2>
              <button
                type="button"
                aria-label="Close add task dialog"
                onClick={() => setCreateDialogOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label htmlFor="project-task-name" className="mb-1 block text-xs font-semibold text-slate-700">Task Title</label>
                <input
                  id="project-task-name"
                  type="text"
                  required
                  value={newTaskTitle}
                  onChange={event => setNewTaskTitle(event.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="project-task-description" className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
                <textarea
                  id="project-task-description"
                  rows={3}
                  value={newTaskDescription}
                  onChange={event => setNewTaskDescription(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="project-task-priority" className="mb-1 block text-xs font-semibold text-slate-700">Priority</label>
                <select
                  id="project-task-priority"
                  value={newTaskPriority}
                  onChange={event => setNewTaskPriority(event.target.value as TaskPriority)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              {actionError && <p role="alert" className="text-sm text-rose-600">{actionError}</p>}
              <button
                type="submit"
                disabled={creating || !newTaskTitle.trim()}
                className="h-11 w-full rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creating ? 'Adding...' : 'Add Task'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
