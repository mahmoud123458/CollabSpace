import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  CalendarDays,
  Camera,
  Download,
  FileText,
  Mail,
  Phone,
  Trash2,
  User,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '../../appRouteModel';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import { api } from '../../services/api';
import type { ProjectFile, Task } from '../../types';
import { downloadFile } from '../../utils/fileDownload';
import { getProfileFiles, getProfileTasks } from './profilePageModel';

type ProfileView = 'overview' | 'tasks' | 'files' | 'settings';
type CollectionState = 'idle' | 'loading' | 'ready' | 'error';

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim() ? error.message : fallback;
}

function getJoinedDate(value: string | undefined): string {
  if (!value) return 'Not provided';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Not provided'
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

export const ProfilePage: React.FC = () => {
  const { user, refreshProfile, updateUserLocally } = useAuth();
  const { success, error } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const isSettingsPage = location.pathname === APP_ROUTES.profileSettings;
  const requestedTab = new URLSearchParams(location.search).get('tab');
  const activeView: ProfileView = isSettingsPage
    ? 'settings'
    : requestedTab === 'tasks' || requestedTab === 'files'
      ? requestedTab
      : 'overview';

  const [name, setName] = useState(user?.name ?? '');
  const [jobTitle, setJobTitle] = useState(user?.job_title ?? '');
  const [years, setYears] = useState(String(user?.years_of_experience ?? ''));
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(user?.avatar_url ?? null);
  const [saving, setSaving] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [tasksState, setTasksState] = useState<CollectionState>('idle');
  const [filesState, setFilesState] = useState<CollectionState>('idle');
  const [tasksError, setTasksError] = useState('');
  const [filesError, setFilesError] = useState('');
  const [downloadingFileId, setDownloadingFileId] = useState<number | string | null>(null);
  const avatarPreviewUrl = useRef<string | null>(null);

  useEffect(() => {
    setName(user?.name ?? '');
    setJobTitle(user?.job_title ?? '');
    setYears(String(user?.years_of_experience ?? ''));
    setPhone(user?.phone ?? '');
    if (!avatarPreviewUrl.current) setAvatarPreview(user?.avatar_url ?? null);
  }, [user]);

  useEffect(() => () => {
    if (avatarPreviewUrl.current) URL.revokeObjectURL(avatarPreviewUrl.current);
  }, []);

  useEffect(() => {
    if (activeView !== 'tasks') return;
    let active = true;
    setTasksState('loading');
    setTasksError('');
    void api.getUserTasks()
      .then(response => getProfileTasks(response))
      .then(nextTasks => {
        if (!active) return;
        setTasks(nextTasks);
        setTasksState('ready');
      })
      .catch(requestError => {
        if (!active) return;
        setTasksError(getErrorMessage(requestError, 'Failed to load your tasks.'));
        setTasksState('error');
      });
    return () => {
      active = false;
    };
  }, [activeView]);

  useEffect(() => {
    if (activeView !== 'files') return;
    let active = true;
    setFilesState('loading');
    setFilesError('');
    void api.getUserFiles()
      .then(response => getProfileFiles(response))
      .then(nextFiles => {
        if (!active) return;
        setFiles(nextFiles);
        setFilesState('ready');
      })
      .catch(requestError => {
        if (!active) return;
        setFilesError(getErrorMessage(requestError, 'Failed to load your files.'));
        setFilesState('error');
      });
    return () => {
      active = false;
    };
  }, [activeView]);

  const navigateToView = (view: Exclude<ProfileView, 'settings'>) => {
    navigate(view === 'overview' ? APP_ROUTES.profile : `${APP_ROUTES.profile}?tab=${view}`);
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (avatarPreviewUrl.current) URL.revokeObjectURL(avatarPreviewUrl.current);
    const previewUrl = URL.createObjectURL(file);
    avatarPreviewUrl.current = previewUrl;
    setAvatarFile(file);
    setAvatarPreview(previewUrl);
  };

  const handleSaveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('job_title', jobTitle);
      formData.append('years_of_experience', years);
      formData.append('phone', phone);
      if (avatarFile) formData.append('avatar', avatarFile);
      await api.updateProfile(formData);
      if (avatarPreviewUrl.current) URL.revokeObjectURL(avatarPreviewUrl.current);
      avatarPreviewUrl.current = null;
      setAvatarFile(null);
      setAvatarPreview(user?.avatar_url ?? null);
      success('Profile updated successfully.');
      void refreshProfile();
    } catch (requestError: unknown) {
      error(getErrorMessage(requestError, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setRemovingAvatar(true);
    try {
      await api.removeAvatar();
      if (avatarPreviewUrl.current) URL.revokeObjectURL(avatarPreviewUrl.current);
      avatarPreviewUrl.current = null;
      setAvatarFile(null);
      setAvatarPreview(null);
      updateUserLocally({ avatar_url: null });
      success('Profile photo removed.');
    } catch (requestError: unknown) {
      error(getErrorMessage(requestError, 'Failed to remove profile photo.'));
    } finally {
      setRemovingAvatar(false);
    }
  };

  const handleFileDownload = async (file: ProjectFile) => {
    setDownloadingFileId(file.id);
    try {
      await downloadFile(file.id, file.name || file.file_name || 'download');
    } catch (downloadError: unknown) {
      error(getErrorMessage(downloadError, 'Failed to download file.'));
    } finally {
      setDownloadingFileId(null);
    }
  };

  const availability = user?.available_status;
  const joinedDate = getJoinedDate(user?.created_at);

  if (activeView === 'settings') {
    return (
      <div className="mx-auto max-w-4xl space-y-6 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Profile Settings</h1>
            <p className="mt-1 text-sm text-slate-500">Update your personal details and profile photo.</p>
          </div>
          <Link
            to={APP_ROUTES.profile}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to profile
          </Link>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div className="relative">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-xl font-bold text-slate-600 ring-4 ring-blue-50">
                {avatarPreview
                  ? <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
                  : user?.name?.charAt(0) || <User size={28} aria-hidden="true" />}
              </div>
              <label className="absolute bottom-0 right-0 cursor-pointer rounded-full bg-blue-600 p-2 text-white shadow-sm transition hover:bg-blue-700">
                <Camera size={15} aria-hidden="true" />
                <span className="sr-only">Upload profile photo</span>
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="sr-only" />
              </label>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Profile photo</p>
              <p className="mt-1 text-xs text-slate-500">JPG, PNG, or WEBP.</p>
              {avatarPreview && (
                <button
                  type="button"
                  disabled={removingAvatar}
                  onClick={() => void handleRemoveAvatar()}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 disabled:opacity-50"
                >
                  <Trash2 size={13} aria-hidden="true" />
                  {removingAvatar ? 'Removing...' : 'Remove photo'}
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-full-name" className="mb-1.5 block text-sm font-medium text-slate-700">Full Name</label>
              <input
                id="profile-full-name"
                value={name}
                onChange={event => setName(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label htmlFor="profile-email" className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
              <input
                id="profile-email"
                type="email"
                value={user?.email ?? ''}
                readOnly
                aria-readonly="true"
                className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>
            <div>
              <label htmlFor="profile-job-title" className="mb-1.5 block text-sm font-medium text-slate-700">Job Title</label>
              <input
                id="profile-job-title"
                value={jobTitle}
                onChange={event => setJobTitle(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label htmlFor="profile-years" className="mb-1.5 block text-sm font-medium text-slate-700">Years of Experience</label>
              <input
                id="profile-years"
                type="number"
                min="0"
                value={years}
                onChange={event => setYears(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label htmlFor="profile-phone" className="mb-1.5 block text-sm font-medium text-slate-700">Phone Number</label>
              <input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={event => setPhone(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-5">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Profile</h1>
          <p className="mt-1 text-sm text-slate-500">Your profile, assigned tasks, and files.</p>
        </div>
        <Link
          to={APP_ROUTES.profileSettings}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Edit Profile
        </Link>
      </header>

      <nav aria-label="Profile sections" className="flex gap-2 overflow-x-auto border-b border-slate-200">
        {([
          ['overview', 'Overview'],
          ['tasks', 'Tasks'],
          ['files', 'Files'],
        ] as const).map(([view, label]) => (
          <button
            key={view}
            type="button"
            aria-pressed={activeView === view}
            onClick={() => navigateToView(view)}
            className={`shrink-0 border-b-2 px-4 py-3 text-sm font-semibold transition ${
              activeView === view
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {activeView === 'overview' && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-50 text-2xl font-bold text-blue-700">
                {user?.avatar_url
                  ? <img src={user.avatar_url} alt="" className="h-full w-full object-cover" />
                  : user?.name?.charAt(0) || <User size={30} aria-hidden="true" />}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-xl font-bold text-slate-900">{user?.name || 'Name not provided'}</h2>
                <p className="mt-1 text-sm text-slate-500">{user?.job_title || 'Job title not provided'}</p>
                {availability && (
                  <span className="mt-3 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold capitalize text-emerald-700">
                    {availability}
                  </span>
                )}
              </div>
            </div>
            <div className="mt-7 border-t border-slate-100 pt-5">
              <h3 className="text-sm font-semibold text-slate-900">About</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                {user?.about || 'No bio provided.'}
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-sm font-semibold text-slate-900">Personal details</h2>
            <dl className="mt-4 space-y-4">
              <div className="flex items-start gap-3">
                <Mail size={17} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500">Email</dt>
                  <dd className="mt-0.5 break-all text-sm font-medium text-slate-800">{user?.email || 'Not provided'}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone size={17} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-slate-500">Phone</dt>
                  <dd className="mt-0.5 text-sm font-medium text-slate-800">{user?.phone || 'Not provided'}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Briefcase size={17} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-slate-500">Experience</dt>
                  <dd className="mt-0.5 text-sm font-medium text-slate-800">
                    {user?.years_of_experience == null ? 'Not provided' : `${user.years_of_experience} years`}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CalendarDays size={17} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-slate-500">Joined</dt>
                  <dd className="mt-0.5 text-sm font-medium text-slate-800">{joinedDate}</dd>
                </div>
              </div>
            </dl>
          </section>
        </div>
      )}

      {activeView === 'tasks' && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 className="font-semibold text-slate-900">My Tasks</h2>
          </div>
          {tasksState === 'loading' && <p className="p-6 text-sm text-slate-500">Loading tasks...</p>}
          {tasksState === 'error' && <p role="alert" className="p-6 text-sm text-rose-600">{tasksError}</p>}
          {tasksState === 'ready' && tasks.length === 0 && (
            <p className="p-6 text-sm text-slate-500">No tasks assigned to you.</p>
          )}
          {tasksState === 'ready' && tasks.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {tasks.map(task => (
                <li key={task.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-slate-900">{task.title || task.name}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {task.project?.name || 'Project not provided'}
                      {task.due_date ? ` · Due ${task.due_date}` : ''}
                    </p>
                  </div>
                  <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-600">
                    {task.status_label || task.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {activeView === 'files' && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 className="font-semibold text-slate-900">My Files</h2>
          </div>
          {filesState === 'loading' && <p className="p-6 text-sm text-slate-500">Loading files...</p>}
          {filesState === 'error' && <p role="alert" className="p-6 text-sm text-rose-600">{filesError}</p>}
          {filesState === 'ready' && files.length === 0 && (
            <p className="p-6 text-sm text-slate-500">No files available.</p>
          )}
          {filesState === 'ready' && files.length > 0 && (
            <ul className="divide-y divide-slate-100">
              {files.map(file => {
                const fileName = file.name || file.file_name || 'File';
                return (
                  <li key={file.id} className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <FileText size={18} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-slate-900">{fileName}</h3>
                        <p className="mt-1 text-xs text-slate-500">{file.file_size_formatted || 'File'}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleFileDownload(file)}
                      disabled={downloadingFileId === file.id}
                      aria-label={`Download ${fileName}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-blue-600 disabled:opacity-50"
                    >
                      <Download size={17} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
};
