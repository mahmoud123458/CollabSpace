import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

let vite;
let dashboardModel;
let reportModel;
let reportsPage;
let toast;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  [dashboardModel, reportModel, reportsPage, toast] = await Promise.all([
    vite.ssrLoadModule('/src/pages/dashboard/dashboardModel.ts'),
    vite.ssrLoadModule('/src/pages/reports/reportModel.ts'),
    vite.ssrLoadModule('/src/pages/reports/ReportsPage.tsx'),
    vite.ssrLoadModule('/src/components/ui/Toast.tsx'),
  ]);
});

after(async () => {
  await vite?.close();
});

test('maps screenshot dashboard metrics from the API and preserves zero', () => {
  assert.deepEqual(
    dashboardModel.getDashboardMetrics({
      overview: {
        tasks: { pending: 0, in_progress: 2, completed: 0, completion_rate: 0 },
      },
    }),
    { pendingTasks: 0, inProgressTasks: 2, completedTasks: 0, completionRate: 0 },
  );
});

test('returns no dashboard metrics when data is absent', () => {
  assert.equal(dashboardModel.getDashboardMetrics(null), null);
});

test('maps project overview chart points from API data without inventing missing counts', () => {
  assert.deepEqual(
    dashboardModel.getProjectOverviewSeries({
      project_overview: {
        data: [
          { label: 'January 2026', month: 'Jan', month_number: 1, year: 2026, projects: 3 },
          { label: 'February 2026', month: 'Feb', month_number: 2, year: 2026, projects: 5 },
          { label: 'March 2026', month: 'Mar', month_number: 3, year: 2026 },
        ],
      },
    }),
    [
      { label: 'January 2026', month: 'Jan', month_number: 1, year: 2026, projects: 3 },
      { label: 'February 2026', month: 'Feb', month_number: 2, year: 2026, projects: 5 },
      { label: 'March 2026', month: 'Mar', month_number: 3, year: 2026, projects: null },
    ],
  );
});

test('returns an empty project overview series when chart data is absent', () => {
  assert.deepEqual(dashboardModel.getProjectOverviewSeries(null), []);
  assert.deepEqual(dashboardModel.getProjectOverviewSeries({ project_overview: { data: [] } }), []);
});

test('selects a dashboard team from the returned team list with a safe fallback', () => {
  const teams = [
    { id: 1, name: 'UI/UX', members: [] },
    { id: 2, name: 'Engineering', members: [] },
  ];

  assert.equal(dashboardModel.getSelectedDashboardTeam(teams, 2), teams[1]);
  assert.equal(dashboardModel.getSelectedDashboardTeam(teams, 99), teams[0]);
  assert.equal(dashboardModel.getSelectedDashboardTeam([], 2), null);
});

test('normalizes selected team details and member data from the team API response', () => {
  const team = dashboardModel.getDashboardTeamDetails({
    data: {
      id: 2,
      name: 'Engineering',
      members_count: 1,
      members: [
        { id: 7, user_id: 17, name: 'Mona', role_in_team: 'Developer', is_leader: false },
        { id: null, name: 'Invalid member' },
      ],
    },
  }, 2);

  assert.equal(team?.id, 2);
  assert.equal(team?.members_count, 1);
  assert.deepEqual(team?.members?.map(member => member.name), ['Mona']);
  assert.equal(dashboardModel.getDashboardTeamDetails({ data: { id: 3, name: 'Other' } }, 2), null);
  assert.equal(
    dashboardModel.getDashboardTeamDetails({ data: { id: 2, name: 'Engineering', members_count: 4 } }, 2)?.members,
    undefined,
  );
});

test('uses the dashboard meeting date field when meeting_date is absent', () => {
  assert.equal(
    dashboardModel.getDashboardMeetingDate({ date: '2026-11-23' }),
    '2026-11-23',
  );
  assert.equal(
    dashboardModel.getDashboardMeetingDate({ meeting_date: '2026-11-24', date: '2026-11-23' }),
    '2026-11-24',
  );
  assert.equal(dashboardModel.getDashboardMeetingDate({}), null);
});

test('filters malformed dashboard meeting participants and preserves valid attendees', () => {
  assert.deepEqual(
    dashboardModel.normalizeDashboardMeetingParticipants([
      { id: 1, name: 'Sara Hassan', avatar_url: null },
      '@{id=2; name=Mocked String}',
      { id: 3, name: '' },
      { name: 'No ID' },
      null,
    ]),
    [{ id: 1, name: 'Sara Hassan', avatar_url: null }],
  );
});

test('does not invent a report score when the API omits it', () => {
  assert.equal(reportModel.getReportScore(null), null);
  assert.equal(reportModel.getReportScore({}), null);
  assert.equal(reportModel.getReportScore({ score: 0 }), 0);
});

test('maps nested personal report metrics without losing zero values', () => {
  assert.deepEqual(
    reportModel.normalizePersonalReport({
      productivity: { score: 0 },
      tasks: { completed: 3, on_time_rate: 75 },
      meetings: { attended: 2 },
    }),
    {
      productivity_score: 0,
      tasks_completed: 3,
      on_time_percentage: 75,
      meetings_attended: 2,
    },
  );
});

test('maps task report summary fields to the delivery view model', () => {
  assert.deepEqual(
    reportModel.normalizeTaskReport({
      summary: { completed_tasks: 0, in_progress_tasks: 4, overdue_tasks: 2 },
    }),
    { completed: 0, in_progress: 4, overdue: 2 },
  );
});

test('maps team report identifiers and names to the benchmark view model', () => {
  assert.deepEqual(
    reportModel.normalizeTeamReport({
      teams: [{ team_id: 17, team_name: 'Research', completed_tasks: 0 }],
    }),
    { teams: [{ id: 17, name: 'Research', completed_tasks: 0 }] },
  );
});

test('normalizes only project progress values returned by the reports API', () => {
  assert.deepEqual(
    reportModel.normalizeProjectReports({
      projects: [
        { id: 1, name: 'Zero progress', progress: 0 },
        { id: 2, name: 'Percentage progress', progress_percentage: 72 },
        { id: 3, name: 'No progress supplied' },
      ],
    }),
    {
      projects: [
        { id: 1, name: 'Zero progress', progress: 0 },
        { id: 2, name: 'Percentage progress', progress: 72 },
        { id: 3, name: 'No progress supplied', progress: null },
      ],
    },
  );
  assert.equal(reportModel.normalizeProjectReports({}), null);
});

test('exports a selected project report using returned values and the requested metadata', () => {
  assert.equal(
    reportModel.buildDetailedReportCsv('projects', {
      personalReport: null,
      projectReport: {
        projects: [
          { id: 12, name: 'Alpha, Web', status: 'In Progress', priority: 'High', progress: 75 },
          { id: 13, name: 'Untitled', progress: null },
        ],
        },
      taskReport: null,
      teamReport: null,
    }, {
      note: 'Quarterly, review',
      startDate: '2026-01-01',
      endDate: '2026-03-31',
    }),
    'Report Type,projects\r\n'
      + 'Note,"Quarterly, review"\r\n'
      + 'Start Date,2026-01-01\r\n'
      + 'End Date,2026-03-31\r\n'
      + 'ID,Project,Status,Priority,Progress (%)\r\n'
      + '12,"Alpha, Web",In Progress,High,75\r\n'
      + '13,Untitled,,,\r\n',
  );
});

test('keeps report content hidden while report requests are loading', () => {
  const markup = renderToStaticMarkup(
    React.createElement(
      toast.ToastProvider,
      null,
      React.createElement(reportsPage.ReportsPage),
    ),
  );

  assert.match(markup, /Loading reports\.\.\./);
  assert.doesNotMatch(markup, /Personal Efficiency Score/);
});

test('renders the reports dashboard layout and detailed export form while loading', () => {
  const markup = renderToStaticMarkup(
    React.createElement(
      toast.ToastProvider,
      null,
      React.createElement(reportsPage.ReportsPage),
    ),
  );

  assert.match(markup, /Task Completion Rate/);
  assert.match(markup, /Projects Progress/);
  assert.match(markup, /Team Completion Rate/);
  assert.match(markup, /Generate a detailed report/);
  assert.match(markup, /aria-label="Report type"/);
  assert.match(markup, /aria-label="Report start date"/);
  assert.match(markup, /aria-label="Report end date"/);
});

test('keeps report cards, controls, and team chart within narrow viewports', () => {
  const markup = renderToStaticMarkup(
    React.createElement(
      toast.ToastProvider,
      null,
      React.createElement(reportsPage.ReportsPage),
    ),
  );

  assert.match(markup, /grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3/);
  assert.match(markup, /aria-label="Team chart scroll area" class="min-w-0 max-w-full overflow-x-auto"/);
  assert.match(markup, /class="max-w-full[^"]*sm:max-w-40/);
});
