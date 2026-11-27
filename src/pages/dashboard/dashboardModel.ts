import type { DashboardData, Team, TeamMember } from '../../types';

export interface DashboardMetrics {
  pendingTasks: number | null;
  inProgressTasks: number | null;
  completedTasks: number | null;
  completionRate: number | null;
}

export interface ProjectOverviewPoint {
  label: string;
  month: string;
  month_number: number;
  year: number;
  projects: number | null;
}

export interface DashboardMeetingParticipant {
  id: number | string;
  name: string;
  avatar_url?: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getDashboardMetrics(data: DashboardData | null): DashboardMetrics | null {
  const tasks = data?.overview?.tasks;
  if (!tasks) return null;

  return {
    pendingTasks: tasks.pending ?? null,
    inProgressTasks: tasks.in_progress ?? null,
    completedTasks: tasks.completed ?? null,
    completionRate: tasks.completion_rate ?? null,
  };
}

export function getProjectOverviewSeries(data: DashboardData | null): ProjectOverviewPoint[] {
  return (data?.project_overview?.data ?? []).map(point => ({
    label: point.label,
    month: point.month,
    month_number: point.month_number,
    year: point.year,
    projects: typeof point.projects === 'number' && Number.isFinite(point.projects)
      ? point.projects
      : null,
  }));
}

export function getSelectedDashboardTeam(teams: Team[], selectedTeamId: number | null): Team | null {
  return teams.find(team => team.id === selectedTeamId) ?? teams[0] ?? null;
}

export function getDashboardTeamDetails(response: unknown, teamId: number): Team | null {
  if (!isRecord(response) || !isRecord(response.data)) return null;

  const team = response.data;
  if (team.id !== teamId || typeof team.name !== 'string' || !team.name.trim()) return null;

  const members: TeamMember[] | undefined = Array.isArray(team.members)
    ? team.members.flatMap((member): TeamMember[] => {
      if (!isRecord(member) || typeof member.id !== 'number' || typeof member.name !== 'string' || !member.name.trim()) {
        return [];
      }

      const avatarUrlValue = member.avatar_url;
      const avatarUrl = typeof avatarUrlValue === 'string'
        ? avatarUrlValue
        : avatarUrlValue === null
          ? null
          : undefined;
      return [{
        id: member.id,
        name: member.name.trim(),
        role_in_team: typeof member.role_in_team === 'string' ? member.role_in_team : '',
        is_leader: member.is_leader === true,
        ...(typeof member.user_id === 'number' ? { user_id: member.user_id } : {}),
        ...(avatarUrl !== undefined ? { avatar_url: avatarUrl } : {}),
        ...(typeof member.tasks_completed === 'number' ? { tasks_completed: member.tasks_completed } : {}),
        ...(typeof member.tasks_total === 'number' ? { tasks_total: member.tasks_total } : {}),
        ...(typeof member.tasks_ratio === 'string' ? { tasks_ratio: member.tasks_ratio } : {}),
        ...(typeof member.progress_percentage === 'number'
          ? { progress_percentage: member.progress_percentage }
          : {}),
      }];
    })
    : undefined;

  const descriptionValue = team.description;
  const description = typeof descriptionValue === 'string'
    ? descriptionValue
    : descriptionValue === null
      ? null
      : undefined;
  return {
    id: teamId,
    name: team.name.trim(),
    ...(members !== undefined ? { members } : {}),
    ...(description !== undefined ? { description } : {}),
    ...(typeof team.members_count === 'number' ? { members_count: team.members_count } : {}),
    ...(typeof team.projects_count === 'number' ? { projects_count: team.projects_count } : {}),
    ...(typeof team.completion_percentage === 'number'
      ? { completion_percentage: team.completion_percentage }
      : {}),
    ...(typeof team.total_tasks === 'number' ? { total_tasks: team.total_tasks } : {}),
    ...(typeof team.completed_tasks === 'number' ? { completed_tasks: team.completed_tasks } : {}),
  };
}

export function getDashboardMeetingDate(meeting: { meeting_date?: string | null; date?: string | null }): string | null {
  return meeting.meeting_date || meeting.date || null;
}

export function normalizeDashboardMeetingParticipants(value: unknown): DashboardMeetingParticipant[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap(participant => {
    if (!isRecord(participant)) return [];
    if ((typeof participant.id !== 'number' && typeof participant.id !== 'string') || typeof participant.name !== 'string') {
      return [];
    }

    const name = participant.name.trim();
    if (!name) return [];
    const avatarUrl: string | null | undefined = typeof participant.avatar_url === 'string'
      ? participant.avatar_url
      : participant.avatar_url === null
        ? null
        : undefined;

    return [{
      id: participant.id,
      name,
      ...(avatarUrl !== undefined ? { avatar_url: avatarUrl } : {}),
    }];
  });
}
