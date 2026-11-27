import React from 'react';
import { CalendarDays, CheckCircle2, Flag, Layers3 } from 'lucide-react';
import type { Project, Team } from '../../types';
import { getProjectProgress } from './projectWorkspaceModel';

interface ProjectOverviewTabProps {
  project: Project;
  teams: Team[] | null;
  teamsError: string | null;
  dateError: string | null;
}

function getMembers(teams: Team[]): Array<{ id: number | string; name: string; role: string | null; avatar?: string | null }> {
  const members = new Map<number | string, { id: number | string; name: string; role: string | null; avatar?: string | null }>();
  teams.forEach(team => {
    team.members?.forEach(member => {
      const id = member.user_id ?? member.id;
      if (!members.has(id)) {
        members.set(id, {
          id,
          name: member.name,
          role: typeof member.role_in_team === 'string' ? member.role_in_team.trim() || null : null,
          avatar: member.avatar_url,
        });
      }
    });
  });
  return Array.from(members.values());
}

export const ProjectOverviewTab: React.FC<ProjectOverviewTabProps> = ({
  project,
  teams,
  teamsError,
  dateError,
}) => {
  const progress = getProjectProgress(project);
  const members = teams ? getMembers(teams) : [];
  const taskStats = project.tasks_statistics;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(280px,0.95fr)]">
      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Description</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {project.description?.trim() || 'No project description is available.'}
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">Project overview</h2>
            <span className="text-xs text-slate-500">Project activity</span>
          </div>
          <div className="mt-4 flex min-h-40 items-center justify-center rounded-xl bg-slate-50 px-4 text-center text-sm text-slate-500">
            Project activity chart is unavailable.
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Product Details</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Detail icon={<Layers3 size={17} />} label="Status" value={project.status || null} />
            <Detail icon={<Flag size={17} />} label="Priority" value={project.priority || null} />
            <Detail icon={<CalendarDays size={17} />} label="Start Date" value={project.start_date || null} />
            <Detail icon={<CalendarDays size={17} />} label="Deadline" value={project.deadline || null} />
            <Detail icon={<CheckCircle2 size={17} />} label="Total Tasks" value={taskStats?.total ?? project.tasks_total ?? null} />
          </div>
          {dateError && <p role="status" className="mt-4 text-xs text-amber-700">{dateError}</p>}
        </section>
      </div>

      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Project Progress</h2>
          <div className="mt-3 flex flex-col items-center">
            <svg viewBox="0 0 120 76" role="img" aria-label="Project completion progress" className="h-24 w-40">
              <path d="M 10 70 A 50 50 0 0 1 110 70" fill="none" stroke="#e2e8f0" strokeWidth="8" pathLength="100" />
              {progress !== null && (
                <path
                  d="M 10 70 A 50 50 0 0 1 110 70"
                  fill="none"
                  stroke="#0062FF"
                  strokeWidth="8"
                  strokeLinecap="round"
                  pathLength="100"
                  strokeDasharray={`${progress} 100`}
                />
              )}
            </svg>
            <p className="-mt-2 text-2xl font-bold text-slate-900">{progress === null ? '—' : `${Math.round(progress)}%`}</p>
            <p className="mt-1 text-xs text-slate-500">Project Completed</p>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-center">
            <Metric label="Pending" value={taskStats?.pending ?? null} />
            <Metric label="In progress" value={taskStats?.in_progress ?? null} />
            <Metric label="Completed" value={taskStats?.completed ?? project.tasks_completed ?? null} />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Team Members</h2>
          {teamsError ? (
            <p role="alert" className="mt-4 text-sm text-rose-600">{teamsError}</p>
          ) : !teams?.length ? (
            <p className="mt-4 text-sm text-slate-500">No teams are assigned to this project.</p>
          ) : !members.length ? (
            <p className="mt-4 text-sm text-slate-500">No team member details are available.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {members.slice(0, 6).map(member => (
                <li key={member.id} className="flex min-w-0 items-center gap-3">
                  {member.avatar ? (
                    <img src={member.avatar} alt="" className="h-9 w-9 rounded-full object-cover" />
                  ) : (
                    <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-700">
                      {member.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{member.name}</span>
                  {member.role && <span className="max-w-24 truncate text-xs text-slate-500">{member.role}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

const Detail: React.FC<{ icon: React.ReactNode; label: string; value: string | number | null }> = ({
  icon,
  label,
  value,
}) => (
  <div className="flex items-center gap-3">
    <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600">
      {icon}
    </span>
    <span className="min-w-0">
      <span className="block text-xs text-slate-500">{label}</span>
      <span className="mt-1 block truncate text-sm font-semibold text-slate-800">{value ?? '—'}</span>
    </span>
  </div>
);

const Metric: React.FC<{ label: string; value: number | null }> = ({ label, value }) => (
  <div>
    <span className="block text-sm font-bold text-slate-900">{value ?? '—'}</span>
    <span className="mt-1 block text-[10px] text-slate-500">{label}</span>
  </div>
);
