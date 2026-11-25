import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite;
let dashboardModel;
let reportModel;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  [dashboardModel, reportModel] = await Promise.all([
    vite.ssrLoadModule('/src/pages/dashboard/dashboardModel.ts'),
    vite.ssrLoadModule('/src/pages/reports/reportModel.ts'),
  ]);
});

after(async () => {
  await vite?.close();
});

test('returns dashboard values from the API and preserves zero', () => {
  assert.deepEqual(
    dashboardModel.getDashboardMetrics({
      overview: {
        tasks: { total: 0, in_progress: 2, completed: 0, overdue: 1 },
      },
    }),
    { totalTasks: 0, activeTasks: 2, completedTasks: 0, overdueTasks: 1 },
  );
});

test('returns no dashboard metrics when data is absent', () => {
  assert.equal(dashboardModel.getDashboardMetrics(null), null);
});

test('does not invent a report score when the API omits it', () => {
  assert.equal(reportModel.getReportScore(null), null);
  assert.equal(reportModel.getReportScore({}), null);
  assert.equal(reportModel.getReportScore({ score: 0 }), 0);
});
