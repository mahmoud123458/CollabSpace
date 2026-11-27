import type { Project, ProjectMessage, User } from '../../types';

export interface ProjectChannel {
  id: number;
  projectId: number;
  name: string;
  type: 'channel';
  avatarText: string;
}

export function getSentMessageEffects(
  currentProjectId: number | null,
  targetProjectId: number,
  currentDraft: string,
  submittedText: string,
): { appendToCurrentProject: boolean; clearDraft: boolean } {
  return {
    appendToCurrentProject: currentProjectId === targetProjectId,
    clearDraft: currentDraft === submittedText,
  };
}

export function unwrapApiList<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[];
  if (!response || typeof response !== 'object' || !('data' in response)) return [];

  const data = response.data;
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object' && 'data' in data && Array.isArray(data.data)) {
    return data.data as T[];
  }
  return [];
}

export function unwrapApiItem<T>(response: unknown): T | null {
  if (!response || typeof response !== 'object') return null;

  let data: unknown = 'data' in response ? response.data : response;
  if (data && typeof data === 'object' && 'data' in data) data = data.data;
  return data && typeof data === 'object' ? data as T : null;
}

export function toProjectChannels(projects: Project[]): ProjectChannel[] {
  return projects.map(project => {
    const name = project.title?.trim() || project.name.trim();
    return {
      id: project.id,
      projectId: project.id,
      name,
      type: 'channel',
      avatarText: name.charAt(0).toUpperCase(),
    };
  });
}

export function filterProjectChannels(channels: ProjectChannel[], query: string): ProjectChannel[] {
  const normalizedQuery = query.trim().toLowerCase();
  return channels.filter(channel => channel.name.toLowerCase().includes(normalizedQuery));
}

export function getProjectMessageAuthor(
  message: ProjectMessage,
  currentUser?: User | null,
): { isMine: boolean; name: string; avatarUrl?: string | null } {
  const isMine = message.user_id === currentUser?.id;
  return {
    isMine,
    name: isMine ? currentUser?.name || 'You' : message.user?.name || 'Project member',
    avatarUrl: isMine ? currentUser?.avatar_url : message.user?.avatar_url,
  };
}
