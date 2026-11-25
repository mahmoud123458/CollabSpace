import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { FileText, Send } from 'lucide-react';
import { api } from '../../services/api';
import type { DashboardData } from '../../types';
import { useToast } from '../../components/ui/Toast';
import { getDashboardMetrics } from './dashboardModel';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { error } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [askQuery, setAskQuery] = useState('');
  const [askReply, setAskReply] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    let active = true;

    api.getDashboard()
      .then(res => {
        if (!active) return;
        if (res?.data) {
          setData(res.data);
        } else {
          setLoadError('Dashboard data is unavailable.');
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message = err instanceof Error ? err.message : 'Failed to load dashboard data.';
        setLoadError(message);
        error(message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [error]);

  const handleAskAI = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!askQuery.trim() || asking) return;

    setAsking(true);
    setAskReply(null);
    try {
      const res = await api.askAI(askQuery.trim());
      const answer = res?.data?.answer ?? res?.data?.text;
      if (typeof answer !== 'string' || !answer.trim()) {
        error('The AI service did not return an answer.');
        return;
      }

      setAskReply(answer);
      setAskQuery('');
    } catch (err: unknown) {
      error(err instanceof Error ? err.message : 'Failed to get an AI response.');
    } finally {
      setAsking(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading dashboard...</div>;
  }

  if (!data) {
    return (
      <div className="p-8 text-center text-sm text-rose-600" role="alert">
        {loadError || 'Dashboard data is unavailable.'}
      </div>
    );
  }

  const metrics = getDashboardMetrics(data);
  const chartData = data.project_overview?.data ?? [];
  const chartMax = Math.max(
    1,
    ...chartData.flatMap(item => [item.created_tasks, item.completed_tasks]),
  );
  const projects = data.active_projects?.items ?? [];
  const files = data.recent_files?.items ?? [];
  const tasks = data.tasks?.items ?? [];
  const teams = data.teams?.items ?? [];
  const meetings = data.upcoming_meetings?.items ?? [];

  return (
    <div className="space-y-6 pb-12 font-sans">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Total Tasks', value: metrics?.totalTasks },
          { label: 'Active Tasks', value: metrics?.activeTasks },
          { label: 'Completed Tasks', value: metrics?.completedTasks },
          { label: 'Overdue Tasks', value: metrics?.overdueTasks },
        ].map(metric => (
          <div
            key={metric.label}
            className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between h-36"
          >
            <span className="text-sm font-semibold text-slate-800">{metric.label}</span>
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight">
              {metric.value ?? '—'}
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <h2 className="font-bold text-sm text-slate-900 mb-4">Project overview</h2>
          {chartData.length ? (
            <div className="h-56 w-full pt-4 flex items-end justify-between gap-2 px-2">
              {chartData.map(item => (
                <div
                  key={`${item.year}-${item.month_number}`}
                  className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
                >
                  <div className="w-full flex items-end justify-center gap-1 h-40">
                    <div
                      className="w-2.5 sm:w-3 bg-slate-200 rounded-t-sm"
                      style={{ height: `${(item.created_tasks / chartMax) * 100}%` }}
                      title={`Created tasks: ${item.created_tasks}`}
                    />
                    <div
                      className="w-2.5 sm:w-3 bg-slate-700 rounded-t-sm"
                      style={{ height: `${(item.completed_tasks / chartMax) * 100}%` }}
                      title={`Completed tasks: ${item.completed_tasks}`}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap mt-1">
                    {item.label || item.month}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-slate-500">No project overview data.</p>
          )}
        </section>

        <section className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900">Active Projects</h2>
            <NavLink to="/projects" className="text-[11px] font-semibold text-slate-500 hover:text-black">
              View All
            </NavLink>
          </div>
          {projects.length ? (
            <div className="space-y-3">
              {projects.map(project => {
                const progress = Math.min(100, Math.max(0, project.progress ?? 0));
                const taskCount = project.tasks_completed != null && project.tasks_total != null
                  ? `${project.tasks_completed} / ${project.tasks_total}`
                  : '—';
                return (
                  <div key={project.id} className="p-4 rounded-xl border border-slate-200/90 flex flex-col gap-2">
                    <span className="font-bold text-xs text-slate-900">{project.name}</span>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-slate-500 rounded-full" style={{ width: `${progress}%` }} />
                    </div>
                    <span className="text-[10px] text-slate-500 font-medium">
                      {progress}% • Tasks: {taskCount}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">No active projects.</p>
          )}
        </section>

        <section className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900">Recent Files</h2>
            <NavLink to="/files" className="text-[11px] font-semibold text-slate-500 hover:text-black">
              View All
            </NavLink>
          </div>
          {files.length ? (
            <div className="space-y-3">
              {files.map(file => (
                <div key={file.id} className="flex items-start justify-between p-2 rounded-xl">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="font-semibold text-xs text-slate-900 truncate">
                        {file.file_name || file.name}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {file.uploaded_by?.name || '—'} • {file.project?.name || '—'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">No recent files.</p>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900">Deadlines & Tasks</h2>
            <NavLink to="/kanban" className="text-[11px] font-semibold text-slate-500 hover:text-black">
              View All
            </NavLink>
          </div>
          {tasks.length ? (
            <div className="space-y-2.5">
              {tasks.slice(0, 4).map(task => (
                <div key={task.id} className="p-2.5 rounded-xl border border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-slate-900 truncate">{task.title || task.name}</span>
                    <span className="text-[10px] font-semibold text-slate-500">
                      {task.team?.name || task.project?.name || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5">
                    <span>{task.priority} • {task.status_label || task.status.replace('_', ' ')}</span>
                    <span>{task.due_date || '—'}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">No tasks available.</p>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900">Teams</h2>
            <NavLink to="/teams" className="text-[11px] font-semibold text-slate-500 hover:text-black">
              View All
            </NavLink>
          </div>
          {teams.length ? (
            <div className="space-y-3">
              {teams.slice(0, 6).map(team => (
                <div key={team.id} className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-800 truncate">{team.name}</p>
                    <p className="text-[10px] text-slate-400">{team.members_count ?? '—'} members</p>
                  </div>
                  <span className="text-[10px] font-medium text-slate-500 shrink-0">
                    {team.completed_tasks != null && team.total_tasks != null
                      ? `${team.completed_tasks}/${team.total_tasks} tasks`
                      : '—'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">No teams available.</p>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900">Upcoming Meetings</h2>
            <NavLink to="/meetings" className="text-[11px] font-semibold text-slate-500 hover:text-black">
              View All
            </NavLink>
          </div>
          {meetings.length ? (
            <div className="space-y-3">
              {meetings.slice(0, 3).map(meeting => (
                <button
                  key={meeting.id}
                  type="button"
                  onClick={() => navigate('/meetings')}
                  className="w-full text-left p-3 rounded-xl border border-slate-100 hover:border-slate-200"
                >
                  <h3 className="font-bold text-xs text-slate-900">{meeting.title}</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {meeting.meeting_date} • {meeting.start_time}–{meeting.end_time}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-1">{meeting.project?.name || '—'}</p>
                </button>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">No upcoming meetings.</p>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex flex-col">
          <h2 className="font-bold text-sm text-slate-900 mb-2">Ask AI</h2>
          <div className="flex-1 flex flex-col items-center justify-center p-4 text-center">
            {!askReply && <p className="text-xs text-slate-400 font-medium">Ask about your projects and tasks.</p>}
            {askReply && (
              <div aria-live="polite" className="w-full mt-2 p-2 bg-slate-50 rounded-lg text-[11px] text-slate-700 text-left border border-slate-100">
                {askReply}
              </div>
            )}
          </div>
          <form onSubmit={handleAskAI} className="relative mt-2">
            <input
              type="text"
              aria-label="Ask AI about your workspace"
              placeholder="Ask a question..."
              value={askQuery}
              onChange={event => setAskQuery(event.target.value)}
              className="w-full bg-[#F3F4F6] rounded-xl py-2 pl-3 pr-9 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!askQuery.trim() || asking}
              aria-label="Submit question"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0062FF] disabled:opacity-50"
            >
              <Send size={13} />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
