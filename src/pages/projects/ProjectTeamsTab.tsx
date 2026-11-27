import React from 'react';
import { CheckCircle2, Users } from 'lucide-react';
import type { Team, TeamMember } from '../../types';
import { getMemberCompletion, getTeamCompletion } from './projectWorkspaceModel';

interface ProjectTeamsTabProps {
  teams: Team[] | null;
  error: string | null;
}

function TeamMemberCard({ member }: { member: TeamMember }) {
  const completion = getMemberCompletion(member);
  const hasTaskCounts = typeof member.tasks_completed === 'number' && typeof member.tasks_total === 'number';
  const initials = member.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();

  return (
    <li className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
      {member.avatar_url ? (
        <img src={member.avatar_url} alt={member.name} className="h-10 w-10 shrink-0 rounded-full object-cover" />
      ) : (
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
          {initials || '?'}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-sm font-semibold text-slate-900">{member.name}</h3>
          {member.is_leader && (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Team lead</span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-slate-500">{member.role_in_team}</p>
        {completion !== null && (
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-[10px] text-slate-500">
              <span>Task progress</span>
              <span>{Math.round(completion)}%</span>
            </div>
            <div
              role="progressbar"
              aria-label={`${member.name} task progress`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(completion)}
              className="h-1.5 overflow-hidden rounded-full bg-slate-200"
            >
              <div className="h-full rounded-full bg-blue-600" style={{ width: `${completion}%` }} />
            </div>
          </div>
        )}
        {hasTaskCounts && (
          <p className="mt-2 text-[10px] text-slate-500">
            {member.tasks_completed} / {member.tasks_total} tasks completed
          </p>
        )}
      </div>
    </li>
  );
}

function TeamCard({ team }: { team: Team }) {
  const completion = getTeamCompletion(team);
  const members = team.members ?? [];
  const memberCount = typeof team.members_count === 'number'
    ? team.members_count
    : Array.isArray(team.members) ? team.members.length : null;

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="break-words text-base font-semibold text-slate-900">{team.name}</h2>
            {team.description && <p className="mt-1 text-sm leading-relaxed text-slate-500">{team.description}</p>}
          </div>
          {memberCount !== null && (
            <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
              <Users size={13} aria-hidden="true" />
              {memberCount}
            </span>
          )}
        </div>
        {completion !== null && (
          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-slate-500">Team completion</span>
              <span className="font-semibold text-slate-700">{Math.round(completion)}%</span>
            </div>
            <div
              role="progressbar"
              aria-label={`${team.name} completion`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(completion)}
              className="h-2 overflow-hidden rounded-full bg-slate-100"
            >
              <div className="h-full rounded-full bg-blue-600" style={{ width: `${completion}%` }} />
            </div>
          </div>
        )}
      </div>
      <div className="p-5">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <CheckCircle2 size={14} aria-hidden="true" />
          Team members
        </h3>
        {members.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
            No member details are available for this team.
          </p>
        ) : (
          <ul className="space-y-2">
            {members.map(member => <TeamMemberCard key={member.id} member={member} />)}
          </ul>
        )}
      </div>
    </article>
  );
}

export const ProjectTeamsTab: React.FC<ProjectTeamsTabProps> = ({ teams, error }) => {
  if (teams === null) {
    return (
      <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error || 'Project teams are unavailable.'}
      </p>
    );
  }

  if (teams.length === 0) {
    return (
      <p role="status" className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        No teams are associated with this project.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
      {teams.map(team => <TeamCard key={team.id} team={team} />)}
    </div>
  );
};
