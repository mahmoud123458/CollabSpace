import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite;
let projectChatModel;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  projectChatModel = await vite.ssrLoadModule('/src/pages/chat/projectChatModel.ts');
});

after(async () => {
  await vite?.close();
});

const projects = [
  { id: 1, name: 'CollabSpace', status: 'In Progress', priority: 'High' },
  { id: 2, name: 'Website Refresh', status: 'Planning', priority: 'Medium' },
];

test('builds channels only from projects', () => {
  const channels = projectChatModel.toProjectChannels(projects);

  assert.deepEqual(channels.map(channel => channel.projectId), [1, 2]);
  assert.ok(channels.every(channel => channel.type === 'channel'));
});

test('filters channels by project name', () => {
  const channels = projectChatModel.toProjectChannels(projects);

  assert.deepEqual(
    projectChatModel.filterProjectChannels(channels, 'website').map(channel => channel.projectId),
    [2],
  );
});

test('does not create direct-message entries without an endpoint', () => {
  const channels = projectChatModel.toProjectChannels(projects);

  assert.ok(channels.every(channel => channel.type === 'channel'));
});

test('unwraps project lists from nested API responses', () => {
  const channels = projectChatModel.toProjectChannels(
    projectChatModel.unwrapApiList({ data: { data: projects } }),
  );

  assert.deepEqual(channels.map(channel => channel.projectId), [1, 2]);
});

test('unwraps a sent message from a nested API response', () => {
  const message = { id: 8, project_id: 1, user_id: 4, message: 'Hello' };

  assert.deepEqual(projectChatModel.unwrapApiItem({ data: { data: message } }), message);
});

test('does not append a sent message after switching projects', () => {
  assert.deepEqual(
    projectChatModel.getSentMessageEffects(2, 1, 'sent text', 'sent text'),
    { appendToCurrentProject: false, clearDraft: true },
  );
});

test('preserves a draft changed while a message is being sent', () => {
  assert.deepEqual(
    projectChatModel.getSentMessageEffects(1, 1, 'new draft', 'sent text'),
    { appendToCurrentProject: true, clearDraft: false },
  );
});
