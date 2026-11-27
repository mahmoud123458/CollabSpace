import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../services/api';
import type { Project, Team } from '../../types';
import { APP_ROUTES } from '../../appRouteModel';
import { responseList, mergeProjectDates } from './projectDetailsModel';
import { getProjectProgress, PROJECT_WORKSPACE_TABS, ProjectWorkspaceTab } from './projectWorkspaceModel';
import { ProjectOverviewTab } from './ProjectOverviewTab';
import { ProjectTasksTab } from './ProjectTasksTab';
import { ProjectTeamsTab } from './ProjectTeamsTab';
import { ProjectFilesTab } from './ProjectFilesTab';

function requestError(reason: unknown, fallback: string): string {
  return reason instanceof Error ? reason.message : fallback;
}

export const ProjectDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [projectError, setProjectError] = useState<string | null>(null);
  const [teamsError, setTeamsError] = useState<string | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ProjectWorkspaceTab>('overview');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    let active = true;
    if (!id) {
      setProject(null);
      setProjectError('Project ID is unavailable.');
      setTeams(null);
      setTeamsError(null);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setProject(null);
    setProjectError(null);
    setTeams(null);
    setTeamsError(null);
    setDateError(null);
    setActiveTab('overview');

    const loadProjectData = async () => {
      const [projectResult, teamResult] = await Promise.allSettled([
        api.getProjectOverview(id),
        api.getProjectTeams(id),
      ]);
      if (!active) return;

      if (projectResult.status === 'fulfilled') {
        const data = projectResult.value?.data;
        const projectData = data?.project ?? data;
        if (projectData && typeof projectData === 'object' && String(projectData.id) === String(id)) {
          setProject(projectData);
          if (!projectData.start_date || !projectData.deadline) {
            void api.getProjects({ per_page: 50 }).then(response => {
              if (!active) return;
              const projects = responseList<Project>(response?.data);
              const projectFromList = projects?.find(item => String(item.id) === String(id));
              if (projectFromList) {
                setProject(current => current ? mergeProjectDates(current, projectFromList) : current);
              } else {
                setDateError('Project dates are unavailable from the project list.');
              }
            }).catch(reason => {
              if (!active) return;
              setDateError(`Project dates are unavailable: ${requestError(reason, 'Failed to load project dates.')}`);
            });
          }
        } else {
          setProjectError('Project details are unavailable.');
        }
      } else {
        setProjectError(requestError(projectResult.reason, 'Failed to load project details.'));
      }

      if (teamResult.status === 'fulfilled') {
        const teamList = responseList<Team>(teamResult.value?.data);
        setTeams(teamList);
        if (teamList === null) setTeamsError('Project teams are unavailable.');
      } else {
        setTeams(null);
        setTeamsError(requestError(teamResult.reason, 'Failed to load project teams.'));
      }
      setLoading(false);
    };

    void loadProjectData();
    return () => {
      active = false;
    };
  }, [id]);

  const currentProject = project && String(project.id) === String(id) ? project : null;
  const currentTeams = currentProject ? teams : null;
  const currentProjectError = currentProject ? null : projectError;
  const pageLoading = loading || (!currentProject && !currentProjectError);
  const projectName = currentProject?.title || currentProject?.name || 'Project details';
  const progress = currentProject ? getProjectProgress(currentProject) : null;

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = index;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % PROJECT_WORKSPACE_TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + PROJECT_WORKSPACE_TABS.length) % PROJECT_WORKSPACE_TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = PROJECT_WORKSPACE_TABS.length - 1;
    else return;
    event.preventDefault();
    const nextTab = PROJECT_WORKSPACE_TABS[nextIndex];
    setActiveTab(nextTab.id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="space-y-5 pb-12 font-sans">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Link to={APP_ROUTES.projects} className="hover:text-black">Projects</Link>
        <ChevronRight size={13} className="text-slate-400" />
        <span className="font-semibold text-slate-900">{projectName}</span>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{projectName}</h1>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            {progress === null ? currentProject?.status || 'Project' : `${Math.round(progress)}% Completed`}
          </span>
        </div>
        <div className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 sm:w-64">
          <div className="text-xs font-medium text-slate-700">Due Date</div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-blue-600" style={{ width: `${progress ?? 0}%` }} />
          </div>
          <div className="mt-1 flex justify-between gap-3 text-[10px] text-slate-500">
            <span>Start Date: {currentProject?.start_date || '—'}</span>
            <span>Deadline: {currentProject?.deadline || '—'}</span>
          </div>
        </div>
      </div>

      <div role="tablist" aria-label="Project sections" className="flex gap-2 overflow-x-auto border-b border-slate-200">
        {PROJECT_WORKSPACE_TABS.map((tab, index) => (
          <button
            key={tab.id}
            ref={element => { tabRefs.current[index] = element; }}
            id={`project-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`project-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={event => handleTabKeyDown(event, index)}
            className={`shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition ${
              activeTab === tab.id
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {PROJECT_WORKSPACE_TABS.map(tab => (
        <section
          key={tab.id}
          id={`project-panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`project-tab-${tab.id}`}
          tabIndex={0}
          hidden={activeTab !== tab.id}
        >
          {activeTab === tab.id && (pageLoading ? (
            <p role="status" className="py-8 text-center text-sm text-slate-500">Loading project details...</p>
          ) : currentProjectError ? (
            <div className="space-y-4">
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                {currentProjectError}
              </p>
              <Link to={APP_ROUTES.projects} className="text-sm font-semibold text-blue-600 hover:underline">
                Back to projects
              </Link>
            </div>
          ) : currentProject && tab.id === 'overview' ? (
            <ProjectOverviewTab
              project={currentProject}
              teams={currentTeams}
              teamsError={currentProject ? teamsError : null}
              dateError={dateError}
            />
          ) : currentProject && tab.id === 'tasks' ? (
            <ProjectTasksTab projectId={currentProject.id} />
          ) : currentProject && tab.id === 'teams' ? (
            <ProjectTeamsTab teams={currentTeams} error={teamsError} />
          ) : currentProject && tab.id === 'files' ? (
            <ProjectFilesTab projectId={currentProject.id} />
          ) : (
            <p className="py-8 text-center text-sm text-slate-500">
              {tab.id === 'tasks' ? 'Project tasks will appear here.' : tab.id === 'teams' ? 'Project teams will appear here.' : 'Project files will appear here.'}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
};
