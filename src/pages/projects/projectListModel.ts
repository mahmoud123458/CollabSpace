import type { Project } from '../../types';

type ProjectFilters = {
  query: string;
  status: string;
  sort: 'newest' | 'oldest';
  team?: string;
};

export function filterAndSortProjects(
  projects: Project[],
  filters: ProjectFilters,
): Project[] {
  const query = filters.query.trim().toLowerCase();
  const status = filters.status.trim().toLowerCase();
  const team = filters.team?.trim().toLowerCase();

  return projects
    .filter(project => {
      const name = (project.title || project.name || '').toLowerCase();
      const matchesQuery = !query || name.includes(query);
      const matchesStatus = !status || status === 'all' || project.status.toLowerCase() === status;
      const projectTeams = Array.isArray(project.teams)
        ? project.teams.map(projectTeam => projectTeam.name)
        : typeof project.teams === 'string'
          ? project.teams.split(',')
          : [];
      const matchesTeam = !team || projectTeams.some(projectTeam => projectTeam.trim().toLowerCase() === team);

      return matchesQuery && matchesStatus && matchesTeam;
    })
    .sort((left, right) => {
      const leftDate = left.created_at ? Date.parse(left.created_at) : Number.NaN;
      const rightDate = right.created_at ? Date.parse(right.created_at) : Number.NaN;
      const leftHasDate = Number.isFinite(leftDate);
      const rightHasDate = Number.isFinite(rightDate);

      if (!leftHasDate || !rightHasDate) {
        return leftHasDate === rightHasDate ? 0 : leftHasDate ? -1 : 1;
      }

      return filters.sort === 'oldest' ? leftDate - rightDate : rightDate - leftDate;
    });
}

export function buildProjectsSearchUrl(query: string): string {
  return `/projects?search=${encodeURIComponent(query.trim())}`;
}
