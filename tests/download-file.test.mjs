import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite;
let api;
let originalFetch;
let originalLocalStorageDescriptor;

before(async () => {
  originalFetch = globalThis.fetch;
  originalLocalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  vite = await createServer({
    server: { middlewareMode: true, ws: false },
    appType: 'custom',
  });
  ({ api } = await vite.ssrLoadModule('/src/services/api.ts'));
});

after(async () => {
  globalThis.fetch = originalFetch;
  if (originalLocalStorageDescriptor === undefined) delete globalThis.localStorage;
  else Object.defineProperty(globalThis, 'localStorage', originalLocalStorageDescriptor);
  await vite?.close();
});

test('downloads files with the current bearer token', async () => {
  let requestUrl = '';
  let authorization = '';
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => key === 'collabspace_token' ? 'test-token' : null,
  } });
  globalThis.fetch = async (input, init) => {
    requestUrl = String(input);
    authorization = new Headers(init.headers).get('Authorization') || '';
    return {
      ok: true,
      status: 200,
      blob: async () => new Blob(['file content'], { type: 'text/plain' }),
    };
  };

  const blob = await api.downloadFile(42);

  assert.match(requestUrl, /\/files\/42\/download$/);
  assert.equal(authorization, 'Bearer test-token');
  assert.equal(await blob.text(), 'file content');
});

test('surfaces the API message when a file download fails', async () => {
  const originalConsoleError = console.error;
  let loggedErrors = 0;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => 'test-token' } });
  globalThis.fetch = async () => ({
    ok: false,
    status: 403,
    json: async () => ({ message: 'Download access denied.' }),
  });

  console.error = () => { loggedErrors++; };
  try {
    await assert.rejects(api.downloadFile(42), /Download access denied/);
  } finally {
    console.error = originalConsoleError;
  }
  assert.equal(loggedErrors, 1);
});
