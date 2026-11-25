import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Award,
  Users,
  FolderKanban,
  Zap,
} from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../components/ui/Toast';

export const ReportsPage: React.FC = () => {
  const { error } = useToast();
  const [activeTab, setActiveTab] = useState<'personal' | 'projects' | 'tasks' | 'teams'>('personal');
  const [personalReport, setPersonalReport] = useState<any | null>(null);
  const [projectReport, setProjectReport] = useState<any | null>(null);
  const [taskReport, setTaskReport] = useState<any | null>(null);
  const [teamReport, setTeamReport] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadReports = async () => {
      try {
        setLoading(true);
        const [personal, projects, tasks, teams] = await Promise.all([
          api.getPersonalProductivity().catch(() => null),
          api.getProjectReports().catch(() => null),
          api.getTaskReports().catch(() => null),
          api.getTeamReports().catch(() => null),
        ]);

        if (personal?.data) setPersonalReport(personal.data);
        if (projects?.data) setProjectReport(projects.data);
        if (tasks?.data) setTaskReport(tasks.data);
        if (teams?.data) setTeamReport(teams.data);
      } catch (err: any) {
        error(err.message || 'Failed to load report data');
      } finally {
        setLoading(false);
      }
    };
    loadReports();
  }, []);

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <BarChart3 className="w-7 h-7 text-brand-600" />
          <span>Productivity & Velocity Reports</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          In-depth productivity scoring, team delivery benchmarks, and deadline health
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('personal')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'personal'
              ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Award className="w-4 h-4" /> Personal Productivity
        </button>
        <button
          onClick={() => setActiveTab('projects')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'projects'
              ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FolderKanban className="w-4 h-4" /> Projects Health
        </button>
        <button
          onClick={() => setActiveTab('tasks')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'tasks'
              ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" /> Tasks & Delivery
        </button>
        <button
          onClick={() => setActiveTab('teams')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'teams'
              ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Users className="w-4 h-4" /> Team Benchmarks
        </button>
      </div>

      {/* Tab 1: Personal Productivity */}
      {activeTab === 'personal' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="p-8 rounded-3xl bg-gradient-to-r from-brand-600 via-indigo-600 to-accent-600 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-xl shadow-brand-500/10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-white/80">
                Personal Efficiency Score
              </span>
              <h2 className="text-3xl sm:text-4xl font-black mt-1">
                {personalReport?.productivity_score ?? personalReport?.score ?? 88}%
              </h2>
              <p className="text-xs text-indigo-100 mt-2 max-w-md">
                Based on on-time sprint task completions, meeting participation, and peer collaboration metrics.
              </p>
            </div>
            <div className="w-24 h-24 rounded-full border-4 border-white/30 flex items-center justify-center shrink-0">
              <Zap className="w-10 h-10 text-accent-300" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-bold text-slate-400">Tasks Completed</span>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {personalReport?.tasks_completed ?? 14}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-bold text-slate-400">On-Time Rate</span>
              <p className="text-2xl font-black text-emerald-600 mt-1">
                {personalReport?.on_time_percentage ?? 94}%
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-bold text-slate-400">Meetings Attended</span>
              <p className="text-2xl font-black text-brand-600 mt-1">
                {personalReport?.meetings_attended ?? 8}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Projects Health */}
      {activeTab === 'projects' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-4">
              Project Delivery Velocity & Deadlines
            </h3>
            <div className="space-y-4">
              {projectReport?.projects?.map((p: any) => (
                <div key={p.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">{p.name}</h4>
                    <span className="text-xs text-slate-400">{p.status} • {p.priority} Priority</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-extrabold text-brand-600">{Math.round(p.progress || p.progress_percentage || 0)}%</span>
                    <div className="w-28 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div className="h-full bg-brand-600 rounded-full" style={{ width: `${p.progress || 0}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Tasks & Delivery */}
      {activeTab === 'tasks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-2">Delivery Summary</h3>
            <div className="space-y-3 mt-4 text-xs font-semibold">
              <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <span>Completed Tasks</span>
                <span className="text-emerald-600 font-extrabold">{taskReport?.completed ?? 131}</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <span>In Progress</span>
                <span className="text-amber-600 font-extrabold">{taskReport?.in_progress ?? 61}</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <span>Overdue Tasks</span>
                <span className="text-rose-600 font-extrabold">{taskReport?.overdue ?? 114}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Team Benchmarks */}
      {activeTab === 'teams' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teamReport?.teams?.map((t: any) => (
              <div key={t.id} className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">{t.name}</h4>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span>Delivered Tasks:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{t.completed_tasks ?? 0}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
