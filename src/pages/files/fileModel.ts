import type { ProjectFile } from '../../types';

export function filterProjectFiles(
  files: ProjectFile[],
  query: string,
  projectId?: number,
): ProjectFile[] {
  const normalizedQuery = query.trim().toLowerCase();

  return files.filter(file => {
    const fileName = (file.file_name || file.name || '').toLowerCase();
    const matchesName = !normalizedQuery || fileName.includes(normalizedQuery);
    const matchesProject = projectId === undefined || file.project_id === projectId;
    return matchesName && matchesProject;
  });
}
