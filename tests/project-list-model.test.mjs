import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite;
let model;
let routeModel;
let projectsPageSource;
let dashboardPageSource;
let aiChatPageSource;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  model = await vite.ssrLoadModule('/src/pages/projects/projectListModel.ts');
  routeModel = await vite.ssrLoadModule('/src/appRouteModel.ts');
  projectsPageSource = await readFile(new URL('../src/pages/projects/ProjectsListPage.tsx', import.meta.url), 'utf8');
  dashboardPageSource = await readFile(new URL('../src/pages/dashboard/DashboardPage.tsx', import.meta.url), 'utf8');
  aiChatPageSource = await readFile(new URL('../src/pages/chat/AIChatPage.tsx', import.meta.url), 'utf8');
});

after(async () => {
  await vite?.close();
});

const projects = [
  { id: 1, title: 'Beta project', name: 'Beta project', status: 'Completed', created_at: '2025-01-03T00:00:00Z' },
  { id: 2, title: 'München & Beta', name: 'München & Beta', status: 'In Progress', created_at: '2025-01-04T00:00:00Z', teams: [{ id: 1, name: 'Design' }] },
  { id: 3, title: 'Older dated project', name: 'Older dated project', status: 'In Progress', created_at: '2024-12-01T00:00:00Z', teams: 'Research, Design' },
  { id: 4, title: 'Undated project', name: 'Undated project', status: 'In Progress' },
];

test('filters projects by case-insensitive query and status without mutating input', () => {
  assert.equal(typeof model.filterAndSortProjects, 'function');
  const result = model.filterAndSortProjects(projects, {
    query: 'münchen',
    status: 'in progress',
    sort: 'newest',
  });

  assert.deepEqual(result.map(project => project.id), [2]);
  assert.deepEqual(projects.map(project => project.id), [1, 2, 3, 4]);
});

test('filters using the displayed title instead of a hidden name', () => {
  const result = model.filterAndSortProjects([
    { id: 5, title: 'Visible title', name: 'Hidden alias', status: 'In Progress' },
  ], {
    query: 'hidden alias',
    status: 'All',
    sort: 'newest',
  });

  assert.deepEqual(result, []);
});

test('sorts dated projects newest-first and oldest-first', () => {
  assert.equal(typeof model.filterAndSortProjects, 'function');
  const newestFirst = model.filterAndSortProjects(projects, {
    query: '',
    status: 'All',
    sort: 'newest',
  });
  const oldestFirst = model.filterAndSortProjects(projects, {
    query: '',
    status: 'All',
    sort: 'oldest',
  });

  assert.deepEqual(newestFirst.map(project => project.id), [2, 1, 3, 4]);
  assert.deepEqual(oldestFirst.map(project => project.id), [3, 1, 2, 4]);
});

test('filters projects by available team', () => {
  assert.equal(typeof model.filterAndSortProjects, 'function');
  const result = model.filterAndSortProjects(projects, {
    query: '',
    status: 'All',
    sort: 'newest',
    team: 'design',
  });

  assert.deepEqual(result.map(project => project.id), [2, 3]);
});

test('buildProjectsSearchUrl encodes trimmed query', () => {
  assert.equal(typeof model.buildProjectsSearchUrl, 'function');
  assert.equal(
    model.buildProjectsSearchUrl(' München & beta '),
    '/projects?search=M%C3%BCnchen%20%26%20beta',
  );
});

test('keeps reference dashboard panels and links recent files to the profile', () => {
  for (const panel of ['Active Projects', 'Recent Files', 'Tasks', 'Teams', 'Upcoming Meetings', 'Ask AI']) {
    assert.ok(dashboardPageSource.includes(panel), `dashboard should retain the ${panel} panel`);
  }
  assert.match(dashboardPageSource, /APP_ROUTES\.profile\}\?tab=files/);
  assert.doesNotMatch(dashboardPageSource, /to="\/teams"|to="\/files"/);
});

test('Ask AI page uses the shared response parser', () => {
  assert.match(aiChatPageSource, /getAIResponseText\(response\)/);
});

test('Dashboard Ask AI action navigates to its dedicated page', () => {
  assert.match(dashboardPageSource, /to=\{APP_ROUTES\.askAI\}/);
  assert.doesNotMatch(dashboardPageSource, /api\.askAI\(/);
  assert.doesNotMatch(dashboardPageSource, /handleAskAI/);
});

test('dashboard loads details for the selected team', () => {
  assert.match(dashboardPageSource, /api\.getTeamDetails\(selectedTeam\.id\)/);
  assert.match(dashboardPageSource, /getDashboardTeamDetails/);
});

test('links each project title to its project workspace', () => {
  for (const column of ['Project Name', 'Start Date', 'Deadline', 'Status', 'Files', 'Teams', 'Priority']) {
    assert.ok(projectsPageSource.includes(column), `project list should retain the ${column} column`);
  }
  assert.match(projectsPageSource, /Filter projects by status/);
  assert.match(projectsPageSource, /Sort projects/);
  assert.doesNotMatch(projectsPageSource, /All Teams|Filter projects by team/);
  assert.equal(typeof routeModel.buildProjectDetailsPath, 'function');
  assert.equal(routeModel.buildProjectDetailsPath('alpha-7'), '/projects/alpha-7');
  assert.match(projectsPageSource, /to=\{buildProjectDetailsPath\(p\.id\)\}/);
});

test('makes the full project row navigate to that project workspace', () => {
  const projectRow = projectsPageSource.match(/key=\{p\.id\}[\s\S]{0,250}onClick=\{event => \{[\s\S]{0,250}navigate\(buildProjectDetailsPath\(p\.id\)\)/)?.[0] ?? '';

  assert.notEqual(projectRow, '');
});
