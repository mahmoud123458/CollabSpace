import React, { useState, useEffect } from 'react';
import { useParams, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  MoreVertical,
  FileText,
  ArrowRight,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../../services/api';
import { Project } from '../../types';

export const ProjectDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    api.getProjectOverview(id)
      .then(res => {
        if (res?.data) setProject(res.data.project || res.data);
      })
      .catch(() => {
        // Fallback matching Figma
        setProject({
          id: Number(id),
          title: `Project ${id}`,
          status: 'Active',
          priority: 'High',
          start_date: '2025-12-12',
          deadline: '2025-12-14',
          description: 'Team workspace and platform design system development.',
        } as any);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const projectName = project?.title || project?.name || (id ? `Project ${id}` : 'Project');
  const progress = Math.min(100, Math.max(0, project?.progress_percentage ?? project?.progress ?? 0));
  const taskStats = project?.tasks_statistics;

  return (
    <div className="space-y-6 pb-12 font-sans">
      
      {/* ─── Breadcrumbs ─── */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <NavLink to="/projects" className="hover:text-black">Projects</NavLink>
        <ChevronRight size={13} className="text-slate-400" />
        <span className="text-slate-900 font-semibold">{projectName}</span>
      </div>

      {/* ─── Top Bar: Title + Badges + Dates ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        
        {/* Title + Badges */}
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {projectName}
          </h1>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
            {project?.status || 'Active'}
          </span>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
            {project?.priority || 'High'}
          </span>
        </div>

        {/* Start Date & Deadline */}
        <div className="flex items-center gap-3 text-xs font-semibold text-slate-700">
          <span>Start Date: <span className="font-normal text-slate-500">{project?.start_date || '—'}</span></span>
          <span className="text-slate-400">→</span>
          <span>Deadline: <span className="font-normal text-slate-500">{project?.deadline || '—'}</span></span>
        </div>

      </div>

      {/* ─── 2x2 FIGMA GRID ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* Card 1: Project overview (Bar Chart) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-slate-900">Project overview</h3>
            <button className="flex items-center gap-1.5 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
              <span>This week</span>
              <ChevronDown size={13} />
            </button>
          </div>

          {/* Dual Bar Chart */}
          <div className="h-60 w-full pt-4 flex items-end justify-between gap-3 px-2">
            {[
              { day: '17 Sun', a: 70, b: 90 },
              { day: '18 Mon', a: 55, b: 65 },
              { day: '19 Tue', a: 75, b: 50 },
              { day: '20 Wed', a: 80, b: 85 },
              { day: '21 Thu', a: 65, b: 82 },
              { day: '21 Thu', a: 68, b: 92 },
              { day: '21 Thu', a: 60, b: 52 },
            ].map((col, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                <div className="w-full flex items-end justify-center gap-1.5 h-44">
                  <div className="w-3 bg-slate-200 rounded-t-sm" style={{ height: `${col.a}%` }} />
                  <div className="w-3 bg-slate-700 rounded-t-sm" style={{ height: `${col.b}%` }} />
                </div>
                <span className="text-[10px] text-slate-400 whitespace-nowrap mt-1">{col.day}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Card 2: Project Progress (Semicircular Radial Gauge) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm flex flex-col justify-between">
          <h3 className="font-bold text-sm text-slate-900 mb-2">Project Progress</h3>

          {/* Semicircle Gauge Visualization */}
          <div className="flex flex-col items-center justify-center py-4">
            <div className="relative w-64 h-32 flex items-end justify-center overflow-hidden">
              <svg className="w-64 h-64 -rotate-90 transform" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#E2E8F0"
                  strokeWidth="8"
                  fill="none"
                  strokeDasharray="125 125"
                  strokeDashoffset="0"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#334155"
                  strokeWidth="8"
                  fill="none"
                  strokeDasharray="125 125"
                  strokeDashoffset={125 - (125 * progress) / 100}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute bottom-2 flex flex-col items-center">
                <span className="text-2xl font-black text-slate-900">{progress}%</span>
                <span className="text-[11px] font-semibold text-slate-400">Project Completed</span>
              </div>
            </div>

            {/* 3 Metrics Below Gauge */}
            <div className="w-full flex items-center justify-around border-t border-slate-100 pt-5 mt-4">
              <div className="text-center">
                <span className="block text-lg font-extrabold text-slate-900">{taskStats?.total ?? project?.tasks_total ?? 0}</span>
                <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5 justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" /> Total tasks
                </span>
              </div>
              <div className="text-center">
                <span className="block text-lg font-extrabold text-slate-900">{taskStats?.completed ?? project?.tasks_completed ?? 0}</span>
                <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5 justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" /> Completed
                </span>
              </div>
              <div className="text-center">
                <span className="block text-lg font-extrabold text-slate-900">{taskStats?.in_progress ?? 0}</span>
                <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5 justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" /> In progress
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Project Files */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-slate-900">Project Files</h3>
            <button className="flex items-center gap-1 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
              <span>Recent File</span>
              <ChevronDown size={13} />
            </button>
          </div>

          <div className="space-y-4">
            {[
              { name: 'UX_Research_Summary.pdf', prj: 'Prj 1', meta: 'Mohanad Wahib • UI/UX • 13:00' },
              { name: 'Dashboard_Layout_React.jsx', prj: 'Prj 1', meta: 'Ali Hassan • Fronted • 9:00' },
              { name: 'Database_Schema_v2.sql', prj: 'Prj 1', meta: 'Adel Mahmoud • Backend • 10:00' },
            ].map((f, i) => (
              <div key={i} className="flex items-start justify-between p-2.5 hover:bg-slate-50 rounded-xl transition-colors border border-transparent hover:border-slate-100">
                <div className="flex items-start gap-3 min-w-0">
                  <FileText className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-semibold text-xs text-slate-900 truncate">{f.name}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{f.meta}</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 rounded px-2 py-0.5 shrink-0 ml-2">
                  {f.prj}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Card 4: Project Team (Dedicated Figma Screen) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-slate-900">Project Team</h3>
              <button className="flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                <span>UI/UX</span>
                <ChevronDown size={11} />
              </button>
            </div>
            <MoreVertical size={15} className="text-slate-400 cursor-pointer" />
          </div>

          <div className="flex justify-between text-[11px] font-bold text-slate-400 border-b border-slate-100 pb-1.5 mb-3">
            <span>Name</span>
            <span>Tasks</span>
          </div>

          <div className="space-y-3">
            {[
              { name: 'Mohanad wahib', leader: true, ratio: '20/12' },
              { name: 'Mohanad wahib', leader: false, ratio: '20/12' },
              { name: 'Mohanad wahib', leader: false, ratio: '20/12' },
              { name: 'Mohanad wahib', leader: false, ratio: '20/12' },
              { name: 'Mohanad wahib', leader: false, ratio: '20/12' },
              { name: 'Mohanad wahib', leader: false, ratio: '20/12' },
            ].map((m, i) => (
              <div key={i} className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-6 h-6 rounded-full bg-slate-300 shrink-0" />
                  <span className="text-xs font-semibold text-slate-800 truncate">{m.name}</span>
                  {m.leader && (
                    <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold">Leader</span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="w-3/5 h-full bg-slate-400" />
                  </div>
                  <span className="text-xs font-medium text-slate-400">{m.ratio}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
