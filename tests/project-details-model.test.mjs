import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite;
let projectDetailsModel;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  projectDetailsModel = await vite.ssrLoadModule('/src/pages/projects/projectDetailsModel.ts');
});

after(async () => {
  await vite?.close();
});

test('unwraps nested paginated project detail lists', () => {
  const rows = [{ id: 1 }, { id: 2 }];

  assert.deepEqual(projectDetailsModel.responseList({ data: { data: rows } }), rows);
});

test('preserves empty project detail lists', () => {
  assert.deepEqual(projectDetailsModel.responseList({ data: { data: [] } }), []);
});

test('distinguishes malformed list responses from empty results', () => {
  assert.equal(projectDetailsModel.responseList({ data: { page: 1 } }), null);
});

test('fills dates missing from project overview with values from the project list', () => {
  const overview = { id: 45, start_date: null, deadline: '' };
  const projectListItem = {
    id: 45,
    start_date: '2026-11-12',
    deadline: '2026-12-12',
  };

  assert.deepEqual(
    projectDetailsModel.mergeProjectDates(overview, projectListItem),
    {
      ...overview,
      start_date: '2026-11-12',
      deadline: '2026-12-12',
    },
  );
});
