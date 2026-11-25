import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import { createServer } from 'vite';

const storage = new Map([['collabspace_lang', 'ar']]);
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
  },
});

let vite;
let LoginPage;
let AuthProvider;
let ToastProvider;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });

  const [loginPage, auth, toast] = await Promise.all([
    vite.ssrLoadModule('/src/pages/auth/LoginPage.tsx'),
    vite.ssrLoadModule('/src/context/AuthContext.tsx'),
    vite.ssrLoadModule('/src/components/ui/Toast.tsx'),
  ]);
  LoginPage = loginPage.default;
  AuthProvider = auth.AuthProvider;
  ToastProvider = toast.ToastProvider;
});

after(async () => {
  await vite?.close();
});

function renderLoginPage() {
  return renderToStaticMarkup(
    createElement(
      StaticRouter,
      { location: '/login' },
      createElement(
        ToastProvider,
        null,
        createElement(AuthProvider, null, createElement(LoginPage)),
      ),
    ),
  );
}

test('login page stays English without language context or switch', () => {
  let markup = '';
  assert.doesNotThrow(() => {
    markup = renderLoginPage();
  });
  assert.ok(markup.includes('Sign In'));
  assert.ok(markup.includes('Your Email'));
  assert.ok(markup.includes('Log in'));
  assert.ok(!markup.includes('العربية'));
  assert.ok(!markup.includes('Switch to Arabic'));
});

test('document language is English and left-to-right', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<html lang="en" dir="ltr">/);
});

test('styles do not retain Arabic-only direction or font handling', async () => {
  const [html, css] = await Promise.all([
    readFile(new URL('../index.html', import.meta.url), 'utf8'),
    readFile(new URL('../src/index.css', import.meta.url), 'utf8'),
  ]);
  assert.ok(!html.includes('Cairo'));
  assert.ok(!css.includes('[dir="rtl"]'));
});
