import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Plus,
  ChevronDown,
  FileText,
  MoreVertical,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import { Project } from '../../types';
import { useToast } from '../../components/ui/Toast';
import { filterAndSortProjects } from './projectListModel';

export const ProjectsListPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');
  const [teamFilter, setTeamFilter] = useState('All');
  const [loadError, setLoadError] = useState<string | null>(null);

  // Create Project Modal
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

  const availableTeams = Array.from(new Set(projects.flatMap(project => {
    if (Array.isArray(project.teams)) return project.teams.map(team => team.name);
    if (typeof project.teams === 'string') return project.teams.split(',');
    return [];
  })))
    .map(team => team.trim())
    .filter(Boolean)
    .sort((left, right) => left.localeCompare(right));

  const filtered = filterAndSortProjects(projects, {
    query: search,
    status: statusFilter,
    sort: sortBy,
    team: teamFilter === 'All' ? '' : teamFilter,
  });

  return (
    <div className="space-y-6 pb-12 font-sans">
      
      {/* ─── Top Header: Title + Add Project Button ─── */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          All Projects
        </h1>
        <button
          onClick={() => setCreateModalOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-900 text-slate-900 font-semibold text-xs hover:bg-slate-900 hover:text-white transition-all shadow-sm"
        >
          <Plus size={14} />
          <span>Add Project</span>
        </button>
      </div>

      {/* ─── Filter Bar Matching Figma ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        
        {/* Search Pill */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#F3F4F6] border-none rounded-full py-2 pl-9 pr-4 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-300"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto">
          <label className="relative">
            <span className="sr-only">Filter projects by status</span>
            <select
              value={statusFilter}
              onChange={event => setStatusFilter(event.target.value)}
              className="appearance-none px-3 py-1.5 pr-8 rounded-full border border-slate-300 bg-white text-xs font-semibold text-slate-700 whitespace-nowrap hover:bg-slate-50"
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
              className="appearance-none px-3 py-1.5 pr-8 rounded-full border border-slate-300 bg-white text-xs font-semibold text-slate-700 whitespace-nowrap hover:bg-slate-50"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>
            <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </label>

          {availableTeams.length > 0 && (
            <label className="relative">
              <span className="sr-only">Filter projects by team</span>
              <select
                value={teamFilter}
                onChange={event => setTeamFilter(event.target.value)}
                className="appearance-none px-3 py-1.5 pr-8 rounded-full border border-slate-300 bg-white text-xs font-semibold text-slate-700 whitespace-nowrap hover:bg-slate-50"
              >
                <option value="All">All Teams</option>
                {availableTeams.map(team => <option key={team} value={team}>{team}</option>)}
              </select>
              <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            </label>
          )}
        </div>

      </div>

      {/* ─── Projects Table (Matching Figma projects.png Exactly) ─── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            
            {/* Table Header */}
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold text-slate-900">
                <th className="py-3.5 px-5">Project Name</th>
                <th className="py-3.5 px-4">Start Date</th>
                <th className="py-3.5 px-4">Deadline</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Files</th>
                <th className="py-3.5 px-4">Teams</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4 text-right" />
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr><td colSpan={8} className="p-8 text-center text-sm text-slate-500">Loading projects...</td></tr>
              ) : loadError ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-sm text-rose-600" role="alert">
                    {loadError}{' '}
                    <button onClick={() => void fetchProjects()} className="font-semibold underline">Retry</button>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="p-8 text-center text-sm text-slate-500">No projects match these filters.</td></tr>
              ) : filtered.map((p) => {
                return (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/projects/${p.id}`)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-4 px-5 font-bold text-slate-900 truncate max-w-xs">
                      {p.title || p.name}
                    </td>
                    <td className="py-4 px-4 text-slate-600 whitespace-nowrap">
                      {p.start_date || '—'}
                    </td>
                    <td className="py-4 px-4 text-slate-600 whitespace-nowrap">
                      {p.deadline || '—'}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="capitalize font-medium text-slate-800">{p.status || '—'}</span>
                    </td>
                    <td className="py-4 px-4 text-slate-600 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <FileText size={14} className="text-slate-400" />
                        <span>{p.files_count ?? '—'} Files</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      {Array.isArray(p.teams) ? p.teams.map(team => team.name).join(', ') || '—' : p.teams || '—'}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="font-semibold text-slate-800 capitalize">{p.priority || '—'}</span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <button
                        onClick={(e) => { e.stopPropagation(); navigate(`/projects/${p.id}`); }}
                        className="text-slate-400 hover:text-black p-1"
                      >
                        <MoreVertical size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>

          </table>
        </div>
      </div>

      {/* ─── Create Project Modal ─── */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 animate-in fade-in">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">Create New Project</h3>
              <button onClick={() => setCreateModalOpen(false)} className="text-slate-400 hover:text-black">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Project Title</label>
                <input
                  type="text"
                  placeholder="e.g. Website Redesign"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Brief summary..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full h-10 px-3 text-xs border border-slate-300 rounded-xl focus:border-[#0062FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Deadline</label>
                  <input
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
                className="w-full h-11 bg-[#0062FF] hover:bg-[#0052D4] text-white font-bold text-xs rounded-xl shadow-md transition-all mt-2"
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
