import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Bot, CalendarDays, CheckCircle2, ClipboardList, Clock3, Download, FileText, Gauge } from 'lucide-react';
import { api } from '../../services/api';
import type { DashboardData, ProjectFile, Team } from '../../types';
import { useToast } from '../../components/ui/Toast';
import { downloadFile } from '../../utils/fileDownload';
import {
  getDashboardMeetingDate,
  getDashboardMetrics,
  getProjectOverviewSeries,
  getDashboardTeamDetails,
  getSelectedDashboardTeam,
  normalizeDashboardMeetingParticipants,
} from './dashboardModel';
import { APP_ROUTES } from '../../appRouteModel';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { error } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [downloadingFileId, setDownloadingFileId] = useState<number | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [teamDetails, setTeamDetails] = useState<Team | null>(null);
  const [teamDetailsLoading, setTeamDetailsLoading] = useState(false);
  const [teamDetailsError, setTeamDetailsError] = useState<string | null>(null);
  const teams = data?.teams?.items ?? [];
  const selectedTeam = getSelectedDashboardTeam(teams, selectedTeamId);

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

  useEffect(() => {
    let active = true;

    if (!selectedTeam || selectedTeam.members?.length) {
      setTeamDetails(null);
      setTeamDetailsLoading(false);
      setTeamDetailsError(null);
      return () => {
        active = false;
      };
    }

    setTeamDetails(null);
    setTeamDetailsLoading(true);
    setTeamDetailsError(null);
    api.getTeamDetails(selectedTeam.id)
      .then((response: unknown) => {
        const details = getDashboardTeamDetails(response, selectedTeam.id);
        if (!details) throw new Error('Team details are unavailable.');
        if (active) setTeamDetails(details);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message = err instanceof Error ? err.message : 'Failed to load team details.';
        setTeamDetailsError(message);
        error(message);
      })
      .finally(() => {
        if (active) setTeamDetailsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedTeam?.id, selectedTeam?.members?.length, error]);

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
  const projects = data.active_projects?.items ?? [];
  const files = data.recent_files?.items ?? [];
  const tasks = data.tasks?.items ?? [];
  const meetings = data.upcoming_meetings?.items ?? [];
  const displayedTeam = teamDetails?.id === selectedTeam?.id ? teamDetails : selectedTeam;
  const chartData = getProjectOverviewSeries(data);
  const chartValues = chartData.flatMap(point => point.projects === null ? [] : [point.projects]);
  const chartMax = Math.max(1, Math.ceil(Math.max(...chartValues, 1) / 4) * 4);
  const chartWidth = 640;
  const chartHeight = 220;
  const chartPadding = { top: 12, right: 12, bottom: 28, left: 44 };
  const chartInnerWidth = chartWidth - chartPadding.left - chartPadding.right;
  const chartInnerHeight = chartHeight - chartPadding.top - chartPadding.bottom;
  const plottedPoints = chartData.map((point, index) => ({
    ...point,
    x: chartPadding.left + (chartData.length < 2 ? chartInnerWidth / 2 : index * chartInnerWidth / (chartData.length - 1)),
    y: point.projects === null
      ? null
      : chartPadding.top + chartInnerHeight - point.projects / chartMax * chartInnerHeight,
  }));
  const chartSegments: Array<Array<{ x: number; y: number }>> = [];
  plottedPoints.forEach(point => {
    if (point.y === null) {
      if (chartSegments[chartSegments.length - 1]?.length) chartSegments.push([]);
      return;
    }

    if (!chartSegments.length) chartSegments.push([]);
    chartSegments[chartSegments.length - 1].push({ x: point.x, y: point.y });
  });
  const linePaths = chartSegments
    .filter(segment => segment.length)
    .map(segment => {
      const [first, ...rest] = segment;
      return `M ${first.x} ${first.y} ${rest.map((point, index) => {
        const previous = segment[index];
        const middleX = (previous.x + point.x) / 2;
        return `C ${middleX} ${previous.y}, ${middleX} ${point.y}, ${point.x} ${point.y}`;
      }).join(' ')}`;
    });
  const metricCards = [
    { label: 'Pending Tasks', value: metrics?.pendingTasks, Icon: Clock3, tone: 'bg-amber-50 text-amber-500' },
    { label: 'In Progress', value: metrics?.inProgressTasks, Icon: ClipboardList, tone: 'bg-blue-50 text-[#0062FF]' },
    { label: 'Completed', value: metrics?.completedTasks, Icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' },
    { label: 'Completion Rate', value: metrics?.completionRate, Icon: Gauge, tone: 'bg-slate-100 text-slate-700', percentage: true },
  ];

  const handleFileDownload = async (file: ProjectFile) => {
    setDownloadingFileId(file.id);
    try {
      await downloadFile(file.id, file.file_name || file.name || 'download');
    } catch (downloadError: unknown) {
      error(downloadError instanceof Error ? downloadError.message : 'Failed to download file.');
    } finally {
      setDownloadingFileId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1312px] space-y-6 pb-12 font-sans">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map(({ label, value, Icon, tone, percentage }) => (
          <div
            key={label}
            className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm flex items-start justify-between min-h-[158px]"
          >
            <div className="flex h-full flex-col justify-between gap-5">
              <span className="text-base font-semibold text-slate-700">{label}</span>
              <span className="text-3xl font-extrabold text-slate-950 tracking-tight">
                {value == null ? '—' : `${percentage ? Math.round(value) : value}${percentage ? '%' : ''}`}
              </span>
            </div>
            <span className={`flex h-9 w-9 items-center justify-center rounded-full ${tone}`}>
              <Icon size={17} aria-hidden="true" />
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-100 p-5 shadow-sm min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-lg text-slate-900">Project overview</h2>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <span className="rounded-full bg-slate-50 px-3 py-1.5">All Projects</span>
              <span className="rounded-full bg-slate-50 px-3 py-1.5">
                {data.project_overview?.period || data.project_overview?.year || '—'}
              </span>
            </div>
          </div>
          {chartData.length && chartValues.length ? (
            <div className="w-full overflow-x-auto" role="region" aria-label="Monthly project overview chart">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="h-[220px] min-w-[520px] w-full"
                role="img"
                aria-label="Monthly project counts"
              >
                <defs>
                  <linearGradient id="project-area-fill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#0062FF" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#0062FF" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[0, 1, 2, 3, 4].map(tick => {
                  const y = chartPadding.top + chartInnerHeight * tick / 4;
                  const value = Math.round(chartMax * (4 - tick) / 4);
                  return (
                    <g key={tick}>
                      <line
                        x1={chartPadding.left}
                        x2={chartWidth - chartPadding.right}
                        y1={y}
                        y2={y}
                        stroke="#E8EDF5"
                        strokeDasharray="3 4"
                      />
                      <text x="0" y={y + 4} fill="#8995A8" fontSize="11">{value}</text>
                    </g>
                  );
                })}
                {linePaths.map((linePath, index) => {
                  const points = chartSegments.filter(segment => segment.length)[index];
                  const first = points[0];
                  const last = points[points.length - 1];
                  const areaPath = `${linePath} L ${last.x} ${chartHeight - chartPadding.bottom} L ${first.x} ${chartHeight - chartPadding.bottom} Z`;
                  return (
                    <g key={index}>
                      <path d={areaPath} fill="url(#project-area-fill)" />
                      <path d={linePath} fill="none" stroke="#3478FF" strokeWidth="2.5" strokeLinecap="round" />
                      {points.map((point, pointIndex) => (
                        <circle
                          key={pointIndex}
                          cx={point.x}
                          cy={point.y}
                          r="3"
                          fill="white"
                          stroke="#3478FF"
                          strokeWidth="2"
                        />
                      ))}
                    </g>
                  );
                })}
                {plottedPoints.map((point, index) => (
                  <text
                    key={`${point.year}-${point.month_number}`}
                    x={point.x}
                    y={chartHeight - 4}
                    fill="#8995A8"
                    fontSize="11"
                    textAnchor="middle"
                  >
                    {point.month}
                  </text>
                ))}
              </svg>
            </div>
          ) : (
            <p className="py-16 text-center text-sm text-slate-500">No project overview data.</p>
          )}
        </section>

        <section className="lg:col-span-3 bg-white rounded-2xl border border-slate-100 p-5 shadow-sm min-w-0">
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
                  <div key={project.id} className="p-4 rounded-xl border border-slate-200/80 flex flex-col gap-2">
                    <span className="font-bold text-xs text-slate-900">{project.name}</span>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-[#0062FF] rounded-full" style={{ width: `${progress}%` }} />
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

        <section className="lg:col-span-3 bg-white rounded-2xl border border-slate-100 p-5 shadow-sm min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900">Recent Files</h2>
            <NavLink to={`${APP_ROUTES.profile}?tab=files`} className="text-[11px] font-semibold text-slate-500 hover:text-black">
              View All
            </NavLink>
          </div>
          {files.length ? (
            <div className="space-y-3">
              {files.map((file, index) => (
                <div key={file.id} className={`flex items-start justify-between p-2 rounded-xl ${index < files.length - 1 ? 'border-b border-slate-100' : ''}`}>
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
                  <button
                    type="button"
                    onClick={() => void handleFileDownload(file)}
                    disabled={downloadingFileId === file.id}
                    aria-label={`Download ${file.file_name || file.name}`}
                    className="ml-2 shrink-0 p-1.5 text-slate-500 hover:text-[#0062FF] disabled:opacity-50"
                  >
                    <Download size={15} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">No recent files.</p>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm min-w-0 lg:min-h-[412px]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900">Tasks</h2>
            <NavLink to="/kanban" className="text-[11px] font-semibold text-slate-500 hover:text-black">
              View All
            </NavLink>
          </div>
          {tasks.length ? (
            <div className="space-y-2.5">
              {tasks.slice(0, 3).map(task => (
                <div key={task.id} className="p-3 rounded-xl border border-slate-100 lg:min-h-[100px]">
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

        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm min-w-0 lg:min-h-[412px]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-bold text-sm text-slate-900">Teams</h2>
            {teams.length > 1 && selectedTeam && (
              <select
                aria-label="Select team"
                value={selectedTeam.id}
                onChange={event => setSelectedTeamId(Number(event.target.value))}
                className="max-w-32 rounded-md border-0 bg-transparent py-1 text-[11px] text-slate-600 focus:ring-2 focus:ring-blue-500"
              >
                {teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select>
            )}
          </div>
          {displayedTeam?.members?.length ? (
            <div className="space-y-4">
              {displayedTeam.members.slice(0, 6).map(member => {
                const progress = member.progress_percentage
                  ?? (member.tasks_completed != null && member.tasks_total != null && member.tasks_total > 0
                    ? member.tasks_completed / member.tasks_total * 100
                    : null);
                const taskCount = member.tasks_completed != null && member.tasks_total != null
                  ? `${member.tasks_completed}/${member.tasks_total}`
                  : member.tasks_ratio || '—';
                return (
                  <div key={member.id} className="flex items-center gap-2 text-[11px]">
                    <div className="h-7 w-7 shrink-0 overflow-hidden rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600 flex items-center justify-center">
                      {member.avatar_url
                        ? <img src={member.avatar_url} alt="" className="h-full w-full object-cover" />
                        : member.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium text-slate-700">{member.name}</span>
                        <span className="shrink-0 text-[10px] text-slate-500">{taskCount}</span>
                      </div>
                      {progress != null && (
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-blue-50">
                          <div
                            className="h-full rounded-full bg-[#0062FF]"
                            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                          />
                        </div>
                      )}
                      <span className="text-[9px] text-slate-400">
                        {member.role_in_team || (member.is_leader ? 'Leader' : '')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : displayedTeam ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-medium text-slate-700">{displayedTeam.name}</span>
                <span className="shrink-0 text-[10px] text-slate-500">{displayedTeam.members_count ?? '—'} members</span>
              </div>
              {displayedTeam.completion_percentage != null && (
                <div className="h-1.5 overflow-hidden rounded-full bg-blue-50">
                  <div
                    className="h-full rounded-full bg-[#0062FF]"
                    style={{ width: `${Math.min(100, Math.max(0, displayedTeam.completion_percentage))}%` }}
                  />
                </div>
              )}
              <span className="text-[10px] text-slate-500">
                {displayedTeam.completed_tasks != null && displayedTeam.total_tasks != null
                  ? `${displayedTeam.completed_tasks}/${displayedTeam.total_tasks} tasks`
                  : '—'}
              </span>
              {teamDetailsLoading && (
                <p className="text-[10px] text-slate-500" aria-live="polite">Loading team members...</p>
              )}
              {teamDetailsError && (
                <p className="text-[10px] text-rose-600" role="alert">Team members could not be loaded.</p>
              )}
              {!teamDetailsLoading && !teamDetailsError && teamDetails?.id === selectedTeam?.id && (
                <p className="text-[10px] text-slate-500">
                  {displayedTeam.members === undefined
                    ? 'Team member details are unavailable.'
                    : 'No members assigned to this team.'}
                </p>
              )}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">No teams available.</p>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm min-w-0 lg:min-h-[412px]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900">Upcoming Meetings</h2>
            <NavLink to="/meetings" className="text-[11px] font-semibold text-slate-500 hover:text-black">
              View All
            </NavLink>
          </div>
          {meetings.length ? (
            <div className="space-y-3">
              {meetings.slice(0, 3).map(meeting => {
                const participants = normalizeDashboardMeetingParticipants(meeting.participants);
                const meetingDate = getDashboardMeetingDate(meeting);
                return (
                  <button
                    key={meeting.id}
                    type="button"
                    onClick={() => navigate('/meetings')}
                    className="w-full text-left p-3 rounded-xl border border-slate-100 hover:border-slate-200 lg:min-h-[100px]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-xs text-slate-900">{meeting.title}</h3>
                      <span className="shrink-0 text-[10px] text-slate-500">
                        <CalendarDays className="mr-1 inline-block h-3 w-3" aria-hidden="true" />
                        {meetingDate || '—'}
                      </span>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <div className="flex -space-x-2">
                        {participants.slice(0, 4).map(participant => (
                          <span
                            key={participant.id}
                            className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-slate-100 text-[9px] font-semibold text-slate-600"
                            title={participant.name}
                          >
                            {participant.avatar_url
                              ? <img src={participant.avatar_url} alt="" className="h-full w-full object-cover" />
                              : participant.name.slice(0, 1).toUpperCase()}
                          </span>
                        ))}
                        {participants.length > 4 && (
                          <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-[9px] font-semibold text-slate-600">
                            +{participants.length - 4}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-600">{meeting.start_time}–{meeting.end_time}</span>
                    </div>
                    <p className="mt-1 text-[10px] text-slate-500">{meeting.project?.name || '—'}</p>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">No upcoming meetings.</p>
          )}
        </section>

        <section className="bg-gradient-to-b from-sky-50/80 to-white rounded-2xl border border-slate-100 p-5 shadow-sm flex flex-col min-w-0 lg:min-h-[412px]">
          <h2 className="font-bold text-sm text-slate-900 mb-2">Ask AI</h2>
          <NavLink
            to={APP_ROUTES.askAI}
            aria-label="Open Ask AI"
            className="flex flex-1 flex-col items-center justify-center rounded-xl p-4 text-center transition hover:bg-blue-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-[#0062FF]">
              <Bot size={25} aria-hidden="true" />
            </span>
            <span className="text-xs font-medium text-slate-500">Ask me anything about your workspace.</span>
            <span className="mt-4 rounded-lg bg-[#0062FF] px-4 py-2 text-xs font-semibold text-white">
              Open Ask AI
            </span>
          </NavLink>
        </section>
      </div>
    </div>
  );
};
