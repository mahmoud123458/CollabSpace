import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite;
let model;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  model = await vite.ssrLoadModule('/src/pages/projects/projectListModel.ts');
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
