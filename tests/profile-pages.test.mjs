import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import { createServer } from 'vite';

let vite;
let profilePageModel;
let ProfilePage;
let AuthProvider;
let ToastProvider;

before(async () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => null },
  });
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  if (existsSync(new URL('../src/pages/profile/profilePageModel.ts', import.meta.url))) {
    profilePageModel = await vite.ssrLoadModule('/src/pages/profile/profilePageModel.ts');
  }
  ({ ProfilePage } = await vite.ssrLoadModule('/src/pages/profile/ProfilePage.tsx'));
  ({ AuthProvider } = await vite.ssrLoadModule('/src/context/AuthContext.tsx'));
  ({ ToastProvider } = await vite.ssrLoadModule('/src/components/ui/Toast.tsx'));
});

after(async () => {
  await vite?.close();
});

function renderProfile(location) {
  return renderToStaticMarkup(
    createElement(
      StaticRouter,
      { location },
      createElement(
        AuthProvider,
        null,
        createElement(ToastProvider, null, createElement(ProfilePage)),
      ),
    ),
  );
}

test('normalizes task and file response envelopes', () => {
  assert.ok(profilePageModel, 'profile response model should be available');
  const task = { id: 1, name: 'Design review' };
  const file = { id: 2, name: 'Notes.pdf' };

  assert.deepEqual(profilePageModel.getProfileTasks({ data: { tasks: [task] } }), [task]);
  assert.deepEqual(profilePageModel.getProfileTasks({ data: [task] }), [task]);
  assert.deepEqual(profilePageModel.getProfileFiles({ data: { data: [file] } }), [file]);
});

test('rejects missing task and file collections instead of showing false empty states', () => {
  assert.ok(profilePageModel, 'profile response model should be available');
  assert.throws(() => profilePageModel.getProfileTasks(undefined), /task response/i);
  assert.throws(() => profilePageModel.getProfileFiles({ data: {} }), /file response/i);
});

test('profile overview exposes only the reference tabs and no fabricated activity metrics', () => {
  const markup = renderProfile('/profile');

  assert.match(markup, /Overview/);
  assert.match(markup, /Tasks/);
  assert.match(markup, /Files/);
  assert.doesNotMatch(markup, /Security & Password|Hours worked|Recent activity/i);
});

test('settings route opens editable profile settings without a password-change section', () => {
  const markup = renderProfile('/profile/settings');

  assert.match(markup, /Profile Settings/);
  assert.match(markup, /Full Name/);
  assert.doesNotMatch(markup, /Current Password|New Password|Hours worked|Recent activity/i);
});
