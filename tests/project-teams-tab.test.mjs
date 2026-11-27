import assert from 'node:assert/strict';
import React from 'react';
import { after, before, test } from 'node:test';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

let vite;
let model = {};
let ProjectTeamsTab;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  const modelPath = fileURLToPath(new URL('../src/pages/projects/projectWorkspaceModel.ts', import.meta.url));
  const tabPath = fileURLToPath(new URL('../src/pages/projects/ProjectTeamsTab.tsx', import.meta.url));
  if (existsSync(modelPath)) {
    model = await vite.ssrLoadModule('/src/pages/projects/projectWorkspaceModel.ts');
  }
  if (existsSync(tabPath)) {
    ({ ProjectTeamsTab } = await vite.ssrLoadModule('/src/pages/projects/ProjectTeamsTab.tsx'));
  }
});

after(async () => {
  await vite?.close();
});

test('preserves actual and derived team completion without inventing missing values', () => {
  assert.equal(model.getTeamCompletion?.({
    id: 1,
    name: 'Research',
    completion_percentage: 0,
    total_tasks: 8,
    completed_tasks: 4,
  }), 0);
  assert.equal(model.getTeamCompletion?.({
    id: 2,
    name: 'Product',
    total_tasks: 8,
    completed_tasks: 2,
  }), 25);
  assert.equal(model.getTeamCompletion?.({ id: 3, name: 'No statistics' }), null);
  assert.equal(model.getTeamCompletion?.({
    id: 4,
    name: 'No tasks',
    total_tasks: 0,
    completed_tasks: 0,
  }), null);
});

test('preserves actual and derived member completion only when statistics support it', () => {
  assert.equal(model.getMemberCompletion?.({
    id: 1,
    name: 'Amina',
    role_in_team: 'Designer',
    is_leader: false,
    progress_percentage: 0,
  }), 0);
  assert.equal(model.getMemberCompletion?.({
    id: 2,
    name: 'Omar',
    role_in_team: 'Engineer',
    is_leader: false,
    tasks_completed: 3,
    tasks_total: 4,
  }), 75);
  assert.equal(model.getMemberCompletion?.({
    id: 3,
    name: 'Nour',
    role_in_team: 'Analyst',
    is_leader: false,
    tasks_completed: 0,
    tasks_total: 0,
  }), null);
});

test('renders only the returned teams and members', () => {
  assert.equal(typeof ProjectTeamsTab, 'function');
  const markup = renderToStaticMarkup(React.createElement(ProjectTeamsTab, {
    teams: [{
      id: 12,
      name: 'Research',
      description: 'Study user workflows',
      members_count: 1,
      completion_percentage: 40,
      members: [{
        id: 8,
        name: 'Amina Hassan',
        role_in_team: 'UX Designer',
        is_leader: true,
        avatar_url: null,
        progress_percentage: 0,
      }],
    }],
    error: null,
  }));
  assert.match(markup, /Research/);
  assert.match(markup, /Amina Hassan/);
  assert.match(markup, /UX Designer/);
  assert.match(markup, /40%/);
  assert.match(markup, /0%/);
  assert.doesNotMatch(markup, /No teams are associated/);
});

test('distinguishes team request errors, empty results, and teams without members', () => {
  assert.equal(typeof ProjectTeamsTab, 'function');
  assert.match(renderToStaticMarkup(React.createElement(ProjectTeamsTab, {
    teams: null,
    error: 'Could not load teams.',
  })), /Could not load teams\./);
  assert.match(renderToStaticMarkup(React.createElement(ProjectTeamsTab, {
    teams: [],
    error: null,
  })), /No teams are associated with this project/);
  const noMemberData = renderToStaticMarkup(React.createElement(ProjectTeamsTab, {
    teams: [{ id: 14, name: 'Research without member details' }],
    error: null,
  }));
  assert.match(noMemberData, /No member details are available/);
  assert.doesNotMatch(noMemberData, />0<\/span>/);
  assert.match(renderToStaticMarkup(React.createElement(ProjectTeamsTab, {
    teams: [{ id: 13, name: 'Operations', members: [] }],
    error: null,
  })), /No member details are available/);
});
