import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

let vite;
let model = {};

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  const modelPath = fileURLToPath(new URL('../src/pages/projects/projectWorkspaceModel.ts', import.meta.url));
  if (existsSync(modelPath)) {
    model = await vite.ssrLoadModule('/src/pages/projects/projectWorkspaceModel.ts');
  }
});

after(async () => {
  await vite?.close();
});

test('preserves explicit zero project progress', () => {
  assert.equal(model.getProjectProgress?.({
    id: 1,
    name: 'Alpha',
    status: 'In Progress',
    priority: 'High',
    progress_percentage: 0,
    tasks_statistics: { total: 8, completed: 4 },
  }), 0);
});

test('derives project progress only from returned task counts', () => {
  assert.equal(model.getProjectProgress?.({
    id: 1,
    name: 'Alpha',
    status: 'In Progress',
    priority: 'High',
    tasks_statistics: { total: 8, completed: 2 },
  }), 25);
  assert.equal(model.getProjectProgress?.({
    id: 2,
    name: 'Empty',
    status: 'Planning',
    priority: 'Low',
    tasks_statistics: { total: 0, completed: 0 },
  }), null);
});

test('normalizes task board columns from a nested API response', () => {
  const task = {
    id: 8,
    project_id: 12,
    name: 'Create wireframes',
    priority: 'High',
    status: 'Pending',
  };

  assert.deepEqual(model.getProjectTaskColumns?.({
    data: {
      columns: {
        Pending: { tasks: [task] },
        'In Progress': { tasks: [] },
        'In Review': { tasks: [] },
        Completed: { tasks: [] },
      },
    },
  }), {
    pending: [task],
    in_progress: [],
    in_review: [],
    completed: [],
  });
});

test('normalizes direct columns and rejects malformed task board responses', () => {
  const task = {
    id: 9,
    project_id: 12,
    name: 'Review prototype',
    priority: 'Medium',
    status: 'In Review',
  };

  assert.deepEqual(model.getProjectTaskColumns?.({
    data: {
      pending: [task],
      in_progress: [],
      in_review: [],
      completed: [],
    },
  }), {
    pending: [task],
    in_progress: [],
    in_review: [],
    completed: [],
  });
  assert.deepEqual(model.getProjectTaskColumns?.({
    data: { pending: [], in_progress: [], in_review: [], completed: [] },
  }), {
    pending: [],
    in_progress: [],
    in_review: [],
    completed: [],
  });
  assert.equal(model.getProjectTaskColumns?.({ data: { message: 'not a board' } }), null);
});
