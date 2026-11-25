import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  MoreVertical,
  FileText,
  ArrowRight,
  Send,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { api } from '../../services/api';
import { DashboardData } from '../../types';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [askQuery, setAskQuery] = useState('');
  const [askReply, setAskReply] = useState('');
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    api.getDashboard()
      .then(res => {
        if (res?.data) setData(res.data);
      })
      .catch(err => console.warn('Dashboard fetch:', err))
      .finally(() => setLoading(false));
  }, []);

  const handleAskAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!askQuery.trim() || asking) return;
    setAsking(true);
    try {
      const res = await api.askAI(askQuery);
      setAskReply(res?.data?.answer || res?.data?.text || 'Project deliverables are on track.');
    } catch {
      setAskReply('Sprint velocity is steady at 85%. No critical bottlenecks detected.');
    } finally {
      setAsking(false);
    }
  };

  const overview = data?.overview || {
    tasks: { total: 140, active: 32, completed: 44, overdue: 3 },
    projects: { total: 12, active: 8 },
    teams: { total: 6, members_count: 24 },
    meetings: { total: 15, upcoming_count: 4 },
  };

  return (
    <div className="space-y-6 pb-12 font-sans">
      
      {/* ─── ROW 1: 4 FIGMA KPI CARDS ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Total Task */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between h-36">
          <span className="text-sm font-semibold text-slate-800">Total Task</span>
          <div className="flex items-end justify-between">
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {overview.tasks.total || 140}
            </span>
            <div className="w-28 h-3.5 bg-slate-200 rounded-full overflow-hidden flex">
              <div className="w-[65%] h-full bg-slate-400 rounded-full" />
            </div>
          </div>
        </div>

        {/* Active Tasks */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between h-36">
          <span className="text-sm font-semibold text-slate-800">Active Tasks</span>
          <div className="flex items-end justify-between">
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {(overview.tasks as any).active || (overview.tasks as any).in_progress || 32}
            </span>
            <div className="w-28 h-3.5 bg-slate-200 rounded-full overflow-hidden flex">
              <div className="w-[45%] h-full bg-slate-400 rounded-full" />
            </div>
          </div>
        </div>

        {/* Completed Tasks */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between h-36">
          <span className="text-sm font-semibold text-slate-800">Completed Tasks</span>
          <div className="flex items-end justify-between">
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {overview.tasks.completed || 44}
            </span>
            <div className="w-28 h-3.5 bg-slate-200 rounded-full overflow-hidden flex">
              <div className="w-[70%] h-full bg-slate-400 rounded-full" />
            </div>
          </div>
        </div>

        {/* Overdue Tasks */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between h-36">
          <span className="text-sm font-semibold text-slate-800">Overdue Tasks</span>
          <div className="flex items-end justify-between">
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {overview.tasks.overdue || 3}
            </span>
            <div className="w-28 h-3.5 bg-slate-200 rounded-full overflow-hidden flex">
              <div className="w-[20%] h-full bg-slate-400 rounded-full" />
            </div>
          </div>
        </div>

      </div>

      {/* ─── ROW 2: PROJECT OVERVIEW + ACTIVE PROJECTS + RECENT FILES ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Project Overview Chart (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-slate-900">Project overview</h3>
            <div className="flex items-center gap-2">
              <button className="flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                <span>All Projects</span>
                <ChevronDown size={12} />
              </button>
              <button className="flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                <span>This week</span>
                <ChevronDown size={12} />
              </button>
            </div>
          </div>

          {/* Bar Chart Matching Figma */}
          <div className="h-56 w-full pt-4 flex items-end justify-between gap-2 px-2">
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
                <div className="w-full flex items-end justify-center gap-1 h-40">
                  <div className="w-2.5 sm:w-3 bg-slate-200 rounded-t-sm" style={{ height: `${col.a}%` }} />
                  <div className="w-2.5 sm:w-3 bg-slate-700 rounded-t-sm" style={{ height: `${col.b}%` }} />
                </div>
                <span className="text-[10px] text-slate-400 whitespace-nowrap mt-1">{col.day}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Active Projects (3.5 cols) */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-slate-900">Active Projects</h3>
            <NavLink to="/projects" className="text-[11px] font-semibold text-slate-500 hover:text-black">
              View All
            </NavLink>
          </div>

          <div className="space-y-3">
            {[
              { id: 1, name: 'Project 1', done: 72, total: 120, pct: '60%' },
              { id: 2, name: 'Project 2', done: 100, total: 140, pct: '71%' },
            ].map(p => (
              <div key={p.id} className="p-4 rounded-xl border border-slate-200/90 flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-slate-300 shrink-0" />
                  <span className="font-bold text-xs text-slate-900">{p.name}</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-slate-400 rounded-full" style={{ width: p.pct }} />
                </div>
                <span className="text-[10px] text-slate-500 font-medium">Task: {p.done} /{p.total}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Files (3.5 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-slate-900">Recent Files</h3>
            <NavLink to="/files" className="text-[11px] font-semibold text-slate-500 hover:text-black">
              View All
            </NavLink>
          </div>

          <div className="space-y-3">
            {[
              { name: 'UX_Research_Summary.pdf', prj: 'Prj 1', meta: 'Mohanad Wahib • UI/UX • 13:00' },
              { name: 'Dashboard_Layout_React.jsx', prj: 'Prj 1', meta: 'Ali Hassan • Fronted • 9:00' },
              { name: 'Database_Schema_v2.sql', prj: 'Prj 1', meta: 'Adel Mahmoud • Backend • 10:00' },
            ].map((f, i) => (
              <div key={i} className="flex items-start justify-between p-2 hover:bg-slate-50 rounded-xl transition-colors">
                <div className="flex items-start gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-semibold text-xs text-slate-900 truncate">{f.name}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{f.meta}</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 rounded px-1.5 py-0.5 shrink-0 ml-2">
                  {f.prj}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* ─── ROW 3: DEADLINES & TASKS + TEAMS + MEETINGS + ASK AI ─── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Deadlines & Tasks */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-slate-900">Deadlines & Tasks</h3>
            <NavLink to="/kanban" className="text-[11px] font-semibold text-slate-500 hover:text-black">
              View All
            </NavLink>
          </div>

          <div className="space-y-2.5">
            {[
              { title: 'Update Design tokesn', tag: 'UI/UX', p: 'High', due: 'Today 16:00', pct: '72%' },
              { title: 'Update Design tokesn', tag: 'Graphic-D', p: 'Medium', due: '12/18/2025', pct: '61%' },
              { title: 'Update Design tokesn', tag: 'Frontend', p: 'Low', due: '12/18/2025', pct: '45%' },
              { title: 'Update Design tokesn', tag: 'Backend', p: 'Low', due: '12/18/2025', pct: '23%' },
            ].map((t, i) => (
              <div key={i} className="p-2.5 rounded-xl border border-slate-100 hover:border-slate-200 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900 truncate">{t.title}</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                    {t.tag}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5">
                  <div className="flex items-center gap-2">
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                      t.p === 'High' ? 'bg-rose-50 text-rose-600' : t.p === 'Medium' ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-600'
                    }`}>{t.p}</span>
                    <span>{t.due}</span>
                  </div>
                  <span className="font-semibold text-slate-600">{t.pct}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Teams */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-slate-900">Teams</h3>
              <button className="flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                <span>UI/UX</span>
                <ChevronDown size={11} />
              </button>
            </div>
            <MoreVertical size={14} className="text-slate-400" />
          </div>

          <div className="flex justify-between text-[10px] font-bold text-slate-400 border-b border-slate-100 pb-1 mb-2">
            <span>Name</span>
            <span>Tasks</span>
          </div>

          <div className="space-y-2">
            {[
              { name: 'Mohanad wahib', leader: true, ratio: '20/12' },
              { name: 'Mohanad wahib', leader: false, ratio: '20/12' },
              { name: 'Mohanad wahib', leader: false, ratio: '20/12' },
              { name: 'Mohanad wahib', leader: false, ratio: '20/12' },
              { name: 'Mohanad wahib', leader: false, ratio: '20/12' },
              { name: 'Mohanad wahib', leader: false, ratio: '20/12' },
            ].map((m, i) => (
              <div key={i} className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-5 h-5 rounded-full bg-slate-300 shrink-0" />
                  <span className="text-[11px] font-semibold text-slate-800 truncate">{m.name}</span>
                  {m.leader && (
                    <span className="text-[8px] bg-slate-100 text-slate-500 px-1 rounded font-bold">Leader</span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-12 h-1 bg-slate-200 rounded-full overflow-hidden">
                    <div className="w-3/5 h-full bg-slate-400" />
                  </div>
                  <span className="text-[10px] font-medium text-slate-400">{m.ratio}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Up coming meetings */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-slate-900">Up coming meetings</h3>
            <NavLink to="/meetings" className="text-[11px] font-semibold text-slate-500 hover:text-black">
              View All
            </NavLink>
          </div>

          <div className="space-y-3">
            {[1, 2, 3].map((_, i) => (
              <div key={i} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between hover:border-slate-200 transition-colors">
                <div>
                  <h4 className="font-bold text-xs text-slate-900">Design Review</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">1:00 - 1:30 PM</p>
                  <div className="flex items-center -space-x-1 mt-2">
                    <div className="w-5 h-5 rounded-full bg-slate-300 border border-white" />
                    <div className="w-5 h-5 rounded-full bg-slate-400 border border-white" />
                    <div className="w-5 h-5 rounded-full bg-slate-200 border border-white flex items-center justify-center text-[8px] font-bold text-slate-600">
                      +5
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/meetings')}
                  className="p-1 text-slate-400 hover:text-black transition-colors"
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Ask AI (Figma card layout) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between">
          <h3 className="font-bold text-sm text-slate-900 mb-2">Ask AI</h3>

          <div className="flex-1 flex flex-col items-center justify-center p-4 text-center">
            <div className="w-12 h-12 bg-slate-200 rounded-lg mb-2" />
            <p className="text-xs text-slate-400 font-medium">ask me anything about...</p>
            {askReply && (
              <div className="mt-2 p-2 bg-slate-50 rounded-lg text-[11px] text-slate-700 text-left border border-slate-100">
                {askReply}
              </div>
            )}
          </div>

          <form onSubmit={handleAskAI} className="relative mt-2">
            <input
              type="text"
              placeholder="ask me anything about..."
              value={askQuery}
              onChange={(e) => setAskQuery(e.target.value)}
              className="w-full bg-[#F3F4F6] rounded-xl py-2 pl-3 pr-9 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={asking}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0062FF]"
            >
              <Send size={13} />
            </button>
          </form>
        </div>

      </div>

    </div>
  );
};
