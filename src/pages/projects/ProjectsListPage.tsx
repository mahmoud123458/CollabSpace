import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { buildProjectDetailsPath } from '../../appRouteModel';
import {
  Search,
  Plus,
  ChevronDown,
  FileText,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import { Project } from '../../types';
import { useToast } from '../../components/ui/Toast';
import { filterAndSortProjects } from './projectListModel';

export const ProjectsListPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');
  const [loadError, setLoadError] = useState<string | null>(null);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [deadline, setDeadline] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [creating, setCreating] = useState(false);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await api.getProjects({ per_page: 50 });
      const data = res?.data;
      setProjects(Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : []);
    } catch (err: any) {
      setProjects([]);
      setLoadError(err?.message || 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchProjects();
  }, []);

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
  }, [searchParams]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;
    setCreating(true);
    try {
      await api.createProject({
        name: title,
        description,
        start_date: startDate || undefined,
        deadline: deadline || undefined,
        priority,
      });
      toast('Project created successfully! 🎉', 'success');
      setCreateModalOpen(false);
      fetchProjects();
    } catch (err: any) {
      toast(err.message || 'Failed to create project', 'error');
    } finally {
      setCreating(false);
    }
  };

  const filtered = filterAndSortProjects(projects, {
    query: search,
    status: statusFilter,
    sort: sortBy,
  });

  return (
    <div className="space-y-5 pb-12 font-sans">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Projects</h1>
          <p className="mt-1 text-sm text-slate-500">Browse and manage your workspace projects.</p>
        </div>
        <button
          type="button"
          onClick={() => setCreateModalOpen(true)}
          className="flex items-center justify-center gap-2 self-start rounded-xl bg-[#0062FF] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0052D4] sm:self-auto"
        >
          <Plus size={16} aria-hidden="true" />
          <span>New Project</span>
        </button>
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search projects"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="relative">
            <span className="sr-only">Filter projects by status</span>
            <select
              value={statusFilter}
              onChange={event => setStatusFilter(event.target.value)}
              className="appearance-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 pr-8 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <option value="All">All Projects</option>
              <option value="Planning">Planning</option>
              <option value="In Progress">In Progress</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
            </select>
            <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </label>

          <label className="relative">
            <span className="sr-only">Sort projects</span>
            <select
              value={sortBy}
              onChange={event => setSortBy(event.target.value as 'newest' | 'oldest')}
              className="appearance-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 pr-8 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>
            <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </label>

        </div>

      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            
            <thead className="bg-slate-50/80">
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th scope="col" className="whitespace-nowrap px-5 py-3.5">Project Name</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3.5">Start Date</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3.5">Deadline</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3.5">Status</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3.5">Files</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3.5">Teams</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3.5">Priority</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr><td colSpan={7} className="p-8 text-center text-sm text-slate-500">Loading projects...</td></tr>
              ) : loadError ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-sm text-rose-600" role="alert">
                    {loadError}{' '}
                    <button onClick={() => void fetchProjects()} className="font-semibold underline">Retry</button>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-sm text-slate-500">No projects match these filters.</td></tr>
              ) : filtered.map((p) => {
                return (
                  <tr
                    key={p.id}
                    onClick={event => {
                      if (event.target instanceof Element && event.target.closest('a')) return;
                      navigate(buildProjectDetailsPath(p.id));
                    }}
                    className="cursor-pointer transition-colors hover:bg-blue-50/40"
                  >
                    <td className="max-w-xs truncate px-5 py-4 font-semibold text-slate-900">
                      <Link
                        to={buildProjectDetailsPath(p.id)}
                        className="rounded-sm hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      >
                        {p.title || p.name}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {p.start_date || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {p.deadline || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium capitalize text-blue-700">
                        {p.status || '—'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <FileText size={14} className="text-slate-400" />
                        <span>{p.files_count ?? '—'} Files</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                      {Array.isArray(p.teams) ? p.teams.map(team => team.name).join(', ') || '—' : p.teams || '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-700">
                        {p.priority || '—'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>

          </table>
        </div>
      </div>

      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-project-title"
            className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-in fade-in"
          >
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <h3 id="create-project-title" className="text-base font-semibold text-slate-900">Create New Project</h3>
              <button
                type="button"
                aria-label="Close create project dialog"
                onClick={() => setCreateModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label htmlFor="create-project-name" className="mb-1 block text-xs font-semibold text-slate-700">Project Title</label>
                <input
                  id="create-project-name"
                  type="text"
                  placeholder="e.g. Website Redesign"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="create-project-description" className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
                <textarea
                  id="create-project-description"
                  rows={3}
                  placeholder="Brief summary..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="create-project-start-date" className="mb-1 block text-xs font-semibold text-slate-700">Start Date</label>
                  <input
                    id="create-project-start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="create-project-deadline" className="mb-1 block text-xs font-semibold text-slate-700">Deadline</label>
                  <input
                    id="create-project-deadline"
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="mt-2 h-11 w-full rounded-xl bg-[#0062FF] text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0052D4] disabled:opacity-50"
              >
                {creating ? 'Creating...' : 'Create Project'}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
