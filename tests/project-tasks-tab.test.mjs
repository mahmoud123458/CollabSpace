import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

let vite;
let projectTasksSource = '';

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  const componentPath = fileURLToPath(new URL('../src/pages/projects/ProjectTasksTab.tsx', import.meta.url));
  if (existsSync(componentPath)) projectTasksSource = readFileSync(componentPath, 'utf8');
});

after(async () => {
  await vite?.close();
});

test('project task tab scopes board and task writes to the selected project', () => {
  assert.match(projectTasksSource, /api\.getKanbanBoard\(projectId\)/);
  assert.match(projectTasksSource, /api\.createTask\(\{[\s\S]*project_id:\s*Number\(projectId\)/);
  assert.match(projectTasksSource, /api\.updateTaskStatus\(/);
  assert.match(projectTasksSource, /role="alert"/);
  for (const column of ['To-do', 'In Progress', 'In Review', 'Completed Tasks']) {
    assert.ok(projectTasksSource.includes(column), `the task board should show ${column}`);
  }
});
