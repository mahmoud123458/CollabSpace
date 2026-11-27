import React, { useEffect, useState } from 'react';
import {
  Download,
  Sparkles,
} from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../components/ui/Toast';
import {
  averageReportedPercentage,
  buildDetailedReportCsv,
  normalizeProjectReports,
  normalizePersonalReport,
  normalizeTaskReport,
  normalizeTeamReport,
  type DetailedReportType,
} from './reportModel';
import type { PersonalReport, ProjectReports, TaskReport, TeamReport } from './reportModel';
import type { DashboardData } from '../../types';

function requestError(reason: unknown, fallback: string): string {
  return reason instanceof Error ? reason.message : fallback;
}

export const ReportsPage: React.FC = () => {
  const { error } = useToast();
  const [personalReport, setPersonalReport] = useState<PersonalReport | null>(null);
  const [projectReport, setProjectReport] = useState<ProjectReports | null>(null);
  const [taskReport, setTaskReport] = useState<TaskReport | null>(null);
  const [teamReport, setTeamReport] = useState<TeamReport | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [reportType, setReportType] = useState<DetailedReportType | ''>('');
  const [reportNote, setReportNote] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedProjectChartId, setSelectedProjectChartId] = useState('all');

  useEffect(() => {
    let active = true;

    const loadReports = async () => {
      const results = await Promise.allSettled([
        api.getPersonalProductivity(),
        api.getProjectReports(),
        api.getTaskReports(),
        api.getTeamReports(),
        api.getDashboard(),
      ]);
      if (!active) return;

      const errors: string[] = [];
      const [personal, projects, tasks, teams, dashboard] = results;

      if (personal.status === 'fulfilled' && personal.value?.data) {
        setPersonalReport(normalizePersonalReport(personal.value.data));
      } else {
        setPersonalReport(null);
        errors.push(personal.status === 'rejected'
          ? requestError(personal.reason, 'Failed to load personal report.')
          : 'Personal report data is unavailable.');
      }

      if (projects.status === 'fulfilled' && projects.value?.data) {
        const normalized = normalizeProjectReports(projects.value.data);
        setProjectReport(normalized);
        if (!normalized) errors.push('Project report data is unavailable.');
      } else {
        setProjectReport(null);
        errors.push(projects.status === 'rejected'
          ? requestError(projects.reason, 'Failed to load project reports.')
          : 'Project report data is unavailable.');
      }

      if (tasks.status === 'fulfilled' && tasks.value?.data) {
        setTaskReport(normalizeTaskReport(tasks.value.data));
      } else {
        setTaskReport(null);
        errors.push(tasks.status === 'rejected'
          ? requestError(tasks.reason, 'Failed to load task reports.')
          : 'Task report data is unavailable.');
      }

      if (teams.status === 'fulfilled' && teams.value?.data) {
        setTeamReport(normalizeTeamReport(teams.value.data));
      } else {
        setTeamReport(null);
        errors.push(teams.status === 'rejected'
          ? requestError(teams.reason, 'Failed to load team reports.')
          : 'Team report data is unavailable.');
      }

      if (dashboard.status === 'fulfilled' && dashboard.value?.data) {
        setDashboardData(dashboard.value.data);
      } else {
        setDashboardData(null);
        errors.push(dashboard.status === 'rejected'
          ? requestError(dashboard.reason, 'Failed to load dashboard metrics.')
          : 'Dashboard metrics are unavailable.');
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

  const projectProgress = projectReport?.projects ?? [];
  const chartProjects = selectedProjectChartId === 'all'
    ? projectProgress
    : projectProgress.filter(project => String(project.id) === selectedProjectChartId);
  const teamDetails = dashboardData?.teams?.items ?? [];
  const taskCompletionRate = dashboardData?.overview?.tasks?.completion_rate ?? null;
  const projectCompletionRate = averageReportedPercentage(projectProgress.map(project => project.progress));
  const teamCompletionRate = averageReportedPercentage(teamDetails.map(team => team.completion_percentage));
  const taskBreakdown = [
    { label: 'Completed', value: taskReport?.completed ?? null, tone: 'bg-blue-600' },
    { label: 'In progress', value: taskReport?.in_progress ?? null, tone: 'bg-sky-400' },
    { label: 'Overdue', value: taskReport?.overdue ?? null, tone: 'bg-rose-400' },
  ];
  const taskMax = Math.max(1, ...taskBreakdown.map(item => item.value ?? 0));
  const teamBreakdown = teamReport?.teams ?? [];
  const teamMax = Math.max(1, ...teamBreakdown.map(team => team.completed_tasks ?? 0));
  const progressPoints = chartProjects.flatMap((project, index) => {
    if (project.progress === null) return [];
    const count = chartProjects.filter(item => item.progress !== null).length;
    const plottedIndex = chartProjects.slice(0, index).filter(item => item.progress !== null).length;
    return [{
      label: project.name || `Project ${project.id}`,
      value: Math.max(0, Math.min(100, project.progress)),
      x: count < 2 ? 260 : 18 + plottedIndex * (484 / (count - 1)),
      y: 145 - Math.max(0, Math.min(100, project.progress)) * 1.25,
    }];
  });
  const progressLine = progressPoints.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ');
  const progressArea = progressPoints.length
    ? `${progressLine} L ${progressPoints[progressPoints.length - 1].x} 150 L ${progressPoints[0].x} 150 Z`
    : '';

  const handleGenerateReport = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reportType) {
      error('Select a report type.');
      return;
    }
    if (startDate && endDate && startDate > endDate) {
      error('End date must be on or after the start date.');
      return;
    }

    const csv = buildDetailedReportCsv(reportType, {
      personalReport,
      projectReport,
      taskReport,
      teamReport,
    }, {
      note: reportNote,
      startDate,
      endDate,
    });
    const fileUrl = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const downloadLink = document.createElement('a');
    downloadLink.href = fileUrl;
    downloadLink.download = `collabspace-${reportType}-report.csv`;
    downloadLink.click();
    URL.revokeObjectURL(fileUrl);
  };

  return (
    <main className="mx-auto min-w-0 w-full max-w-[1320px] space-y-4 pb-10 font-sans sm:space-y-5 sm:pb-12">
      {loading && <p role="status" className="text-sm text-slate-500">Loading reports...</p>}
      {loadErrors.length > 0 && (
        <div role="alert" className="break-words rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          Some reports could not be loaded: {loadErrors.join(' ')}
        </div>
      )}

      <section aria-label="Report summary" className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
        {[
          {
            label: 'Task Completion Rate',
            value: taskCompletionRate,
            detail: taskReport?.completed == null ? 'Latest task report' : `${taskReport.completed} tasks completed`,
          },
          {
            label: 'Projects Completion Rate',
            value: projectCompletionRate,
            detail: `${projectProgress.length} projects reported`,
          },
          {
            label: 'Team Completion Rate',
            value: teamCompletionRate,
            detail: `${teamDetails.length} teams reported`,
          },
        ].map(metric => (
          <article key={metric.label} className="min-w-0 min-h-32 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
            <h2 className="text-base font-medium text-slate-700 sm:text-lg">{metric.label}</h2>
            <p className="mt-2 text-4xl font-semibold tracking-tight text-slate-900">
              {metric.value === null ? '—' : `${Math.round(metric.value)}%`}
            </p>
            <p className="mt-2 text-xs text-slate-500">{metric.detail}</p>
          </article>
        ))}
      </section>

      <section className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-2">
        <article className="min-w-0 overflow-hidden rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
          <h2 className="text-lg font-medium text-slate-800">Task Delivery Overview</h2>
          {taskReport ? (
            <div
              role="img"
              aria-label="Task status counts for completed, in progress, and overdue tasks"
              className="mt-5 flex h-48 min-w-0 items-end justify-around border-b border-l border-slate-100 px-2 pb-0 pt-3 sm:px-4"
            >
              {taskBreakdown.map(item => (
                <div key={item.label} className="flex h-full w-16 flex-col items-center justify-end gap-2">
                  <span className="text-xs text-slate-500">{item.value ?? '—'}</span>
                  <div
                    className={`w-8 rounded-t-md ${item.tone}`}
                    style={{ height: item.value === null ? '0%' : `${(item.value / taskMax) * 78}%` }}
                  />
                  <span className="mb-2 text-center text-[11px] text-slate-500">{item.label}</span>
                </div>
              ))}
            </div>
          ) : (
            <p role="status" className="py-16 text-center text-sm text-slate-500">Task report data is unavailable.</p>
          )}
        </article>

        <article className="min-w-0 overflow-hidden rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-medium text-slate-800">Projects Progress</h2>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <span className="sr-only">Filter project chart</span>
              <select
                aria-label="Filter project chart"
                value={selectedProjectChartId}
                onChange={event => setSelectedProjectChartId(event.target.value)}
                className="max-w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 sm:max-w-40"
              >
                <option value="all">All Projects</option>
                {projectProgress.map(project => (
                  <option key={project.id} value={String(project.id)}>{project.name || `Project ${project.id}`}</option>
                ))}
              </select>
            </label>
          </div>
          {progressPoints.length ? (
            <>
              <svg
                role="img"
                aria-label="Project progress chart"
                viewBox="0 0 520 170"
                className="mt-4 h-44 w-full min-w-0"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="project-progress-fill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#86efac" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="#dcfce7" stopOpacity="0.2" />
                  </linearGradient>
                </defs>
                {[20, 52, 83, 114, 145].map(y => (
                  <line key={y} x1="0" x2="520" y1={y} y2={y} stroke="#e2e8f0" strokeWidth="1" />
                ))}
                <path d={progressArea} fill="url(#project-progress-fill)" />
                <path d={progressLine} fill="none" stroke="#22c55e" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                {progressPoints.map(point => (
                  <circle key={point.label} cx={point.x} cy={point.y} r="3" fill="#16a34a" />
                ))}
              </svg>
              <div className="mt-2 flex min-w-0 gap-3 overflow-x-auto">
                {progressPoints.map(point => (
                  <span key={point.label} title={point.label} className="min-w-0 flex-1 truncate text-center text-[10px] text-slate-500">
                    {point.label}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <p role="status" className="py-16 text-center text-sm text-slate-500">No project progress data available.</p>
          )}
        </article>
      </section>

      <section className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-2">
        <article className="min-w-0 overflow-hidden rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
          <h2 className="text-lg font-medium text-slate-800">Team Task Delivery</h2>
          <div
            role="region"
            aria-label="Team chart scroll area"
            className="min-w-0 max-w-full overflow-x-auto"
          >
            {teamBreakdown.length ? (
              <div
                role="img"
                aria-label="Completed tasks by team"
                className="mt-5 flex h-48 w-max min-w-full flex-nowrap items-end justify-start gap-3 border-b border-l border-slate-100 px-3 sm:justify-around sm:gap-0 sm:px-4"
              >
                {teamBreakdown.map((team, index) => (
                  <div key={team.id ?? `${team.name ?? 'team'}-${index}`} className="flex h-full min-w-16 shrink-0 flex-col items-center justify-end gap-2">
                    <span className="text-xs text-slate-500">{team.completed_tasks ?? '—'}</span>
                    <div
                      className="w-8 rounded-t-md bg-blue-600"
                      style={{ height: team.completed_tasks == null ? '0%' : `${(team.completed_tasks / teamMax) * 78}%` }}
                    />
                    <span className="mb-2 max-w-20 truncate text-center text-[10px] text-slate-500" title={team.name}>
                      {team.name || 'Team'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p role="status" className="py-16 text-center text-sm text-slate-500">No team delivery data available.</p>
            )}
          </div>
        </article>

        <article className="min-w-0 overflow-hidden rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-lg font-medium text-slate-800">Generate a detailed report</h2>
            <Sparkles size={20} className="text-blue-600" aria-hidden="true" />
          </div>
          <form onSubmit={handleGenerateReport} className="space-y-3">
            <label className="sr-only" htmlFor="detailed-report-type">Report type</label>
            <select
              id="detailed-report-type"
              aria-label="Report type"
              value={reportType}
              onChange={event => setReportType(event.target.value as DetailedReportType | '')}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Select Report Type</option>
              <option value="personal">Personal Productivity</option>
              <option value="projects">Projects Progress</option>
              <option value="tasks">Task Delivery</option>
              <option value="teams">Team Activity</option>
            </select>
            <label className="sr-only" htmlFor="detailed-report-note">Report note</label>
            <input
              id="detailed-report-note"
              type="text"
              aria-label="Report note"
              placeholder="Add Note"
              value={reportNote}
              onChange={event => setReportNote(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-300 px-3 py-2.5">
                <input
                  type="date"
                  aria-label="Report start date"
                  value={startDate}
                  onChange={event => setStartDate(event.target.value)}
                  className="min-w-0 w-full bg-transparent text-sm text-slate-600 outline-none"
                />
              </label>
              <label className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-300 px-3 py-2.5">
                <input
                  type="date"
                  aria-label="Report end date"
                  value={endDate}
                  onChange={event => setEndDate(event.target.value)}
                  className="min-w-0 w-full bg-transparent text-sm text-slate-600 outline-none"
                />
              </label>
            </div>
            <p className="text-[11px] leading-4 text-slate-500">
              Downloads the current report data as CSV. Dates are included as metadata; the available API returns aggregate data only.
            </p>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading || !reportType}
                className="flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={15} aria-hidden="true" />
                Generate report
              </button>
            </div>
          </form>
        </article>
      </section>
    </main>
  );
};
