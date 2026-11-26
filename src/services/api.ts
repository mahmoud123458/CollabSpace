const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://collabspace.huma-volve.com/api/v1';

class ApiService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  private getToken(): string | null {
    return localStorage.getItem('collabspace_token');
  }

  setToken(token: string) {
    localStorage.setItem('collabspace_token', token);
  }

  clearToken() {
    localStorage.removeItem('collabspace_token');
  }

  private async request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      ...(options.headers as Record<string, string> || {}),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${this.baseUrl}${cleanEndpoint}`;

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (response.status === 401) {
        // Token expired or invalid
        if (token && !endpoint.includes('/auth/login')) {
          this.clearToken();
          window.dispatchEvent(new CustomEvent('auth:unauthorized'));
        }
      }

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const errorMsg = data?.message || (data?.errors ? Object.values(data.errors).flat().join(', ') : 'An unexpected error occurred');
        const err = new Error(errorMsg);
        (err as any).status = response.status;
        (err as any).data = data;
        throw err;
      }

      return data;
    } catch (error: any) {
      console.error(`API Error on [${options.method || 'GET'}] ${endpoint}:`, error);
      throw error;
    }
  }

  // --- Auth Endpoints ---
  async login(credentials: { email: string; password: string; remember?: boolean }) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  async register(payload: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    job_title?: string;
    years_of_experience?: number;
    phone?: string;
  }) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async forgotPassword(email: string) {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async verifyResetOtp(email: string, otp: string) {
    return this.request('/auth/verify-reset-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    });
  }

  async resetPassword(payload: { email: string; otp: string; password: string; password_confirmation: string }) {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async logout() {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } finally {
      this.clearToken();
    }
  }

  async getMe() {
    return this.request('/auth/me');
  }

  // --- Social Auth Endpoints ---
  async getSocialRedirect(provider: 'google' | 'facebook' | 'linkedin' = 'google') {
    return this.request<{ success: boolean; message?: string; data: { provider: string; authorization_url: string } }>(
      `/auth/social/${provider}/redirect`
    );
  }

  async socialCallback(provider: 'google' | 'facebook' | 'linkedin' = 'google', payload: { token?: string; code?: string }) {
    return this.request(`/auth/social/${provider}/callback`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // --- Profile Endpoints ---
  async updateProfile(formData: FormData) {
    return this.request('/auth/profile', {
      method: 'POST',
      body: formData,
    });
  }

  async removeAvatar() {
    return this.request('/auth/profile/avatar', { method: 'DELETE' });
  }

  async changePassword(passwords: { current_password: string; password: string; password_confirmation: string }) {
    return this.request('/auth/password', {
      method: 'PUT',
      body: JSON.stringify(passwords),
    });
  }

  async getUserTasks() {
    return this.request('/auth/profile/tasks');
  }

  async getUserFiles() {
    return this.request('/auth/profile/files');
  }

  // --- Dashboard ---
  async getDashboard() {
    return this.request('/dashboard');
  }

  // --- Teams ---
  async getTeamRoles() {
    return this.request('/team-roles');
  }

  async getTeams(params: { page?: number; per_page?: number; search?: string } = {}) {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.per_page) query.append('per_page', params.per_page.toString());
    if (params.search) query.append('search', params.search);
    return this.request(`/teams?${query.toString()}`);
  }

  async getTeamDetails(teamId: number | string) {
    return this.request(`/teams/${teamId}`);
  }

  async createTeam(data: { name: string; description?: string; members?: Array<{ user_id: number; role_in_team?: string }> }) {
    return this.request('/teams', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTeam(teamId: number | string, data: { name?: string; description?: string }) {
    return this.request(`/teams/${teamId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async assignTeamMembers(teamId: number | string, members: Array<{ user_id: number; role_in_team?: string }>) {
    return this.request(`/teams/${teamId}/members`, {
      method: 'POST',
      body: JSON.stringify({ members }),
    });
  }

  async removeTeamMember(teamId: number | string, userId: number | string) {
    return this.request(`/teams/${teamId}/members/${userId}`, { method: 'DELETE' });
  }

  async deleteTeam(teamId: number | string) {
    return this.request(`/teams/${teamId}`, { method: 'DELETE' });
  }

  // --- Projects ---
  async getProjects(params: { page?: number; per_page?: number; search?: string; status?: string; priority?: string; sort?: string } = {}) {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.per_page) query.append('per_page', params.per_page.toString());
    if (params.search) query.append('search', params.search);
    if (params.status) query.append('status', params.status);
    if (params.priority) query.append('priority', params.priority);
    if (params.sort) query.append('sort', params.sort);
    return this.request(`/projects?${query.toString()}`);
  }

  async getProjectOverview(projectId: number | string) {
    return this.request(`/projects/${projectId}/overview`);
  }

  async getProjectTeams(projectId: number | string) {
    return this.request(`/projects/${projectId}/teams`);
  }

  async createProject(data: {
    name: string;
    description?: string;
    start_date?: string;
    deadline?: string;
    priority: string;
    status?: string;
    teams?: number[];
    members?: Array<{ user_id: number; role: string }>;
  }) {
    return this.request('/projects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateProject(projectId: number | string, data: Partial<{
    name: string;
    description: string;
    start_date: string;
    deadline: string;
    priority: string;
    status: string;
  }>) {
    return this.request(`/projects/${projectId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async assignTeamsToProject(projectId: number | string, team_ids: number[]) {
    return this.request(`/projects/${projectId}/teams`, {
      method: 'POST',
      body: JSON.stringify({ team_ids }),
    });
  }

  async removeTeamFromProject(projectId: number | string, teamId: number | string) {
    return this.request(`/projects/${projectId}/teams/${teamId}`, { method: 'DELETE' });
  }

  async deleteProject(projectId: number | string) {
    return this.request(`/projects/${projectId}`, { method: 'DELETE' });
  }

  // --- Tasks & Kanban ---
  async getTasks(params: {
    project_id?: number | string;
    status?: string;
    priority?: string;
    assigned_to?: number;
    due_date?: string;
    overdue?: number;
    page?: number;
    per_page?: number;
  } = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.append(k, v.toString());
    });
    return this.request(`/tasks?${query.toString()}`);
  }

  async getKanbanBoard(projectId: number | string) {
    return this.request(`/projects/${projectId}/tasks/kanban`);
  }

  async createTask(data: {
    name: string;
    description?: string;
    project_id: number;
    team_id?: number | null;
    assigned_to?: number | null;
    priority: string;
    status?: string;
    due_date?: string | null;
  }) {
    return this.request('/tasks', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getTaskDetails(taskId: number | string) {
    return this.request(`/tasks/${taskId}`);
  }

  async updateTask(taskId: number | string, data: any) {
    return this.request(`/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async updateTaskStatus(taskId: number | string, status: string) {
    return this.request(`/tasks/${taskId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async assignTask(taskId: number | string, assigned_to: number, team_id?: number) {
    return this.request(`/tasks/${taskId}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ assigned_to, team_id }),
    });
  }

  async deleteTask(taskId: number | string) {
    return this.request(`/tasks/${taskId}`, { method: 'DELETE' });
  }

  // --- Meetings & AI Summaries ---
  async getMeetings(params: { project_id?: number | string; time_filter?: 'upcoming' | 'past' | 'today'; per_page?: number } = {}) {
    const query = new URLSearchParams();
    if (params.project_id) query.append('project_id', params.project_id.toString());
    if (params.time_filter) query.append('time_filter', params.time_filter);
    if (params.per_page) query.append('per_page', params.per_page.toString());
    return this.request(`/meetings?${query.toString()}`);
  }

  async scheduleMeeting(data: {
    project_id: number;
    title: string;
    description?: string;
    meeting_date: string;
    start_time: string;
    end_time: string;
    meeting_link?: string;
    participants?: number[];
  }) {
    return this.request('/meetings', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getMeetingDetails(meetingId: number | string) {
    return this.request(`/meetings/${meetingId}`);
  }

  async updateMeeting(meetingId: number | string, data: any) {
    return this.request(`/meetings/${meetingId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async markMeetingAttendance(meetingId: number | string, attendance: Array<{ user_id: number; attended: boolean }>) {
    return this.request(`/meetings/${meetingId}/attendance`, {
      method: 'PATCH',
      body: JSON.stringify({ attendance }),
    });
  }

  async generateMeetingSummary(meetingId: number | string, transcript?: string) {
    return this.request(`/meetings/${meetingId}/summary/generate`, {
      method: 'POST',
      body: JSON.stringify({ transcript, notes: transcript }),
    });
  }

  async getMeetingSummary(meetingId: number | string) {
    return this.request(`/meetings/${meetingId}/summary`);
  }

  async updateMeetingSummary(meetingId: number | string, data: { summary: string; decisions_made: string[] }) {
    return this.request(`/meetings/${meetingId}/summary`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async convertSummaryToTasks(meetingId: number | string, data: { default_priority?: string; default_due_date?: string }) {
    return this.request(`/meetings/${meetingId}/summary/create-tasks`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteMeeting(meetingId: number | string) {
    return this.request(`/meetings/${meetingId}`, { method: 'DELETE' });
  }

  // --- Files ---
  async getFiles(params: { project_id?: number | string; task_id?: number | string; search?: string; per_page?: number } = {}) {
    const query = new URLSearchParams();
    if (params.project_id) query.append('project_id', params.project_id.toString());
    if (params.task_id) query.append('task_id', params.task_id.toString());
    if (params.search) query.append('search', params.search);
    if (params.per_page) query.append('per_page', params.per_page.toString());
    return this.request(`/files?${query.toString()}`);
  }

  async uploadFile(formData: FormData) {
    return this.request('/files', {
      method: 'POST',
      body: formData,
    });
  }

  async getFileDetails(fileId: number | string) {
    return this.request(`/files/${fileId}`);
  }

  getDownloadUrl(fileId: number | string) {
    return `${this.baseUrl}/files/${fileId}/download`;
  }

  async downloadFile(fileId: number | string): Promise<Blob> {
    const endpoint = `/files/${fileId}/download`;
    const token = this.getToken();
    try {
      const response = await fetch(this.getDownloadUrl(fileId), {
        headers: {
          Accept: 'application/octet-stream',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (response.status === 401 && token) {
        this.clearToken();
        window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      }

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        const errorMessage = data?.message
          || (data?.errors ? Object.values(data.errors).flat().join(', ') : 'An unexpected error occurred');
        throw new Error(errorMessage);
      }

      return await response.blob();
    } catch (error: unknown) {
      console.error(`API Error on [GET] ${endpoint}:`, error);
      throw error;
    }
  }

  async deleteFile(fileId: number | string) {
    return this.request(`/files/${fileId}`, { method: 'DELETE' });
  }

  // --- Project Chat Messages ---
  async getProjectMessages(projectId: number | string, per_page = 30) {
    return this.request(`/projects/${projectId}/messages?per_page=${per_page}`);
  }

  async sendMessage(projectId: number | string, data: {
    message: string;
    parent_id?: number | null;
    file_attachment_id?: number | null;
    mentions?: number[];
  }) {
    return this.request(`/projects/${projectId}/messages`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async editMessage(messageId: number | string, message: string) {
    return this.request(`/messages/${messageId}`, {
      method: 'PATCH',
      body: JSON.stringify({ message }),
    });
  }

  async deleteMessage(messageId: number | string) {
    return this.request(`/messages/${messageId}`, { method: 'DELETE' });
  }

  async markAllMessagesRead(projectId: number | string) {
    return this.request(`/projects/${projectId}/messages/mark-read`, { method: 'POST' });
  }

  async getUnreadMessagesCount(projectId: number | string) {
    return this.request(`/projects/${projectId}/messages/unread-count`);
  }

  // --- Notifications ---
  async getNotifications(params: { status?: 'unread'; per_page?: number } = {}) {
    const query = new URLSearchParams();
    if (params.status) query.append('status', params.status);
    if (params.per_page) query.append('per_page', params.per_page.toString());
    return this.request(`/notifications?${query.toString()}`);
  }

  async getUnreadNotificationsCount() {
    return this.request('/notifications/unread-count');
  }

  async markNotificationRead(notificationId: string | number) {
    return this.request(`/notifications/${notificationId}/read`, { method: 'PATCH' });
  }

  async markAllNotificationsRead() {
    return this.request('/notifications/mark-all-read', { method: 'POST' });
  }

  async deleteNotification(notificationId: string | number) {
    return this.request(`/notifications/${notificationId}`, { method: 'DELETE' });
  }

  // --- AI Assistant ---
  async askAI(prompt: string, projectId?: number) {
    const body: Record<string, any> = { query: prompt, prompt };
    if (projectId) body.project_id = projectId;
    return this.request('/ai/ask', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async getAISettings() {
    return this.request('/ai/settings');
  }

  async updateAISettings(settings: Array<{ key: string; value: any }>) {
    return this.request('/ai/settings', {
      method: 'PUT',
      body: JSON.stringify({ settings }),
    });
  }

  // --- Reports ---
  async getProjectReports() {
    return this.request('/reports/projects');
  }

  async getTaskReports() {
    return this.request('/reports/tasks');
  }

  async getTeamReports() {
    return this.request('/reports/teams');
  }

  async getPersonalProductivity() {
    return this.request('/reports/users');
  }

  async getMemberProductivity(userId: number | string) {
    return this.request(`/reports/users/${userId}`);
  }

  // --- Admin User Management ---
  async getUsers(params: { page?: number; per_page?: number } = {}) {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.per_page) query.append('per_page', params.per_page.toString());
    return this.request(`/users?${query.toString()}`);
  }

  async createUser(data: any) {
    return this.request('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getUserDetails(userId: number | string) {
    return this.request(`/users/${userId}`);
  }

  async updateUser(userId: number | string, data: any) {
    return this.request(`/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteUser(userId: number | string) {
    return this.request(`/users/${userId}`, { method: 'DELETE' });
  }

  // --- Audit Logs ---
  async getAuditLogs(params: { page?: number; per_page?: number } = {}) {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page.toString());
    if (params.per_page) query.append('per_page', params.per_page.toString());
    return this.request(`/audit-logs?${query.toString()}`);
  }
}

export const api = new ApiService();
