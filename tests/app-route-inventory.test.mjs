import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import { createServer } from 'vite';

let vite;
let routeModel;
let appLayout;
let auth;
let toast;
const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

before(async () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => null, setItem: () => {} },
  });
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  [appLayout, auth, toast] = await Promise.all([
    vite.ssrLoadModule('/src/components/layout/AppLayout.tsx'),
    vite.ssrLoadModule('/src/context/AuthContext.tsx'),
    vite.ssrLoadModule('/src/components/ui/Toast.tsx'),
  ]);
  const routeModelPath = fileURLToPath(new URL('../src/appRouteModel.ts', import.meta.url));
  if (existsSync(routeModelPath)) {
    routeModel = await vite.ssrLoadModule('/src/appRouteModel.ts');
  }
});

after(async () => {
  if (originalLocalStorage === undefined) delete globalThis.localStorage;
  else Object.defineProperty(globalThis, 'localStorage', originalLocalStorage);
  await vite?.close();
});

test('exposes only the reference navigation and retained protected routes', () => {
  assert.ok(routeModel, 'The reference route model must be available.');
  assert.deepEqual(
    routeModel.PRIMARY_NAVIGATION.map(item => [item.to, item.label]),
    [
      ['/dashboard', 'Dashboard'],
      ['/projects', 'Projects'],
      ['/kanban', 'Tasks'],
      ['/chat', 'Chats'],
      ['/meetings', 'Meetings'],
      ['/reports', 'Reports'],
    ],
  );
  assert.deepEqual(
    Object.values(routeModel.APP_ROUTES),
    [
      '/login',
      '/dashboard',
      '/projects',
      '/kanban',
      '/chat',
      '/ask-ai',
      '/meetings',
      '/reports',
      '/profile',
      '/profile/settings',
    ],
  );
});

test('exposes project detail paths and protects project workspace routes', () => {
  assert.equal(routeModel.PROJECT_DETAILS_ROUTE, '/projects/:id');
  assert.equal(routeModel.buildProjectDetailsPath(42), '/projects/42');

  const protectedRoutes = appSource.match(
    /<Route element=\{<RequireAuth><AppLayout \/><\/RequireAuth>\}>[\s\S]*?<\/Route>/,
  )?.[0] ?? '';
  assert.match(protectedRoutes, /<Route path=\{PROJECT_DETAILS_ROUTE\} element=\{<ProjectDetailsPage \/>} \/>/);
});

test('keeps project chat and Ask AI on separate protected routes', () => {
  assert.match(appSource, /<Route element=\{<RequireAuth><AppLayout \/><\/RequireAuth>\}>/);
  assert.match(appSource, /<Route path=\{APP_ROUTES\.chat\} element=\{<ProjectChatPage \/>} \/>/);
  assert.match(appSource, /<Route path=\{APP_ROUTES\.askAI\} element=\{<AIChatPage \/>} \/>/);
});

test('renders no More menu or slide-over assistant trigger', () => {
  const markup = renderToStaticMarkup(
    createElement(
      StaticRouter,
      { location: '/dashboard' },
      createElement(
        toast.ToastProvider,
        null,
        createElement(
          auth.AuthProvider,
          null,
          createElement(appLayout.AppLayout),
        ),
      ),
    ),
  );

  assert.equal((markup.match(/aria-label="Primary navigation"/g) || []).length, 2);
  for (const [path, expectedCount] of [
    ['/dashboard', 3],
    ['/projects', 2],
    ['/kanban', 2],
    ['/chat', 2],
    ['/meetings', 2],
    ['/reports', 2],
  ]) {
    assert.equal((markup.match(new RegExp(`href="${path}"`, 'g')) || []).length, expectedCount);
  }
  assert.doesNotMatch(markup, /\bMore\b/);
  assert.doesNotMatch(markup, /title="Assistant"/);
});
