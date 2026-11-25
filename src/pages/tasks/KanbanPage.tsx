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
  const [search, setSearch] = useState('');
  const [openColumnMenu, setOpenColumnMenu] = useState<string | null>(null);
  const [columnSort, setColumnSort] = useState<Record<string, TaskSort>>({});

  // Create Task Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createTargetStatus, setCreateTargetStatus] = useState('Pending');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [creating, setCreating] = useState(false);

  // Drag and drop state
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);

  const fetchKanban = async (projId: number | string) => {
    try {
      setLoading(true);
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
      }
    } catch {
      // Fallback sample data matching Figma
      setKanbanData({
        pending: [
          { id: 101, title: 'Creat Wireframes', priority: 'high', description: 'Initial layout and structure for mani page', comments_count: 8, due_date: 'Dec 12' } as any,
          { id: 102, title: 'User Research Analysis', priority: 'medium', description: 'Initial layout and structure for mani page', comments_count: 8, due_date: 'Dec 12' } as any,
          { id: 103, title: 'Design System Updates', priority: 'low', description: 'Update component library with new brand color', comments_count: 8, due_date: 'Dec 12' } as any,
        ],
        in_progress: [
          { id: 104, title: 'Chat Screen Prototyping', priority: 'high', description: 'Create Interactive Prototype for Chat screen', progress: 62, comments_count: 8, due_date: 'Dec 12' } as any,
          { id: 105, title: 'Create Miro interaction', priority: 'low', description: 'Initial layout and structure for mani page', progress: 32, comments_count: 8, due_date: 'Dec 12' } as any,
        ],
        in_review: [
          { id: 106, title: 'Mobile Resposivness', priority: 'high', description: 'Create Interactive Prototype for Chat screen', reviewer: 'Ali Hassan', comments_count: 8, due_date: 'Dec 12' } as any,
          { id: 107, title: 'Accessibility Audit', priority: 'low', description: 'Initial layout and structure for mani page', reviewer: 'Ali Hassan', comments_count: 8, due_date: 'Dec 12' } as any,
        ],
        completed: [
          { id: 108, title: 'Login Screen', priority: 'high', description: 'Create Interactive Prototype for Chat screen', comments_count: 8, due_date: 'Dec 12' } as any,
          { id: 109, title: 'Survey', priority: 'low', description: 'Initial layout and structure for mani page', comments_count: 8, due_date: 'Dec 12' } as any,
        ],
      });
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
        }
      })
      .catch(() => {});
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

    // Optimistic UI update
    setKanbanData(prev => ({
      ...prev,
      [sourceCol]: prev[sourceCol].filter(t => t.id !== draggedTaskId),
      [targetCol]: [movedTask!, ...prev[targetCol]],
    }));

    // Map to API status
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
    <div className="space-y-6 pb-12 font-sans">
      
      {/* ─── Top Filter Controls Matching Figma ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        
        {/* Left: Search + Dropdowns */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative w-64">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#F3F4F6] rounded-full py-2 pl-9 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Select project"
              value={selectedProjectId === null ? '' : String(selectedProjectId)}
              onChange={e => setSelectedProjectId(e.target.value || null)}
              disabled={projects.length === 0}
              className="appearance-none max-w-60 px-4 py-2 pr-9 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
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
              className="appearance-none px-4 py-2 pr-9 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <option value="mine">My Tasks</option>
              <option value="all">All Tasks</option>
            </select>
            <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </div>
        </div>

        {/* Right: + Create Task Blue Button */}
        <button
          onClick={() => { setCreateTargetStatus('Pending'); setCreateModalOpen(true); }}
          disabled={selectedProjectId === null}
          className="flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0062FF] hover:bg-[#0052D4] text-white font-bold text-xs shadow-md shadow-[#0062FF]/20 transition-all active:scale-[0.99] self-start sm:self-auto disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>Create Task</span>
          <Plus size={14} />
        </button>

      </div>

      {/* ─── 4 FIGMA KANBAN COLUMNS ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-start">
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

          return (
            <div
              key={col.id}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, col.id)}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 flex flex-col min-h-[620px]"
            >
              
              {/* Column Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${col.dotColor}`} />
                  <span className="font-bold text-xs text-slate-900">{col.title}</span>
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

              {/* Dashed "+ Add Task" Button */}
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
                className="w-full py-2.5 rounded-full border border-dashed border-[#0062FF] text-[#0062FF] hover:bg-blue-50/50 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all mb-4 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Add Task</span>
                <Plus size={13} />
              </button>

              {/* Task Cards Stack */}
              <div className="space-y-3 flex-1">
                {sortedTasks.map((t) => (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, t.id)}
                    className="p-4 rounded-xl border border-slate-200/80 bg-white shadow-sm hover:border-slate-300 transition-all cursor-grab active:cursor-grabbing space-y-2.5"
                  >
                    
                    {/* Title + Priority */}
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-xs text-slate-900 leading-snug">{t.title || t.name}</h4>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded capitalize shrink-0 ${
                        t.priority === 'high' ? 'bg-rose-50 text-rose-600' : t.priority === 'medium' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'
                      }`}>
                        {t.priority || 'High'}
                      </span>
                    </div>

                    {/* Description */}
                    <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                      {t.description || 'Initial layout and structure for mani page'}
                    </p>

                    {/* Progress Bar (on In Progress tasks) */}
                    {(col.id === 'in_progress' || (t as any).progress) && (
                      <div className="space-y-1 pt-1">
                        <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
                          <span>Progress</span>
                          <span>{(t as any).progress || 62}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-[#0062FF] rounded-full" style={{ width: `${(t as any).progress || 62}%` }} />
                        </div>
                      </div>
                    )}

                    {/* Reviewer Row (on In Review tasks) */}
                    {(col.id === 'in_review' || (t as any).reviewer) && (
                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                        <div className="flex items-center gap-1.5">
                          <div className="w-4 h-4 rounded-full bg-slate-300" />
                          <span className="font-semibold text-slate-700">Ali Hassan</span>
                        </div>
                        <span className="text-slate-400">Reviewer</span>
                      </div>
                    )}

                    {/* Footer Row: Avatars + Comments + Date */}
                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                      <div className="flex items-center -space-x-1">
                        <div className="w-5 h-5 rounded-full bg-slate-300 border border-white" />
                        <div className="w-5 h-5 rounded-full bg-slate-400 border border-white" />
                        <div className="w-5 h-5 rounded-full bg-slate-200 border border-white" />
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <span>{t.comments_count || 8}</span>
                          <MessageSquare size={11} className="text-slate-400" />
                        </div>
                        <div className="flex items-center gap-1">
                          <span>{t.due_date || 'Dec 12'}</span>
                          <Calendar size={11} className="text-slate-400" />
                        </div>
                      </div>
                    </div>

                  </div>
                ))}
              </div>

            </div>
          );
        })}
      </div>

      {/* ─── Create Task Modal ─── */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 animate-in fade-in">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">Add New Task ({createTargetStatus})</h3>
              <button onClick={() => setCreateModalOpen(false)} className="text-slate-400 hover:text-black">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Task Title</label>
                <input
                  type="text"
                  placeholder="e.g. Chat Screen Prototyping"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Details for this task..."
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  className="w-full p-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Priority</label>
                <select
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
                className="w-full h-11 bg-[#0062FF] hover:bg-[#0052D4] text-white font-bold text-xs rounded-xl shadow-md transition-all mt-2"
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
