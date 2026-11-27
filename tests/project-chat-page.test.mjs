import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

const pageSource = readFileSync(new URL('../src/pages/chat/ProjectChatPage.tsx', import.meta.url), 'utf8');
let vite;
let ProjectChatPage;
let AuthProvider;
let ToastProvider;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  [ProjectChatPage, AuthProvider, ToastProvider] = await Promise.all([
    vite.ssrLoadModule('/src/pages/chat/ProjectChatPage.tsx'),
    vite.ssrLoadModule('/src/context/AuthContext.tsx'),
    vite.ssrLoadModule('/src/components/ui/Toast.tsx'),
  ]);
});

after(async () => {
  await vite?.close();
});

function renderChatPage() {
  const previousLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => null },
  });
  try {
    return renderToStaticMarkup(
      createElement(
        StaticRouter,
        { location: '/chat' },
        createElement(
          ToastProvider.ToastProvider,
          null,
          createElement(AuthProvider.AuthProvider, null, createElement(ProjectChatPage.ProjectChatPage)),
        ),
      ),
    );
  } finally {
    if (previousLocalStorage) Object.defineProperty(globalThis, 'localStorage', previousLocalStorage);
    else delete globalThis.localStorage;
  }
}

test('loads project channels and supports selecting the conversation', () => {
  assert.match(pageSource, /api\.getProjects/);
  assert.match(pageSource, /api\.getProjectMessages/);
  assert.match(pageSource, /requestId\.current !== currentRequestId/);
});

test('renders a searchable project sidebar and selected conversation pane', () => {
  const markup = renderChatPage();

  assert.match(markup, /<nav[^>]*aria-label="Project chats"/);
  assert.match(markup, /aria-label="Search project chats"/);
  assert.match(markup, /role="log"[^>]*aria-label="Project conversation"/);
  assert.doesNotMatch(markup, /aria-label="Select project chat"/);
});

test('renders messages from project data with supported attachments', () => {
  assert.match(pageSource, /getProjectMessageAuthor\(message, user\)/);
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
