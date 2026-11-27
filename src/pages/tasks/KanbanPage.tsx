import React, { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  ChevronDown,
  MoreVertical,
  MessageSquare,
  Calendar,
  X,
  User,
} from 'lucide-react';
import { api } from '../../services/api';
import { Task, Project } from '../../types';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../context/AuthContext';
import { getKanbanFailureState } from './kanbanModel';

const COLUMNS = [
  { id: 'pending',     title: 'To-do',           dotColor: 'bg-purple-600', headerBg: 'bg-purple-50/50' },
  { id: 'in_progress', title: 'In Progress',     dotColor: 'bg-blue-600',   headerBg: 'bg-blue-50/50' },
  { id: 'in_review',   title: 'In Review',       dotColor: 'bg-pink-600',   headerBg: 'bg-pink-50/50' },
  { id: 'completed',   title: 'Completed Tasks', dotColor: 'bg-emerald-600',headerBg: 'bg-emerald-50/50' },
];

const PRIORITY_ORDER: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

type TaskSort = 'priority' | 'due_date';

export const KanbanPage: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();

  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | string | null>(null);
  const [taskScope, setTaskScope] = useState<'mine' | 'all'>('mine');
  const [kanbanData, setKanbanData] = useState<Record<string, Task[]>>({
    pending: [],
    in_progress: [],
    in_review: [],
    completed: [],
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [openColumnMenu, setOpenColumnMenu] = useState<string | null>(null);
  const [columnSort, setColumnSort] = useState<Record<string, TaskSort>>({});

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createTargetStatus, setCreateTargetStatus] = useState('Pending');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [creating, setCreating] = useState(false);

  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);

  const fetchKanban = async (projId: number | string) => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await api.getKanbanBoard(projId);
      if (res?.data) {
        const columns = res.data.columns;
        const getTasks = (columnName: string, key: string): Task[] => {
          const tasks = columns?.[columnName]?.tasks ?? res.data[key];
          return Array.isArray(tasks) ? tasks : [];
        };

        setKanbanData({
          pending: getTasks('Pending', 'pending'),
          in_progress: getTasks('In Progress', 'in_progress'),
          in_review: getTasks('In Review', 'in_review'),
          completed: getTasks('Completed', 'completed'),
        });
      } else {
        const failure = getKanbanFailureState(new Error('Kanban board data is unavailable.'));
        setKanbanData(failure.columns);
        setLoadError(failure.error);
      }
    } catch (error: unknown) {
      const failure = getKanbanFailureState(error);
      setKanbanData(failure.columns);
      setLoadError(failure.error);
      toast(failure.error, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.getProjects({ per_page: 20 })
      .then(res => {
        if (res?.data) {
          const list = Array.isArray(res.data) ? res.data : res.data.data || [];
          setProjects(list);
          if (list.length > 0) setSelectedProjectId(list[0].id);
          else {
            setLoading(false);
            setLoadError('No projects are available.');
          }
        } else {
          setLoading(false);
          setLoadError('Projects are unavailable.');
        }
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'Failed to load projects.';
        setLoading(false);
        setLoadError(message);
        toast(message, 'error');
      });
  }, []);

  useEffect(() => {
    if (selectedProjectId !== null) fetchKanban(selectedProjectId);
  }, [selectedProjectId]);

  useEffect(() => {
    if (!openColumnMenu) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('[data-column-menu]')) {
        setOpenColumnMenu(null);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenColumnMenu(null);
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [openColumnMenu]);

  const handleDragStart = (e: React.DragEvent, id: number) => {
    setDraggedTaskId(id);
    e.dataTransfer.setData('text/plain', String(id));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetCol: string) => {
    e.preventDefault();
    if (!draggedTaskId) return;

    let movedTask: Task | null = null;
    let sourceCol = '';

    Object.entries(kanbanData).forEach(([colKey, tasks]) => {
      const found = tasks.find(t => t.id === draggedTaskId);
      if (found) {
        movedTask = found;
        sourceCol = colKey;
      }
    });

    if (!movedTask || sourceCol === targetCol) return;

    setKanbanData(prev => ({
      ...prev,
      [sourceCol]: prev[sourceCol].filter(t => t.id !== draggedTaskId),
      [targetCol]: [movedTask!, ...prev[targetCol]],
    }));

    const statusMap: Record<string, string> = {
      pending: 'Pending',
      in_progress: 'In Progress',
      in_review: 'In Review',
      completed: 'Completed',
    };

    try {
      await api.updateTaskStatus(draggedTaskId, statusMap[targetCol]);
      toast(`Task moved to ${COLUMNS.find(c => c.id === targetCol)?.title}`, 'success');
    } catch {
      fetchKanban(selectedProjectId);
    } finally {
      setDraggedTaskId(null);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle || selectedProjectId === null) return;
    setCreating(true);
    try {
      await api.createTask({
        project_id: Number(selectedProjectId),
        name: newTaskTitle,
        description: newTaskDesc,
        priority: newTaskPriority,
        status: createTargetStatus as any,
      });
      toast('Task added! 🎉', 'success');
      setCreateModalOpen(false);
      setNewTaskTitle('');
      setNewTaskDesc('');
      fetchKanban(selectedProjectId);
    } catch (err: any) {
      toast(err.message || 'Failed to create task', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-5 pb-12 font-sans">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tasks</h1>
        <p className="text-sm text-slate-500">Manage work across your projects.</p>
      </div>

      {loadError && (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between">
          <span>{loadError}</span>
          {selectedProjectId !== null && (
            <button
              type="button"
              onClick={() => void fetchKanban(selectedProjectId)}
              className="self-start font-semibold underline sm:self-auto"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {loading && <p role="status" className="text-sm text-slate-500">Loading task board...</p>}

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              aria-label="Search tasks"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Select project"
              value={selectedProjectId === null ? '' : String(selectedProjectId)}
              onChange={e => setSelectedProjectId(e.target.value || null)}
              disabled={projects.length === 0}
              className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 pr-9 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:max-w-60"
            >
              {projects.length === 0 && <option value="">Loading projects...</option>}
              {projects.map(project => (
                <option key={project.id} value={String(project.id)}>
                  {project.title || project.name || `Project ${project.id}`}
                </option>
              ))}
            </select>
            <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </div>

          <div className="relative">
            <select
              aria-label="Task scope"
              value={taskScope}
              onChange={e => setTaskScope(e.target.value as 'mine' | 'all')}
              className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 pr-9 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:w-auto"
            >
              <option value="mine">My Tasks</option>
              <option value="all">All Tasks</option>
            </select>
            <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </div>
        </div>
          <button
            onClick={() => { setCreateTargetStatus('Pending'); setCreateModalOpen(true); }}
            disabled={selectedProjectId === null}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#0062FF] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0052D4] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16} aria-hidden="true" />
            <span>Create Task</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-4">
        {COLUMNS.map((col) => {
          const tasks = kanbanData[col.id] || [];
          const filteredTasks = tasks.filter(task => {
            const matchesSearch = (task.title || task.name || '').toLowerCase().includes(search.toLowerCase());
            const assignedUserId = task.assigned_to ?? task.assignee?.id;
            const matchesScope = taskScope === 'all' || (!!user && assignedUserId != null && String(assignedUserId) === String(user.id));
            return matchesSearch && matchesScope;
          });
          const sortedTasks = [...filteredTasks];
          const sortMode = columnSort[col.id];
          if (sortMode === 'priority') {
            sortedTasks.sort((a, b) =>
              (PRIORITY_ORDER[a.priority.toLowerCase()] ?? Number.MAX_SAFE_INTEGER)
              - (PRIORITY_ORDER[b.priority.toLowerCase()] ?? Number.MAX_SAFE_INTEGER)
            );
          } else if (sortMode === 'due_date') {
            const dueDateValue = (task: Task) => {
              const value = task.due_date ? Date.parse(task.due_date) : Number.POSITIVE_INFINITY;
              return Number.isNaN(value) ? Number.POSITIVE_INFINITY : value;
            };
            sortedTasks.sort((a, b) => dueDateValue(a) - dueDateValue(b));
          }
          const priorityTone = (priority: string) => {
            const value = priority.toLowerCase();
            if (value === 'critical' || value === 'high') return 'bg-rose-50 text-rose-600';
            if (value === 'medium') return 'bg-amber-50 text-amber-700';
            if (value === 'low') return 'bg-emerald-50 text-emerald-700';
            return 'bg-slate-100 text-slate-600';
          };

          return (
            <div
              key={col.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
              className="flex min-h-[480px] flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
            >
              
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${col.dotColor}`} />
                  <span className="font-semibold text-sm text-slate-900">{col.title}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                    {filteredTasks.length}
                  </span>
                </div>
                <div className="relative" data-column-menu>
                  <button
                    type="button"
                    aria-label={`${col.title} options`}
                    aria-haspopup="menu"
                    aria-expanded={openColumnMenu === col.id}
                    aria-controls={`column-menu-${col.id}`}
                    onClick={() => setOpenColumnMenu(current => current === col.id ? null : col.id)}
                    className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <MoreVertical size={14} aria-hidden="true" />
                  </button>
                  {openColumnMenu === col.id && (
                    <div
                      id={`column-menu-${col.id}`}
                      role="menu"
                      aria-label={`${col.title} task options`}
                      className="absolute right-0 top-full z-30 mt-1 min-w-44 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setColumnSort(current => ({ ...current, [col.id]: 'priority' }));
                          setOpenColumnMenu(null);
                        }}
                        className="w-full rounded-md px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
                      >
                        Sort by priority
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setColumnSort(current => ({ ...current, [col.id]: 'due_date' }));
                          setOpenColumnMenu(null);
                        }}
                        className="w-full rounded-md px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
                      >
                        Sort by due date
                      </button>
                      {sortMode && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setColumnSort(current => {
                              const next = { ...current };
                              delete next[col.id];
                              return next;
                            });
                            setOpenColumnMenu(null);
                          }}
                          className="w-full rounded-md px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
                        >
                          Clear sorting
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={() => {
                  const statusMap: Record<string, string> = {
                    pending: 'Pending',
                    in_progress: 'In Progress',
                    in_review: 'In Review',
                    completed: 'Completed',
                  };
                  setCreateTargetStatus(statusMap[col.id]);
                  setCreateModalOpen(true);
                }}
                disabled={selectedProjectId === null}
                className="mb-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-blue-300 py-2.5 text-xs font-semibold text-[#0062FF] transition-colors hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>Add Task</span>
                <Plus size={13} />
              </button>

              <div className="flex-1 space-y-3">
                {!loading && sortedTasks.length === 0 && (
                  <p role="status" className="rounded-xl bg-slate-50 px-3 py-5 text-center text-xs text-slate-500">
                    {search
                      ? 'No tasks match your search.'
                      : taskScope === 'mine'
                        ? 'No tasks assigned to you.'
                        : 'No tasks in this column.'}
                  </p>
                )}
                {sortedTasks.map((t) => (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, t.id)}
                    className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="min-w-0 break-words text-sm font-semibold leading-snug text-slate-900">{t.title || t.name}</h4>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${priorityTone(t.priority || '')}`}>
                        {t.priority || '—'}
                      </span>
                    </div>

                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {t.description || 'No description provided.'}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <User size={13} className="shrink-0 text-slate-400" aria-hidden="true" />
                        <span className="truncate">{t.assignee?.name || 'Unassigned'}</span>
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <MessageSquare size={12} className="text-slate-400" aria-hidden="true" />
                          {t.comments_count ?? '—'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar size={12} className="text-slate-400" aria-hidden="true" />
                          {t.due_date || '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          );
        })}
      </div>

      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-task-title"
            className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-in fade-in"
          >
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <h3 id="create-task-title" className="text-base font-semibold text-slate-900">Add New Task ({createTargetStatus})</h3>
              <button
                type="button"
                aria-label="Close create task dialog"
                onClick={() => setCreateModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label htmlFor="create-task-name" className="mb-1 block text-xs font-semibold text-slate-700">Task Title</label>
                <input
                  id="create-task-name"
                  type="text"
                  placeholder="e.g. Chat Screen Prototyping"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="create-task-description" className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
                <textarea
                  id="create-task-description"
                  rows={3}
                  placeholder="Details for this task..."
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  className="w-full p-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="create-task-priority" className="mb-1 block text-xs font-semibold text-slate-700">Priority</label>
                <select
                  id="create-task-priority"
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value as any)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none bg-white"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="mt-2 h-11 w-full rounded-xl bg-[#0062FF] text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0052D4] disabled:opacity-50"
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
