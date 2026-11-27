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
  { id: 2, title: 'Website Refresh', name: 'Website Refresh', status: 'Planning', priority: 'Medium' },
];

test('builds project channels with titles and initials', () => {
  const channels = projectChatModel.toProjectChannels(projects);

  assert.deepEqual(channels.map(channel => [channel.projectId, channel.name, channel.avatarText]), [
    [1, 'CollabSpace', 'C'],
    [2, 'Website Refresh', 'W'],
  ]);
  assert.ok(channels.every(channel => channel.type === 'channel'));
});

test('filters project channels case-insensitively without mutating them', () => {
  const channels = projectChatModel.toProjectChannels(projects);

  assert.deepEqual(
    projectChatModel.filterProjectChannels(channels, '  website  ').map(channel => channel.projectId),
    [2],
  );
  assert.equal(channels.length, 2);
});

test('unwraps direct and nested project and message collections', () => {
  assert.deepEqual(projectChatModel.unwrapApiList(projects), projects);
  assert.deepEqual(projectChatModel.unwrapApiList({ data: { data: projects } }), projects);
  assert.deepEqual(projectChatModel.unwrapApiList({ data: [] }), []);

  const message = { id: 8, project_id: 1, user_id: 4, message: 'Hello' };
  assert.deepEqual(projectChatModel.unwrapApiItem(message), message);
  assert.deepEqual(projectChatModel.unwrapApiItem({ data: { data: message } }), message);
  assert.equal(projectChatModel.unwrapApiItem({ data: null }), null);
});

test('does not append a message after switching projects', () => {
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

test('uses a neutral author label when message sender details are absent', () => {
  const author = projectChatModel.getProjectMessageAuthor({
    id: 8,
    project_id: 1,
    user_id: 4,
    message: 'Hello',
  });

  assert.deepEqual(author, {
    isMine: false,
    name: 'Project member',
    avatarUrl: undefined,
  });
});
