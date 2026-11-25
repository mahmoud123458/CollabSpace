import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Award,
  Users,
  FolderKanban,
  Zap,
} from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../components/ui/Toast';
import { getReportScore } from './reportModel';

type PersonalReport = {
  productivity_score?: number | null;
  score?: number | null;
  tasks_completed?: number | null;
  on_time_percentage?: number | null;
  meetings_attended?: number | null;
};

type ProjectReport = {
  projects?: Array<{
    id: number | string;
    name?: string;
    status?: string;
    priority?: string;
    progress?: number | null;
    progress_percentage?: number | null;
  }>;
};

type TaskReport = {
  completed?: number | null;
  in_progress?: number | null;
  overdue?: number | null;
};

type TeamReport = {
  teams?: Array<{
    id: number | string;
    name: string;
    completed_tasks?: number | null;
  }>;
};

function requestError(reason: unknown, fallback: string): string {
  return reason instanceof Error ? reason.message : fallback;
}

export const ReportsPage: React.FC = () => {
  const { error } = useToast();
  const [activeTab, setActiveTab] = useState<'personal' | 'projects' | 'tasks' | 'teams'>('personal');
  const [personalReport, setPersonalReport] = useState<PersonalReport | null>(null);
  const [projectReport, setProjectReport] = useState<ProjectReport | null>(null);
  const [taskReport, setTaskReport] = useState<TaskReport | null>(null);
  const [teamReport, setTeamReport] = useState<TeamReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);

  useEffect(() => {
    let active = true;

    const loadReports = async () => {
      const results = await Promise.allSettled([
        api.getPersonalProductivity(),
        api.getProjectReports(),
        api.getTaskReports(),
        api.getTeamReports(),
      ]);
      if (!active) return;

      const errors: string[] = [];
      const [personal, projects, tasks, teams] = results;

      if (personal.status === 'fulfilled' && personal.value?.data) {
        setPersonalReport(personal.value.data);
      } else {
        setPersonalReport(null);
        errors.push(personal.status === 'rejected'
          ? requestError(personal.reason, 'Failed to load personal report.')
          : 'Personal report data is unavailable.');
      }

      if (projects.status === 'fulfilled' && projects.value?.data) {
        setProjectReport(projects.value.data);
      } else {
        setProjectReport(null);
        errors.push(projects.status === 'rejected'
          ? requestError(projects.reason, 'Failed to load project reports.')
          : 'Project report data is unavailable.');
      }

      if (tasks.status === 'fulfilled' && tasks.value?.data) {
        setTaskReport(tasks.value.data);
      } else {
        setTaskReport(null);
        errors.push(tasks.status === 'rejected'
          ? requestError(tasks.reason, 'Failed to load task reports.')
          : 'Task report data is unavailable.');
      }

      if (teams.status === 'fulfilled' && teams.value?.data) {
        setTeamReport(teams.value.data);
      } else {
        setTeamReport(null);
        errors.push(teams.status === 'rejected'
          ? requestError(teams.reason, 'Failed to load team reports.')
          : 'Team report data is unavailable.');
      }

      setLoadErrors(errors);
      if (errors.length) error(errors.join(' '));
      setLoading(false);
    };

    void loadReports();
    return () => {
      active = false;
    };
  }, [error]);

  const score = getReportScore(personalReport);

  return (
    <div className="space-y-6 pb-16">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <BarChart3 className="w-7 h-7 text-brand-600" />
          <span>Productivity & Velocity Reports</span>
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Report data provided by your workspace
        </p>
      </div>

      {loading && <p className="text-sm text-slate-500">Loading reports...</p>}
      {loadErrors.length > 0 && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          Some reports could not be loaded: {loadErrors.join(' ')}
        </div>
      )}

      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('personal')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'personal' ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Award className="w-4 h-4" /> Personal Productivity
        </button>
        <button
          onClick={() => setActiveTab('projects')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'projects' ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FolderKanban className="w-4 h-4" /> Projects Health
        </button>
        <button
          onClick={() => setActiveTab('tasks')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'tasks' ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" /> Tasks & Delivery
        </button>
        <button
          onClick={() => setActiveTab('teams')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'teams' ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Users className="w-4 h-4" /> Team Benchmarks
        </button>
      </div>

      {activeTab === 'personal' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="p-8 rounded-3xl bg-gradient-to-r from-brand-600 via-indigo-600 to-accent-600 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-xl shadow-brand-500/10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-white/80">
                Personal Efficiency Score
              </span>
              <h2 className="text-3xl sm:text-4xl font-black mt-1">
                {score === null ? '—' : `${score}%`}
              </h2>
              <p className="text-xs text-indigo-100 mt-2 max-w-md">
                Score reported by the personal productivity endpoint.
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
                {personalReport?.tasks_completed ?? '—'}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-bold text-slate-400">On-Time Rate</span>
              <p className="text-2xl font-black text-emerald-600 mt-1">
                {personalReport?.on_time_percentage == null ? '—' : `${personalReport.on_time_percentage}%`}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-bold text-slate-400">Meetings Attended</span>
              <p className="text-2xl font-black text-brand-600 mt-1">
                {personalReport?.meetings_attended ?? '—'}
              </p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'projects' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-4">
              Project Delivery Velocity & Deadlines
            </h3>
            {projectReport?.projects?.length ? (
              <div className="space-y-4">
                {projectReport.projects.map(project => {
                  const rawProgress = project.progress ?? project.progress_percentage ?? null;
                  const progress = rawProgress == null ? null : Math.max(0, Math.min(100, rawProgress));
                  return (
                    <div key={project.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">{project.name || '—'}</h4>
                        <span className="text-xs text-slate-400">
                          {[project.status, project.priority ? `${project.priority} Priority` : null].filter(Boolean).join(' • ') || '—'}
                        </span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-extrabold text-brand-600">
                          {rawProgress == null ? '—' : `${Math.round(rawProgress)}%`}
                        </span>
                        {progress !== null && (
                          <div className="w-28 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div className="h-full bg-brand-600 rounded-full" style={{ width: `${progress}%` }} />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-slate-500">
                {projectReport ? 'No project report data.' : 'Project report data is unavailable.'}
              </p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'tasks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-2">Delivery Summary</h3>
            <div className="space-y-3 mt-4 text-xs font-semibold">
              <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <span>Completed Tasks</span>
                <span className="text-emerald-600 font-extrabold">{taskReport?.completed ?? '—'}</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <span>In Progress</span>
                <span className="text-amber-600 font-extrabold">{taskReport?.in_progress ?? '—'}</span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800">
                <span>Overdue Tasks</span>
                <span className="text-rose-600 font-extrabold">{taskReport?.overdue ?? '—'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'teams' && (
        <div className="space-y-4 animate-in fade-in">
          {teamReport?.teams?.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {teamReport.teams.map(team => (
                <div key={team.id} className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">{team.name}</h4>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                    <span>Delivered Tasks:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{team.completed_tasks ?? '—'}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">
              {teamReport ? 'No team report data.' : 'Team report data is unavailable.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
