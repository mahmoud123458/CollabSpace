import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';
import { createServer } from 'vite';

const storage = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
  },
});

let vite;
let LoginPage;
let LanguageProvider;
let AuthProvider;
let ToastProvider;

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  });

  const [loginPage, language, auth, toast] = await Promise.all([
    vite.ssrLoadModule('/src/pages/auth/LoginPage.tsx'),
    vite.ssrLoadModule('/src/context/LanguageContext.tsx'),
    vite.ssrLoadModule('/src/context/AuthContext.tsx'),
    vite.ssrLoadModule('/src/components/ui/Toast.tsx'),
  ]);
  LoginPage = loginPage.default;
  LanguageProvider = language.LanguageProvider;
  AuthProvider = auth.AuthProvider;
  ToastProvider = toast.ToastProvider;
});

after(async () => {
  await vite?.close();
});

function renderLoginPage(language) {
  storage.set('collabspace_lang', language);

  return renderToStaticMarkup(
    createElement(
      StaticRouter,
      { location: '/login' },
      createElement(
        LanguageProvider,
        null,
        createElement(
          ToastProvider,
          null,
          createElement(AuthProvider, null, createElement(LoginPage)),
        ),
      ),
    ),
  );
}

test('Arabic login page renders translated labels and offers English', () => {
  const markup = renderLoginPage('ar');

  assert.ok(markup.includes('English'));
  assert.ok(markup.includes('تسجيل الدخول'));
  assert.ok(markup.includes('البريد الإلكتروني'));
  assert.ok(markup.includes('دخول'));
});

test('English login page preserves English labels and offers Arabic', () => {
  const markup = renderLoginPage('en');

  assert.ok(markup.includes('العربية'));
  assert.ok(markup.includes('Sign In'));
  assert.ok(markup.includes('Your Email'));
  assert.ok(markup.includes('Log in'));
});
