export type PersonalReport = {
  productivity_score?: number | null;
  score?: number | null;
  tasks_completed?: number | null;
  on_time_percentage?: number | null;
  meetings_attended?: number | null;
};

export type TaskReport = {
  completed?: number | null;
  in_progress?: number | null;
  overdue?: number | null;
};

export type TeamReport = {
  teams?: Array<{
    id?: number | string;
    name?: string;
    completed_tasks?: number | null;
  }>;
};

export type ProjectReports = {
  projects: Array<{
    id: number | string;
    name?: string;
    status?: string;
    priority?: string;
    progress: number | null;
  }>;
};

export type DetailedReportType = 'personal' | 'projects' | 'tasks' | 'teams';

export interface DetailedReportData {
  personalReport: PersonalReport | null;
  projectReport: ProjectReports | null;
  taskReport: TaskReport | null;
  teamReport: TeamReport | null;
}

export interface DetailedReportMetadata {
  note: string;
  startDate: string;
  endDate: string;
}

type PersonalReportResponse = {
  productivity?: { score?: number | null } | null;
  tasks?: { completed?: number | null; on_time_rate?: number | null } | null;
  meetings?: { attended?: number | null } | null;
  productivity_score?: number | null;
  score?: number | null;
  tasks_completed?: number | null;
  on_time_percentage?: number | null;
  meetings_attended?: number | null;
};

type TaskReportResponse = {
  summary?: {
    completed_tasks?: number | null;
    in_progress_tasks?: number | null;
    overdue_tasks?: number | null;
  } | null;
  completed?: number | null;
  in_progress?: number | null;
  overdue?: number | null;
};

type TeamReportResponse = {
  teams?: Array<{
    team_id?: number | string;
    team_name?: string;
    id?: number | string;
    name?: string;
    completed_tasks?: number | null;
  }> | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

export function getReportScore(
  report: { productivity_score?: number | null; score?: number | null } | null,
): number | null {
  return report?.productivity_score ?? report?.score ?? null;
}

export function averageReportedPercentage(values: Array<number | null | undefined>): number | null {
  const reportedValues = values.filter(
    (value): value is number => typeof value === 'number' && Number.isFinite(value),
  );
  if (reportedValues.length === 0) return null;

  const boundedValues = reportedValues.map(value => Math.max(0, Math.min(100, value)));
  return boundedValues.reduce((total, value) => total + value, 0) / boundedValues.length;
}

function escapeCsvValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const rawValue = String(value);
  const safeValue = typeof value === 'string' && /^[=+\-@]/.test(rawValue)
    ? `'${rawValue}`
    : rawValue;
  return /[",\r\n]/.test(safeValue)
    ? `"${safeValue.replace(/"/g, '""')}"`
    : safeValue;
}

export function buildDetailedReportCsv(
  reportType: DetailedReportType,
  data: DetailedReportData,
  metadata: DetailedReportMetadata,
): string {
  const rows: Array<Array<string | number | null | undefined>> = [
    ['Report Type', reportType],
    ['Note', metadata.note],
    ['Start Date', metadata.startDate],
    ['End Date', metadata.endDate],
  ];

  if (reportType === 'projects') {
    rows.push(['ID', 'Project', 'Status', 'Priority', 'Progress (%)']);
    for (const project of data.projectReport?.projects ?? []) {
      rows.push([project.id, project.name, project.status, project.priority, project.progress]);
    }
  } else if (reportType === 'tasks') {
    rows.push(['Metric', 'Value']);
    rows.push(
      ['Completed', data.taskReport?.completed],
      ['In Progress', data.taskReport?.in_progress],
      ['Overdue', data.taskReport?.overdue],
    );
  } else if (reportType === 'teams') {
    rows.push(['ID', 'Team', 'Completed Tasks']);
    for (const team of data.teamReport?.teams ?? []) {
      rows.push([team.id, team.name, team.completed_tasks]);
    }
  } else {
    rows.push(['Metric', 'Value']);
    rows.push(
      ['Productivity Score', getReportScore(data.personalReport)],
      ['Tasks Completed', data.personalReport?.tasks_completed],
      ['On-Time Rate (%)', data.personalReport?.on_time_percentage],
      ['Meetings Attended', data.personalReport?.meetings_attended],
    );
  }

  return `${rows.map(row => row.map(escapeCsvValue).join(',')).join('\r\n')}\r\n`;
}

export function normalizePersonalReport(data: PersonalReportResponse): PersonalReport {
  return {
    productivity_score: data.productivity?.score ?? data.productivity_score ?? data.score,
    tasks_completed: data.tasks?.completed ?? data.tasks_completed,
    on_time_percentage: data.tasks?.on_time_rate ?? data.on_time_percentage,
    meetings_attended: data.meetings?.attended ?? data.meetings_attended,
  };
}

export function normalizeTaskReport(data: TaskReportResponse): TaskReport {
  return {
    completed: data.summary?.completed_tasks ?? data.completed,
    in_progress: data.summary?.in_progress_tasks ?? data.in_progress,
    overdue: data.summary?.overdue_tasks ?? data.overdue,
  };
}

export function normalizeTeamReport(data: TeamReportResponse): TeamReport {
  if (!Array.isArray(data.teams)) return {};

  return {
    teams: data.teams.map(team => ({
      id: team.team_id ?? team.id,
      name: team.team_name ?? team.name,
      completed_tasks: team.completed_tasks,
    })),
  };
}

export function normalizeProjectReports(data: unknown): ProjectReports | null {
  if (!isRecord(data)) return null;
  const projects = data.projects;
  if (!Array.isArray(projects)) return null;

  const normalizedProjects: ProjectReports['projects'] = [];
  for (const project of projects) {
    if (!isRecord(project)) return null;
    const record = project;
    if (typeof record.id !== 'string' && typeof record.id !== 'number') return null;
    const progressValue = record.progress ?? record.progress_percentage;
    const progress = typeof progressValue === 'number' && Number.isFinite(progressValue)
      ? progressValue
      : null;

    normalizedProjects.push({
      id: record.id,
      ...(typeof record.name === 'string' ? { name: record.name } : {}),
      ...(typeof record.status === 'string' ? { status: record.status } : {}),
      ...(typeof record.priority === 'string' ? { priority: record.priority } : {}),
      progress,
    });
  }

  return { projects: normalizedProjects };
}
