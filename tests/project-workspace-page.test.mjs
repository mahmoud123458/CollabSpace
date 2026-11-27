import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Route, Routes } from 'react-router-dom';
import { StaticRouter } from 'react-router-dom/server.js';
import { createServer } from 'vite';

let vite;
let projectDetailsPage;
let toast;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  [projectDetailsPage, toast] = await Promise.all([
    vite.ssrLoadModule('/src/pages/projects/ProjectDetailsPage.tsx'),
    vite.ssrLoadModule('/src/components/ui/Toast.tsx'),
  ]);
});

after(async () => {
  await vite?.close();
});

test('shows the four accessible project tabs while project data loads', () => {
  const markup = renderToStaticMarkup(
    createElement(
      StaticRouter,
      { location: '/projects/12' },
      createElement(
        toast.ToastProvider,
        null,
        createElement(
          Routes,
          null,
          createElement(Route, {
            path: '/projects/:id',
            element: createElement(projectDetailsPage.ProjectDetailsPage),
          }),
        ),
      ),
    ),
  );

  assert.match(markup, /role="tablist"/);
  for (const label of ['Overview', 'Tasks', 'Teams', 'Files']) {
    assert.match(markup, new RegExp(`role="tab"[^>]*>${label}<`));
  }
  for (const tab of ['overview', 'tasks', 'teams', 'files']) {
    assert.match(markup, new RegExp(`id="project-tab-${tab}"[^>]*aria-controls="project-panel-${tab}"`));
    assert.match(markup, new RegExp(`id="project-panel-${tab}"`));
  }
  assert.match(markup, /aria-selected="true"/);
});
