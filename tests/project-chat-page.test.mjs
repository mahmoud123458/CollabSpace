import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const pageSource = readFileSync(new URL('../src/pages/chat/ProjectChatPage.tsx', import.meta.url), 'utf8');

test('loads project channels and supports selecting the conversation', () => {
  assert.match(pageSource, /api\.getProjects/);
  assert.match(pageSource, /api\.getProjectMessages/);
  assert.match(pageSource, /aria-label="Select project chat"/);
  assert.match(pageSource, /requestId\.current !== currentRequestId/);
});

test('renders messages as real member conversations with supported attachments', () => {
  assert.match(pageSource, /message\.user_id === user\?\.id/);
  assert.match(pageSource, /message\.user\?\.name/);
  assert.match(pageSource, /message\.user\?\.avatar_url/);
  assert.match(pageSource, /message\.file_attachment/);
  assert.match(pageSource, /downloadFile\(file\.id,/);
});

test('preserves explicit loading, empty, error, and send states', () => {
  assert.match(pageSource, /Loading project chats/);
  assert.match(pageSource, /No projects available/);
  assert.match(pageSource, /Loading messages/);
  assert.match(pageSource, /No messages in this project yet/);
  assert.match(pageSource, /role="alert"/);
  assert.match(pageSource, /api\.sendMessage/);
  assert.match(pageSource, /getSentMessageEffects/);
});
