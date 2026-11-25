export type UserRole = 'Administrator' | 'Project Manager' | 'Team Member';

export interface User {
  id: number;
  name: string;
  email: string;
  job_title?: string | null;
  about?: string | null;
  years_of_experience?: number | null;
  phone?: string | null;
  avatar_url?: string | null;
  status?: string;
  available_status?: 'available' | 'busy' | 'away' | 'offline';
  current_project_id?: number | null;
  roles?: string[];
  permissions?: string[];
  created_at?: string;
  updated_at?: string;
}

export interface TeamRoleOption {
  value: string;
  is_leader: boolean;
}

export interface TeamMember {
  id: number;
  user_id?: number;
  name: string;
  email?: string;
  avatar_url?: string | null;
  role_in_team: string;
  is_leader: boolean;
  tasks_completed?: number;
  tasks_total?: number;
  tasks_ratio?: string;
  progress_percentage?: number;
}

export interface Team {
  id: number;
  name: string;
  description?: string | null;
  members_count?: number;
  projects_count?: number;
  leader?: User | null;
  members?: TeamMember[];
  projects?: Project[];
  completion_percentage?: number;
  total_tasks?: number;
  completed_tasks?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Project {
  id: number;
  name: string;
  title?: string;
  description?: string | null;
  start_date?: string | null;
  deadline?: string | null;
  status: 'Planning' | 'In Progress' | 'On Hold' | 'Completed';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  progress_percentage?: number;
  progress?: number;
  tasks_statistics?: {
    total: number;
    pending: number;
    in_progress: number;
    in_review: number;
    completed: number;
    completion_rate: number;
    pending_percentage: number;
    in_progress_percentage: number;
    in_review_percentage: number;
    completed_percentage: number;
  };
  files_count?: number;
  tasks_total?: number | null;
  tasks_completed?: number | null;
  teams?: Team[] | string;
  members?: Array<{ id: number; name: string; avatar_url?: string | null; role?: string }>;
  created_at?: string;
  updated_at?: string;
}

export interface Task {
  id: number;
  name: string;
  title?: string;
  description?: string | null;
  comments_count?: number;
  project_id: number;
  team_id?: number | null;
  assigned_to?: number | null;
  priority: 'Low' | 'Medium' | 'High' | 'Critical' | 'low' | 'medium' | 'high' | 'critical';
  status: 'Pending' | 'In Progress' | 'In Review' | 'Completed' | 'pending' | 'in_progress' | 'in_review' | 'completed';
  status_label?: string;
  due_date?: string | null;
  overdue?: boolean;
  project?: { id: number; name: string };
  assignee?: { id: number; name: string; avatar_url?: string | null };
  team?: { id: number; name: string };
  created_at?: string;
  updated_at?: string;
}

export interface KanbanBoardData {
  pending: Task[];
  in_progress: Task[];
  in_review: Task[];
  completed: Task[];
}

export interface MeetingAttendee {
  id: number;
  name: string;
  avatar_url?: string | null;
  pivot?: {
    attended?: boolean | string;
    status?: string;
  };
}

export interface MeetingSummary {
  id?: number;
  meeting_id?: number;
  summary: string;
  decisions_made: string[];
  action_items?: Array<{
    title: string;
    task_name?: string;
    description?: string;
    assigned_to?: string;
    priority?: string;
    due_date?: string;
  }>;
  created_at?: string;
}

export interface Meeting {
  id: number;
  project_id: number;
  title: string;
  description?: string | null;
  meeting_date: string;
  date?: string;
  start_time: string;
  end_time: string;
  meeting_link?: string | null;
  creator?: { id: number; name: string; avatar_url?: string | null };
  project?: { id: number; name: string };
  participants?: MeetingAttendee[];
  summary?: MeetingSummary | null;
  created_at?: string;
}

export interface ProjectFile {
  id: number;
  project_id?: number | null;
  task_id?: number | null;
  name: string;
  file_name?: string;
  mime_type: string;
  file_size?: number;
  file_size_formatted?: string;
  download_url?: string;
  uploaded_by?: { id: number; name: string };
  project?: { id: number; name: string };
  created_at?: string;
}

export interface ProjectMessage {
  id: number;
  project_id: number;
  user_id: number;
  parent_id?: number | null;
  message: string;
  is_edited?: boolean;
  user?: { id: number; name: string; avatar_url?: string | null; job_title?: string };
  mentions?: User[];
  file_attachment?: ProjectFile | null;
  replies?: ProjectMessage[];
  created_at?: string;
  updated_at?: string;
}

export interface AppNotification {
  id: string | number;
  type?: string;
  title?: string;
  message?: string;
  read_at?: string | null;
  created_at?: string;
  data?: {
    title?: string;
    message?: string;
    action_url?: string;
    project_id?: number;
    task_id?: number;
  };
}

export interface DashboardData {
  overview: {
    projects: {
      total: number;
      active: number;
      completed: number;
      average_progress: number;
    };
    tasks: {
      total: number;
      pending: number;
      in_progress: number;
      in_review: number;
      completed: number;
      pending_percentage: number;
      in_progress_percentage: number;
      in_review_percentage: number;
      completed_percentage: number;
      overdue: number;
      assigned_to_me: number;
      completion_rate: number;
      by_priority: {
        low: number;
        medium: number;
        high: number;
        critical: number;
      };
    };
    meetings: {
      upcoming_count: number;
    };
    teams: {
      total: number;
    };
  };
  project_overview: {
    period: string;
    year: number;
    group_by: string;
    data: Array<{
      label: string;
      month: string;
      month_number: number;
      year: number;
      is_future: boolean;
      projects: number;
      created_tasks: number;
      completed_tasks: number;
    }>;
  };
  active_projects: {
    items: Array<{
      id: number;
      name: string;
      progress: number;
      tasks_total?: number | null;
      tasks_completed?: number | null;
    }>;
    pagination?: { current_page: number; per_page: number; total: number };
  };
  tasks: {
    items: Task[];
    pagination?: { current_page: number; per_page: number; total: number };
  };
  teams: {
    items: Team[];
    pagination?: { current_page: number; per_page: number; total: number };
  };
  upcoming_meetings: {
    items: Meeting[];
  };
  recent_files: {
    items: ProjectFile[];
    pagination?: { current_page: number; per_page: number; total: number };
  };
  recent_activity: {
    items: Array<{
      id: number;
      category: string;
      action: string;
      description: string;
      user?: { id: number; name: string; avatar_url?: string | null };
      created_at: string;
    }>;
    pagination?: { current_page: number; per_page: number; total: number };
  };
}

export interface AISettingItem {
  id: number;
  key: string;
  value: any;
  type: string;
  description: string;
  updated_by?: { id: number; name: string };
  updated_at?: string;
}

export interface AuditLog {
  id: number;
  user_id?: number | null;
  user?: { id: number; name: string; avatar_url?: string | null };
  category: string;
  action: string;
  description: string;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at: string;
}
