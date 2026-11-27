import React, { useEffect, useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { ChevronRight, CheckCircle2, Download, FileText } from 'lucide-react';
import { api } from '../../services/api';
import type { Project, ProjectFile, Task, Team } from '../../types';
import { useToast } from '../../components/ui/Toast';
import { mergeProjectDates, responseList } from './projectDetailsModel';
import { downloadFile } from '../../utils/fileDownload';

function requestError(reason: unknown, fallback: string): string {
  return reason instanceof Error ? reason.message : fallback;
}

export const ProjectDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [files, setFiles] = useState<ProjectFile[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [downloadingFileId, setDownloadingFileId] = useState<number | string | null>(null);

  useEffect(() => {
    let active = true;
    if (!id) {
      setLoadErrors(['Project ID is unavailable.']);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setProject(null);
    setTasks(null);
    setTeams(null);
    setFiles(null);
    setLoadErrors([]);

    const loadProjectData = async () => {
      const results = await Promise.allSettled([
        api.getProjectOverview(id),
        api.getTasks({ project_id: id, per_page: 50 }),
        api.getProjectTeams(id),
        api.getFiles({ project_id: id, per_page: 50 }),
      ]);
      if (!active) return;

      const [projectResult, taskResult, teamResult, fileResult] = results;
      const errors: string[] = [];

      if (projectResult.status === 'fulfilled') {
        const data = projectResult.value?.data;
        const projectData = data?.project ?? data;
        if (projectData && typeof projectData === 'object' && projectData.id != null) {
          setProject(projectData);
          if (!projectData.start_date || !projectData.deadline) {
            void api.getProjects({ per_page: 50 }).then(response => {
              if (!active) return;
              const projects = responseList<Project>(response?.data);
              const projectFromList = projects?.find(item => String(item.id) === String(id));
              if (projectFromList) {
                setProject(current => current
                  ? mergeProjectDates(current, projectFromList)
                  : current);
              } else {
                setLoadErrors(current => [...current, 'Project dates are unavailable from the project list.']);
              }
            }).catch(reason => {
              if (!active) return;
              setLoadErrors(current => [
                ...current,
                `Project dates are unavailable: ${requestError(reason, 'Failed to load project dates.')}`,
              ]);
            });
          }
        } else {
          errors.push('Project details are unavailable.');
        }
      } else {
        errors.push(requestError(projectResult.reason, 'Failed to load project details.'));
      }

      if (taskResult.status === 'fulfilled') {
        const taskList = responseList<Task>(taskResult.value?.data);
        setTasks(taskList);
        if (taskList === null) errors.push('Project tasks are unavailable.');
      } else {
        setTasks(null);
        errors.push(requestError(taskResult.reason, 'Failed to load project tasks.'));
      }

      if (teamResult.status === 'fulfilled') {
        const teamList = responseList<Team>(teamResult.value?.data);
        setTeams(teamList);
        if (teamList === null) errors.push('Project teams are unavailable.');
      } else {
        setTeams(null);
        errors.push(requestError(teamResult.reason, 'Failed to load project teams.'));
      }

      if (fileResult.status === 'fulfilled') {
        const fileList = responseList<ProjectFile>(fileResult.value?.data);
        setFiles(fileList);
        if (fileList === null) errors.push('Project files are unavailable.');
      } else {
        setFiles(null);
        errors.push(requestError(fileResult.reason, 'Failed to load project files.'));
      }

      setLoadErrors(errors);
      errors.forEach(message => toast(message, 'error'));
      setLoading(false);
    };

    void loadProjectData();
    return () => {
      active = false;
    };
  }, [id, toast]);

  const handleFileDownload = async (file: ProjectFile) => {
    setDownloadingFileId(file.id);
    try {
      await downloadFile(file.id, file.file_name || file.name || 'download');
    } catch (error: unknown) {
      toast(requestError(error, 'Failed to download file.'), 'error');
    } finally {
      setDownloadingFileId(null);
    }
  };

  const taskStats = project?.tasks_statistics;
  const totalTasks = taskStats?.total ?? project?.tasks_total ?? null;
  const completedTasks = taskStats?.completed ?? project?.tasks_completed ?? null;
  const activeTasks = taskStats?.in_progress ?? null;
  const rawProgress = project?.progress_percentage ?? project?.progress ?? (
    totalTasks !== null && totalTasks > 0 && completedTasks !== null
      ? (completedTasks / totalTasks) * 100
      : null
  );
  const progress = rawProgress === null ? null : Math.max(0, Math.min(100, rawProgress));
  const projectName = project?.title || project?.name || 'Project details';

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading project details...</div>;
  }

  if (!project) {
    return (
      <div className="space-y-4">
        <NavLink to="/projects" className="text-sm text-brand-600 hover:underline">Back to projects</NavLink>
        <p role="alert" className="p-8 text-center text-sm text-rose-600">
          {loadErrors[0] || 'Project details are unavailable.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 font-sans">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <NavLink to="/projects" className="hover:text-black">Projects</NavLink>
        <ChevronRight size={13} className="text-slate-400" />
        <span className="text-slate-900 font-semibold">{projectName}</span>
      </div>

      {loadErrors.length > 0 && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {loadErrors.join(' ')}
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{projectName}</h1>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            {project.status || '—'}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-600">
            {project.priority || '—'}
          </span>
        </div>
        <div className="grid w-full grid-cols-2 gap-3 text-xs sm:w-auto">
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">Start date</span>
            <span className="mt-1 block font-medium text-slate-700">{project.start_date || '—'}</span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">Deadline</span>
            <span className="mt-1 block font-medium text-slate-700">{project.deadline || '—'}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-bold text-sm text-slate-900 mb-4">Project Progress</h2>
          <div className="flex items-center gap-4">
            {progress === null ? (
              <span className="text-3xl font-black text-slate-500">—</span>
            ) : (
              <>
                <span className="text-3xl font-black text-slate-900">{Math.round(progress)}%</span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-[#0062FF]" style={{ width: `${progress}%` }} />
                </div>
              </>
            )}
          </div>
          <div className="grid grid-cols-3 gap-3 mt-6 border-t border-slate-100 pt-5">
            <Metric label="Total tasks" value={totalTasks} />
            <Metric label="Completed" value={completedTasks} />
            <Metric label="In progress" value={activeTasks} />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-bold text-sm text-slate-900 mb-4">Project Tasks</h2>
          {tasks === null ? (
            <p className="text-sm text-slate-500">Tasks are unavailable.</p>
          ) : tasks.length ? (
            <div className="space-y-3">
              {tasks.slice(0, 6).map(task => (
                <div key={task.id} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{task.title || task.name}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{task.assignee?.name || 'Unassigned'}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[11px] font-semibold text-slate-600">{task.status_label || task.status}</p>
                    <p className="text-[10px] text-slate-400">{task.due_date || '—'}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No tasks for this project.</p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-sm text-slate-900">Project Files</h2>
            <NavLink to="/profile?tab=files" className="text-[11px] font-semibold text-slate-500 hover:text-black">
              View All
            </NavLink>
          </div>
          {files === null ? (
            <p className="text-sm text-slate-500">Files are unavailable.</p>
          ) : files.length ? (
            <div className="space-y-3">
              {files.slice(0, 6).map(file => (
                <div key={file.id} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText size={16} className="text-slate-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{file.file_name || file.name}</p>
                      <p className="text-[10px] text-slate-400">{file.file_size_formatted || 'Size unavailable'}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleFileDownload(file)}
                    disabled={downloadingFileId === file.id}
                    aria-label={`Download ${file.file_name || file.name}`}
                    className="p-2 text-slate-400 hover:text-black disabled:opacity-50"
                  >
                    <Download size={15} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No files for this project.</p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-bold text-sm text-slate-900 mb-4">Project Teams</h2>
          {teams === null ? (
            <p className="text-sm text-slate-500">Teams are unavailable.</p>
          ) : teams.length ? (
            <div className="space-y-4">
              {teams.map(team => (
                <div key={team.id} className="border-b border-slate-100 pb-4 last:border-0">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-xs font-bold text-slate-900">{team.name}</h3>
                    <span className="text-[10px] text-slate-500">
                      {team.members_count ?? team.members?.length ?? '—'} members
                    </span>
                  </div>
                  {team.members?.length ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {team.members.slice(0, 6).map(member => (
                        <span key={member.id} className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] text-slate-600">
                          {member.name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-[10px] text-slate-400">No team member details available.</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No teams assigned to this project.</p>
          )}
        </section>
      </div>
    </div>
  );
};

const Metric: React.FC<{ label: string; value: number | null }> = ({ label, value }) => (
  <div className="text-center">
    <span className="block text-lg font-extrabold text-slate-900">{value ?? '—'}</span>
    <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5 justify-center">
      <CheckCircle2 className="w-3 h-3" /> {label}
    </span>
  </div>
);
